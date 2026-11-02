import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { parseRegionContent, regionRules, type RegionContent } from '../packages/shared/src/content.ts';
import { rootTransform, sha256, type EditorEntry, type EditorSnapshot } from './editor-pilot.ts';

// Somente o formato 5.5.2 do piloto e os salvamentos 5.5.3 observados no M2/M3. Nenhum script/cena é executado aqui.
type Value = Record<string, unknown>;
export interface LinkedColliderOffset { id: string; dx: number; dz: number }
export interface ManagedObject {
  sourceId: string;
  kind: 'box' | 'marker';
  meshId: string;
  uniqueId: number;
  childId?: string;
  childUniqueId?: number;
  linkedColliders?: LinkedColliderOffset[];
  adventureRole?: 'hub' | 'discovery' | 'sentinel';
}
export interface WorldBaseline { version: 1; sourceText: string; snapshot: EditorSnapshot; objects: ManagedObject[]; assetHash: string }
export interface Templates { box: EditorEntry; wrapper: EditorEntry; child: EditorEntry; floor: EditorEntry }
export interface GenerateWorldOptions {
  sceneName?: string;
  glbByPath?: Record<string, Buffer>;
  generatedGeometries?: Record<string, Buffer>;
}

const clone = <T>(value: T): T => structuredClone(value);
const equal = isDeepStrictEqual;
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function stableId(region: string, kind: string, id: string) {
  const h = createHash('sha256').update(`isekai-m2:${region}:${kind}:${id}`).digest('hex');
  return { id: `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`, uniqueId: Number.parseInt(h.slice(0, 12), 16) };
}
function identify(entry: EditorEntry, id: { id: string; uniqueId: number }, name: string) {
  entry.node.id = id.id; entry.node.uniqueId = id.uniqueId; entry.node.name = name;
  entry.node.metadata = { ...(entry.node.metadata as Value ?? {}), scripts: [] };
  entry.support.metadata = { ...(entry.support.metadata as Value ?? {}), scripts: [] };
  delete entry.node.rotation; entry.node.rotationQuaternion = [0, 0, 0, 1];
}

interface GlbPrimitiveData {
  geometryId: string;
  geometryUniqueId: number;
  geometryFile: string;
  geometryBuffer: Buffer;
  min: [number, number, number];
  max: [number, number, number];
  binaryInfo: Value;
  materialId: string;
  materialUniqueId: number;
  materialName: string;
  albedo: [number, number, number];
  metallic: number;
  roughness: number;
}

function extractGlbPrimitives(glb: Buffer, regionId: string, assetId: string, assetPath: string): GlbPrimitiveData[] {
  if (glb.byteLength < 28 || glb.readUInt32LE(0) !== 0x46546c67 || glb.readUInt32LE(4) !== 2) {
    throw new Error(`GLB inválido para geração de cena: ${assetPath}`);
  }
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8')) as {
    meshes?: { name?: string; primitives?: { attributes?: { POSITION?: number; NORMAL?: number }; indices?: number; material?: number }[] }[];
    materials?: { name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[]; metallicFactor?: number; roughnessFactor?: number } }[];
    accessors?: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[];
    bufferViews?: { byteOffset?: number; byteLength: number }[];
  };
  const binStart = 28 + jsonLen;
  const bin = glb.subarray(binStart);
  const flipZ = assetPath.startsWith('assets/night/');
  const out: GlbPrimitiveData[] = [];
  for (const [mi, mesh] of (gltf.meshes ?? []).entries()) {
    for (const [pi, prim] of (mesh.primitives ?? []).entries()) {
      const pIdx = prim.attributes?.POSITION, nIdx = prim.attributes?.NORMAL, iIdx = prim.indices;
      if (pIdx === undefined || nIdx === undefined || iIdx === undefined) throw new Error(`GLB sem POSITION/NORMAL/indices: ${assetPath}`);
      const pAcc = gltf.accessors?.[pIdx]!, nAcc = gltf.accessors?.[nIdx]!, iAcc = gltf.accessors?.[iIdx]!;
      const pView = gltf.bufferViews?.[pAcc.bufferView]!, nView = gltf.bufferViews?.[nAcc.bufferView]!, iView = gltf.bufferViews?.[iAcc.bufferView]!;
      const pOff = bin.byteOffset + (pView.byteOffset ?? 0) + (pAcc.byteOffset ?? 0);
      const nOff = bin.byteOffset + (nView.byteOffset ?? 0) + (nAcc.byteOffset ?? 0);
      const iOff = bin.byteOffset + (iView.byteOffset ?? 0) + (iAcc.byteOffset ?? 0);
      const srcP = new Float32Array(bin.buffer, pOff, pAcc.count * 3);
      const srcN = new Float32Array(bin.buffer, nOff, nAcc.count * 3);
      const srcI = iAcc.componentType === 5123
        ? new Uint16Array(bin.buffer, iOff, iAcc.count)
        : new Uint32Array(bin.buffer, iOff, iAcc.count);
      const pos = new Float32Array(srcP.length), norm = new Float32Array(srcN.length);
      const min: [number, number, number] = [Infinity, Infinity, Infinity];
      const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < srcP.length; i += 3) {
        pos[i] = (flipZ ? srcP[i]! : -srcP[i]!) + 0;
        pos[i + 1] = srcP[i + 1]! + 0;
        pos[i + 2] = (flipZ ? -srcP[i + 2]! : srcP[i + 2]!) + 0;
        norm[i] = (flipZ ? srcN[i]! : -srcN[i]!) + 0;
        norm[i + 1] = srcN[i + 1]! + 0;
        norm[i + 2] = (flipZ ? -srcN[i + 2]! : srcN[i + 2]!) + 0;
        for (let k = 0; k < 3; k++) {
          const v = pos[i + k]! + 0;
          if (v < min[k]!) min[k] = v;
          if (v > max[k]!) max[k] = v;
        }
      }
      const ind = Int32Array.from(srcI);
      const sub = new Int32Array([0, 0, pAcc.count, 0, iAcc.count]);
      const geometryBuffer = Buffer.concat([
        Buffer.from(pos.buffer, pos.byteOffset, pos.byteLength),
        Buffer.from(norm.buffer, norm.byteOffset, norm.byteLength),
        Buffer.from(ind.buffer, ind.byteOffset, ind.byteLength),
        Buffer.from(sub.buffer, sub.byteOffset, sub.byteLength),
      ]);
      const geom = stableId(regionId, 'geom', `${assetId}:${mi}:${pi}`);
      const matIndex = prim.material ?? 0;
      const matDef = gltf.materials?.[matIndex];
      const matName = String(matDef?.name ?? `${assetId}-${matIndex}`);
      const mat = stableId(regionId, 'mat', `${assetId}:${matName}:${mi}:${pi}`);
      const bcf = matDef?.pbrMetallicRoughness?.baseColorFactor ?? [0.8, 0.8, 0.8, 1];
      const posBytes = pos.byteLength, normBytes = norm.byteLength, indBytes = ind.byteLength;
      out.push({
        geometryId: geom.id,
        geometryUniqueId: geom.uniqueId,
        geometryFile: `${geom.id}.babylonbinarymeshdata`,
        geometryBuffer,
        min: [min[0] + 0, min[1] + 0, min[2] + 0],
        max: [max[0] + 0, max[1] + 0, max[2] + 0],
        binaryInfo: {
          positionsAttrDesc: { count: pos.length, stride: 3, offset: 0, dataType: 1 },
          normalsAttrDesc: { count: norm.length, stride: 3, offset: posBytes, dataType: 1 },
          indicesAttrDesc: { count: ind.length, stride: 1, offset: posBytes + normBytes, dataType: 0 },
          subMeshesAttrDesc: { count: 1, stride: 5, offset: posBytes + normBytes + indBytes, dataType: 0 },
        },
        materialId: mat.id,
        materialUniqueId: mat.uniqueId,
        materialName: matName,
        albedo: [Number(bcf[0] ?? 0.8), Number(bcf[1] ?? 0.8), Number(bcf[2] ?? 0.8)],
        metallic: Number(matDef?.pbrMetallicRoughness?.metallicFactor ?? 0),
        roughness: Number(matDef?.pbrMetallicRoughness?.roughnessFactor ?? 1),
      });
    }
  }
  return out;
}

function configureGuideMesh(
  templateChild: EditorEntry,
  regionId: string,
  guideKey: string,
  guideName: string,
  parentUniqueId: number,
  sceneName: string,
  localPos: [number, number, number],
  localScale: [number, number, number],
  color: [number, number, number],
  visibility: number
): EditorEntry {
  const guide = clone(templateChild);
  const gid = stableId(regionId, 'guide', guideKey);
  const mid = stableId(regionId, 'guide-mat', guideKey);
  identify(guide, gid, guideName);
  guide.node.position = localPos;
  guide.node.scaling = localScale;
  guide.node.visibility = visibility;
  guide.node.metadata = { parentId: parentUniqueId, scripts: [] };
  guide.support.metadata = { ...(guide.support.metadata as Value), parentId: parentUniqueId };
  guide.node.delayLoadingFile = String(guide.node.delayLoadingFile).replace('assets/example.scene/', `assets/${sceneName}/`);
  guide.node.materialId = mid.id;
  guide.node.materialUniqueId = mid.uniqueId;
  const mats = guide.support.materials as Value[] | undefined;
  if (mats?.[0]) {
    mats[0].id = mid.id;
    mats[0].uniqueId = mid.uniqueId;
    mats[0].name = `guia-${guideKey}`;
    mats[0].albedo = color;
    mats[0].roughness = 1;
    mats[0].metallic = 0;
  }
  return guide;
}

export function generateWorld(
  sourceText: string,
  templates: Templates,
  geometryHashes: Record<string, string>,
  assetHash: string,
  options?: GenerateWorldOptions
): WorldBaseline {
  const content = parseRegionContent(JSON.parse(sourceText), 'região para edição');
  const sceneName = options?.sceneName ?? (content.formatVersion === 2 ? 'adventure.scene' : 'technical.scene');
  const allowedPaths = new Set(['assets/test-marker-flat.glb']);
  if (content.formatVersion === 2) {
    for (const a of content.assets) if (/^assets\/night\/[a-z0-9_-]+\.glb$/.test(a.path)) allowedPaths.add(a.path);
  }
  for (const o of content.presentation.objects) {
    if (o.kind === 'asset') {
      const path = content.assets.find(a => a.id === o.assetId)?.path;
      if (!path || !allowedPaths.has(path)) throw new Error(`${o.id}: M2/M3 suporta apenas os GLBs locais validados da região`);
    }
  }
  const nextGeometryHashes = clone(geometryHashes);
  const glbPrimitivesByAsset = new Map<string, GlbPrimitiveData[]>();
  if (options?.glbByPath) {
    for (const a of content.assets) {
      if (a.path === 'assets/test-marker-flat.glb') continue;
      const bytes = options.glbByPath[a.path];
      if (!bytes) throw new Error(`Buffer GLB ausente para geração da cena: ${a.path}`);
      const prims = extractGlbPrimitives(bytes, content.id, a.id, a.path);
      glbPrimitivesByAsset.set(a.id, prims);
      for (const p of prims) {
        nextGeometryHashes[p.geometryFile] = sha256(p.geometryBuffer);
        if (options.generatedGeometries) options.generatedGeometries[p.geometryFile] = p.geometryBuffer;
      }
    }
  }

  const colliderOwners = new Map<string, string>();
  for (const o of content.presentation.objects) {
    if (o.kind === 'asset' && o.colliders?.length) {
      for (const cid of o.colliders) colliderOwners.set(cid, o.id);
    }
  }

  const entries: EditorEntry[] = [], objects: ManagedObject[] = [];
  for (const box of content.colliders) {
    if (colliderOwners.has(box.id)) continue;
    const id = stableId(content.id, 'box', box.id), e = clone(templates.wrapper), childId = stableId(content.id, 'box-child', box.id), child = clone(templates.box);
    identify(e, id, `isekai:${box.id}`);
    e.support.basePoseMatrix = clone(identity);
    e.node.position = [box.x * 100, 0, box.z * 100];
    e.node.scaling = [box.width, box.height, box.depth];
    identify(child, childId, `forma:${box.id} (editar o pai)`);
    child.node.position = [0, 50, 0]; child.node.scaling = [1, 1, 1];
    child.node.metadata = { ...(child.node.metadata as Value), parentId: id.uniqueId };
    child.support.metadata = { ...(child.support.metadata as Value), parentId: id.uniqueId };
    child.node.delayLoadingFile = String(child.node.delayLoadingFile).replace('assets/example.scene/', `assets/${sceneName}/`);
    entries.push(e, child); objects.push({ sourceId: box.id, kind: 'box', meshId: id.id, uniqueId: id.uniqueId, childId: childId.id, childUniqueId: childId.uniqueId });
  }
  for (const o of content.presentation.objects) if (o.kind === 'asset') {
    const id = stableId(content.id, 'marker', o.id), childId = stableId(content.id, 'child', o.id);
    const e = clone(templates.wrapper), t = o.transform;
    identify(e, id, `isekai:${o.id}`);
    e.node.position = [t.position.x * 100, t.position.y * 100, t.position.z * 100];
    e.node.scaling = [t.scale.x * 100, t.scale.y * 100, t.scale.z * 100];
    e.node.rotationQuaternion = [0, Math.sin(t.rotationY / 2), 0, Math.cos(t.rotationY / 2)];
    entries.push(e);

    const customPrims = glbPrimitivesByAsset.get(o.assetId);
    if (!customPrims) {
      const child = clone(templates.child);
      identify(child, childId, `modelo:${o.id} (editar o pai)`);
      child.node.position = [0, 0, 0]; child.node.scaling = [1, 1, 1];
      child.node.metadata = { parentId: id.uniqueId, scripts: [] };
      child.support.metadata = { ...(child.support.metadata as Value), parentId: id.uniqueId };
      child.node.delayLoadingFile = String(child.node.delayLoadingFile).replace('assets/example.scene/', `assets/${sceneName}/`);
      entries.push(child);
    } else {
      for (const [pi, prim] of customPrims.entries()) {
        const partChild = clone(templates.child);
        const partId = pi === 0 ? childId : stableId(content.id, 'child-part', `${o.id}:${pi}`);
        const partName = customPrims.length === 1
          ? `modelo:${o.id} (editar o pai)`
          : `modelo:${o.id}:${pi + 1}-${prim.materialName} (editar o pai)`;
        identify(partChild, partId, partName);
        partChild.node.position = [0, 0, 0]; partChild.node.scaling = [1, 1, 1];
        partChild.node.metadata = { parentId: id.uniqueId, scripts: [] };
        partChild.support.metadata = { ...(partChild.support.metadata as Value), parentId: id.uniqueId };
        partChild.node.geometryId = prim.geometryId;
        partChild.node.geometryUniqueId = prim.geometryUniqueId;
        partChild.node.materialId = prim.materialId;
        partChild.node.materialUniqueId = prim.materialUniqueId;
        partChild.node.delayLoadingFile = `assets/${sceneName}/geometries/${prim.geometryFile}`;
        partChild.node.boundingBoxMinimum = clone(prim.min);
        partChild.node.boundingBoxMaximum = clone(prim.max);
        partChild.node._binaryInfo = clone(prim.binaryInfo);
        const partMat = stableId(content.id, 'instance-mat', `${o.id}:${pi}`);
        partChild.node.materialId = partMat.id;
        partChild.node.materialUniqueId = partMat.uniqueId;
        const mats = partChild.support.materials as Value[] | undefined;
        if (mats?.[0]) {
          mats[0].id = partMat.id;
          mats[0].uniqueId = partMat.uniqueId;
          mats[0].name = `${o.id}-${prim.materialName}`;
          mats[0].albedo = clone(prim.albedo);
          mats[0].metallic = prim.metallic;
          mats[0].roughness = prim.roughness;
        }
        entries.push(partChild);
      }
    }

    const linkedColliders: LinkedColliderOffset[] | undefined = o.colliders?.length
      ? o.colliders.map(cid => {
          const box = content.colliders.find(c => c.id === cid)!;
          entries.push(
            configureGuideMesh(
              templates.child,
              content.id,
              `col:${o.id}:${cid}`,
              `guia:colisor:${cid} (segue ${o.id} - nao exportar)`,
              id.uniqueId,
              sceneName,
              [(box.x - t.position.x) / t.scale.x + 0, -t.position.y / t.scale.y + 0, (box.z - t.position.z) / t.scale.z + 0],
              [box.width / t.scale.x, (box.height * 2) / t.scale.y, box.depth / t.scale.z],
              [0.95, 0.65, 0.2],
              0.25
            )
          );
          return { id: cid, dx: box.x - t.position.x, dz: box.z - t.position.z };
        })
      : undefined;

    const adventureRole: 'hub' | 'discovery' | 'sentinel' | undefined =
      content.prototype?.hubId === o.id ? 'hub'
      : content.prototype?.discoveryId === o.id ? 'discovery'
      : content.prototype?.sentinelId === o.id ? 'sentinel'
      : undefined;

    if (adventureRole === 'hub') {
      entries.push(
        configureGuideMesh(
          templates.child,
          content.id,
          `interact:${o.id}`,
          `guia:interacao:hub (raio 3m - nao exportar)`,
          id.uniqueId,
          sceneName,
          [0, 0, 0],
          [6 / t.scale.x, 0.1 / t.scale.y, 6 / t.scale.z],
          [0.25, 0.85, 0.78],
          0.25
        ),
        configureGuideMesh(
          templates.child,
          content.id,
          `return:${o.id}`,
          `guia:retorno-seguro:hub (z-3m - nao exportar)`,
          id.uniqueId,
          sceneName,
          [0, 0, -3 / t.scale.z],
          [0.75 / t.scale.x, 1.5 / t.scale.y, 0.75 / t.scale.z],
          [0.95, 0.8, 0.25],
          0.5
        )
      );
    } else if (adventureRole === 'discovery') {
      entries.push(
        configureGuideMesh(
          templates.child,
          content.id,
          `interact:${o.id}`,
          `guia:interacao:discovery (raio 3m - nao exportar)`,
          id.uniqueId,
          sceneName,
          [0, 0, 0],
          [6 / t.scale.x, 0.1 / t.scale.y, 6 / t.scale.z],
          [0.25, 0.85, 0.78],
          0.25
        )
      );
    } else if (adventureRole === 'sentinel' && content.prototype) {
      const range = content.prototype.tuning.powerRange;
      entries.push(
        configureGuideMesh(
          templates.child,
          content.id,
          `range:${o.id}`,
          `guia:alcance:sentinel (alcance ${range}m - nao exportar)`,
          id.uniqueId,
          sceneName,
          [0, 0, 0],
          [(range * 2) / t.scale.x, 0.08 / t.scale.y, (range * 2) / t.scale.z],
          [0.9, 0.35, 0.3],
          0.25
        )
      );
    }

    objects.push({
      sourceId: o.id,
      kind: 'marker',
      meshId: id.id,
      uniqueId: id.uniqueId,
      childId: childId.id,
      childUniqueId: childId.uniqueId,
      ...(linkedColliders ? { linkedColliders } : {}),
      ...(adventureRole ? { adventureRole } : {}),
    });
  }
  const floor = clone(templates.floor);
  identify(floor, stableId(content.id, 'reference', 'floor'), 'referencia:piso (nao exportar)');
  floor.node.rotation = [0, 0, 0]; delete floor.node.rotationQuaternion;
  floor.node.position = [0, 0, 0]; floor.node.scaling = [content.bounds.width / 1024, 1, content.bounds.depth / 1024];
  floor.node.delayLoadingFile = String(floor.node.delayLoadingFile).replace('assets/example.scene/', `assets/${sceneName}/`);
  entries.push(floor);
  if (options?.glbByPath) {
    const usedGeometries = new Set(entries.map(e => e.node.geometryId ? `${String(e.node.geometryId)}.babylonbinarymeshdata` : '').filter(Boolean));
    for (const key of Object.keys(nextGeometryHashes)) {
      if (!usedGeometries.has(key)) delete nextGeometryHashes[key];
    }
  }
  return { version: 1, sourceText, snapshot: { entries, geometryHashes: nextGeometryHashes }, objects, assetHash };
}
function byId(snapshot: EditorSnapshot, id: string) {
  const found = snapshot.entries.filter(e => e.node.id === id);
  if (found.length !== 1) throw new Error(`Editor: objeto ${id} ausente/duplicado. Arquivo ausente não é remoção; use world:remove para excluir explicitamente.`);
  return found[0]!;
}
function frozen(e: EditorEntry) {
  const n = clone(e.node);
  for (const k of ['position', 'scaling', 'rotation', 'rotationQuaternion']) delete n[k];
  return { node: n, support: e.support };
}
const near = (a: number, b: number) => Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(a), Math.abs(b));
function preserveNumber(value: number, old: number) { return near(value, old) ? old : value; }
export function worldPatch(baseline: WorldBaseline, saved: EditorSnapshot, assetExists: (path: string) => boolean) {
  const source = parseRegionContent(JSON.parse(baseline.sourceText), 'baseline', assetExists);
  if (!equal(baseline.snapshot.geometryHashes, saved.geometryHashes)) throw new Error('Editor: geometria alterada/ausente; GLB original deve permanecer intacto');
  if (saved.entries.length !== baseline.snapshot.entries.length) throw new Error('Editor: adição/remoção visual ainda não suportada. Use world:add/world:duplicate/world:remove; cópia da cena é preservada.');
  const target = JSON.parse(baseline.sourceText) as RegionContent;
  const managed = new Set(baseline.objects.map(o => o.meshId));
  // Filhos, referência, guias e campos não suportados não são transformações de autoria.
  for (const before of baseline.snapshot.entries) {
    const after = byId(saved, String(before.node.id));
    if (!equal(managed.has(String(before.node.id)) ? frozen(before) : before, managed.has(String(before.node.id)) ? frozen(after) : after)) throw new Error(`${String(before.node.name)}: alteração fora do recorte (filho/parent, guia, geometria, material, script ou identidade). Edite posição/escala/rotação Y do pai isekai.`);
  }
  for (const object of baseline.objects) {
    const old = byId(baseline.snapshot, object.meshId), edited = byId(saved, object.meshId);
    // Preserva bytes e yaw mesmo após Ctrl+S/quaternion equivalente sem mudança real.
    const oldTRS = rootTransform(old), trs = rootTransform(edited);
    if (equal(oldTRS, trs)) continue;
    if (object.kind === 'box') {
      if (!near(Math.sin(trs.rotationY / 2), 0)) throw new Error(`${object.sourceId}: caixa de colisão AABB não aceita rotação`);
      const box = target.colliders.find(c => c.id === object.sourceId)!;
      const height = preserveNumber(trs.scale[1]!, box.height);
      if (!near(trs.position[1]!, 0)) throw new Error(`${object.sourceId}: caixa AABB precisa manter Position Y = 0; Scale Y redimensiona a altura mantendo a base`);
      Object.assign(box, { x: preserveNumber(trs.position[0]! / 100, box.x), z: preserveNumber(trs.position[2]! / 100, box.z), width: preserveNumber(trs.scale[0]!, box.width), height, depth: preserveNumber(trs.scale[2]!, box.depth) });
    } else {
      const o = target.presentation.objects.find(o => o.id === object.sourceId)!;
      if (o.kind !== 'asset') throw new Error('Baseline: tipo incompatível');
      const t = o.transform;
      const px = preserveNumber(trs.position[0]! / 100, t.position.x);
      const py = preserveNumber(trs.position[1]! / 100, t.position.y);
      const pz = preserveNumber(trs.position[2]! / 100, t.position.z);
      const sx = preserveNumber(trs.scale[0]! / 100, t.scale.x);
      const sy = preserveNumber(trs.scale[1]! / 100, t.scale.y);
      const sz = preserveNumber(trs.scale[2]! / 100, t.scale.z);
      const delta = Math.atan2(Math.sin(trs.rotationY - t.rotationY), Math.cos(trs.rotationY - t.rotationY));
      const ry = near(delta, 0) ? t.rotationY : trs.rotationY;

      if (object.linkedColliders?.length) {
        const colNames = object.linkedColliders.map(c => c.id).join(', ');
        if (ry !== t.rotationY) throw new Error(`${object.sourceId}: obstáculo com colisor AABB vinculado (${colNames}) não aceita rotação; mantenha Rotation Y original e mova apenas Position X/Z`);
        if (sx !== t.scale.x || sy !== t.scale.y || sz !== t.scale.z) throw new Error(`${object.sourceId}: obstáculo com colisor AABB vinculado (${colNames}) não aceita escala; mantenha Scaling original e mova apenas Position X/Z`);
        if (!near(py, t.position.y)) throw new Error(`${object.sourceId}: obstáculo com colisor AABB vinculado (${colNames}) precisa manter Position Y = ${t.position.y * 100} no piso; mova apenas Position X/Z`);
        t.position.x = px;
        t.position.z = pz;
        for (const lc of object.linkedColliders) {
          const box = target.colliders.find(c => c.id === lc.id);
          if (!box) throw new Error(`${object.sourceId}: colisor vinculado inexistente ${lc.id}`);
          box.x = preserveNumber(px + lc.dx, box.x);
          box.z = preserveNumber(pz + lc.dz, box.z);
        }
      } else {
        if (object.adventureRole && !near(py, t.position.y)) {
          throw new Error(`${object.sourceId}: ponto interativo da aventura (${object.adventureRole}) precisa manter Position Y = ${t.position.y * 100} no piso; mova apenas Position X/Z`);
        }
        t.position.x = px; t.position.y = py; t.position.z = pz;
        t.scale.x = sx; t.scale.y = sy; t.scale.z = sz;
        t.rotationY = ry;
      }
    }
  }
  parseRegionContent(target, 'proposta completa', assetExists);
  const changes = describeChanges(source, target);
  return { targetText: changes.length ? JSON.stringify(target, null, 2) + '\n' : baseline.sourceText, changes, sceneHash: snapshotHash(saved) };
}
export function snapshotHash(snapshot: EditorSnapshot) {
  return sha256(JSON.stringify({ entries: [...snapshot.entries].sort((a, b) => String(a.node.id).localeCompare(String(b.node.id))), geometryHashes: Object.fromEntries(Object.entries(snapshot.geometryHashes).sort()) }));
}
export function describeChanges(before: RegionContent, after: RegionContent): string[] {
  const lines: string[] = [];
  for (const [name, a, b] of [['colisor', before.colliders, after.colliders], ['visual', before.presentation.objects, after.presentation.objects]] as const) {
    for (const old of a) {
      const current = b.find(v => v.id === old.id);
      if (!current) lines.push(`REMOVER ${name} ${old.id}: ${JSON.stringify(old)}`);
      else if (!equal(old, current)) lines.push(`${name} ${old.id}\n- ${JSON.stringify(old)}\n+ ${JSON.stringify(current)}`);
    }
    for (const current of b) if (!a.some(v => v.id === current.id)) lines.push(`ADICIONAR ${name} ${current.id}: ${JSON.stringify(current)}`);
  }
  if (before.prototype && after.prototype) {
    const rb = regionRules(before).adventure!, ra = regionRules(after).adventure!;
    for (const role of ['hub', 'discovery', 'sentinel'] as const) {
      if (!equal(rb[role], ra[role])) {
        const bInfo = role === 'hub' ? { ...rb[role], retornoSeguro: { x: rb.hub.x, z: rb.hub.z - 3 } } : rb[role];
        const aInfo = role === 'hub' ? { ...ra[role], retornoSeguro: { x: ra.hub.x, z: ra.hub.z - 3 } } : ra[role];
        lines.push(`interação ${role} (${ra[role].id})\n- ${JSON.stringify(bInfo)}\n+ ${JSON.stringify(aInfo)}`);
      }
    }
  }
  return lines;
}
export type AuthorOperation = { kind: 'box' | 'marker'; id: string; x: number; z: number } | { kind: 'duplicate'; id: string; newId: string; x: number; z: number } | { kind: 'remove'; id: string };
/** Alternativa estreita à duplicação visual; não finge suportar Add/Duplicate do Editor. */
export function authorObject(sourceText: string, op: AuthorOperation, assetExists: (path: string) => boolean) {
  const source = parseRegionContent(JSON.parse(sourceText), 'fonte', assetExists), target = clone(source);
  if (op.kind === 'remove') {
    const box = target.colliders.find(c => c.id === op.id), visual = target.presentation.objects.find(o => o.id === op.id);
    if (!box && !visual) throw new Error(`ID inexistente: ${op.id}`);
    if (visual?.kind === 'collider') throw new Error('Remova o ID do colisor; o par visual é removido junto');
    const removedColliders = new Set<string>(box ? [box.id] : visual?.kind === 'asset' && visual.colliders ? visual.colliders : []);
    target.colliders = target.colliders.filter(c => !removedColliders.has(c.id));
    target.presentation.objects = target.presentation.objects.filter(o => o.id !== op.id && !(o.kind === 'collider' && removedColliders.has(o.colliderId)));
    for (const o of target.presentation.objects) {
      if (o.kind === 'asset' && o.colliders) {
        o.colliders = o.colliders.filter(cid => !removedColliders.has(cid));
        if (!o.colliders.length) delete o.colliders;
      }
    }
  } else if (op.kind === 'duplicate') {
    const box = source.colliders.find(c => c.id === op.id), marker = source.presentation.objects.find(o => o.id === op.id);
    if (box) {
      target.colliders.push({ ...box, id: op.newId, x: op.x, z: op.z });
      target.presentation.objects.push({ id: `visual-${op.newId}`, kind: 'collider', colliderId: op.newId });
    } else if (marker?.kind === 'asset') {
      const copy = clone(marker);
      copy.id = op.newId;
      const dx = op.x - marker.transform.position.x, dz = op.z - marker.transform.position.z;
      copy.transform.position.x = op.x;
      copy.transform.position.z = op.z;
      if (marker.colliders?.length) {
        copy.colliders = marker.colliders.map((cid, idx) => {
          const origCol = source.colliders.find(c => c.id === cid)!;
          const newColId = marker.colliders!.length === 1 ? `${op.newId}-body` : `${op.newId}-col-${idx}`;
          target.colliders.push({ ...origCol, id: newColId, x: origCol.x + dx, z: origCol.z + dz });
          target.presentation.objects.push({ id: `visual-${newColId}`, kind: 'collider', colliderId: newColId });
          return newColId;
        });
      }
      target.presentation.objects.push(copy);
    } else throw new Error(`Objeto duplicável inexistente: ${op.id}`);
  } else if (op.kind === 'box') {
    target.colliders.push({ id: op.id, x: op.x, z: op.z, width: 1, depth: 1, height: 1 });
    target.presentation.objects.push({ id: `visual-${op.id}`, kind: 'collider', colliderId: op.id });
  } else {
    const asset = target.assets.find(a => a.path === 'assets/test-marker-flat.glb') ?? target.assets.find(a => a.path === 'assets/night/rock.glb') ?? target.assets[0];
    if (!asset) throw new Error('GLB local ausente na região');
    target.presentation.objects.push({ id: op.id, kind: 'asset', assetId: asset.id, transform: { position: { x: op.x, y: 0, z: op.z }, rotationY: 0, scale: { x: 1, y: 1, z: 1 } } });
  }
  parseRegionContent(target, 'composição completa', assetExists);
  return { targetText: JSON.stringify(target, null, 2) + '\n', changes: describeChanges(source, target) };
}
export function validateBaseline(baseline: WorldBaseline) {
  if (baseline.version !== 1 || !Array.isArray(baseline.objects)) throw new Error('Transação M2/M3 inválida');
  worldPatch(baseline, baseline.snapshot, () => true);
  for (const e of baseline.snapshot.entries) if (e.node.localMatrix && !equal(e.node.localMatrix, identity)) throw new Error('Baseline: matriz não suportada');
}
