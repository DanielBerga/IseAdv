import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { parseRegionContent, type RegionContent } from '../packages/shared/src/content.ts';
import { rootTransform, sha256, type EditorEntry, type EditorSnapshot } from './editor-pilot.ts';

// Somente o formato 5.5.2 do piloto e os salvamentos 5.5.3 observados no M2. Nenhum script/cena é executado aqui.
type Value = Record<string, unknown>;
export interface ManagedObject { sourceId: string; kind: 'box' | 'marker'; meshId: string; uniqueId: number; childId?: string; childUniqueId?: number }
export interface WorldBaseline { version: 1; sourceText: string; snapshot: EditorSnapshot; objects: ManagedObject[]; assetHash: string }
export interface Templates { box: EditorEntry; wrapper: EditorEntry; child: EditorEntry; floor: EditorEntry }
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
export function generateWorld(sourceText: string, templates: Templates, geometryHashes: Record<string, string>, assetHash: string): WorldBaseline {
  const content = parseRegionContent(JSON.parse(sourceText), 'região para edição');
  for (const o of content.presentation.objects) if (o.kind === 'asset' && content.assets.find(a => a.id === o.assetId)?.path !== 'assets/test-marker-flat.glb') throw new Error(`${o.id}: M2 suporta apenas o GLB ciano já validado`);
  const entries: EditorEntry[] = [], objects: ManagedObject[] = [];
  for (const box of content.colliders) {
    const id = stableId(content.id, 'box', box.id), e = clone(templates.wrapper), childId = stableId(content.id, 'box-child', box.id), child = clone(templates.box);
    identify(e, id, `isekai:${box.id}`);
    e.support.basePoseMatrix = clone(identity);
    e.node.position = [box.x * 100, 0, box.z * 100];
    e.node.scaling = [box.width, box.height, box.depth];
    identify(child, childId, `forma:${box.id} (editar o pai)`);
    child.node.position = [0, 50, 0]; child.node.scaling = [1, 1, 1];
    child.node.metadata = { ...(child.node.metadata as Value), parentId: id.uniqueId };
    child.support.metadata = { ...(child.support.metadata as Value), parentId: id.uniqueId };
    child.node.delayLoadingFile = String(child.node.delayLoadingFile).replace('assets/example.scene/', 'assets/technical.scene/');
    entries.push(e, child); objects.push({ sourceId: box.id, kind: 'box', meshId: id.id, uniqueId: id.uniqueId, childId: childId.id, childUniqueId: childId.uniqueId });
  }
  for (const o of content.presentation.objects) if (o.kind === 'asset') {
    const id = stableId(content.id, 'marker', o.id), childId = stableId(content.id, 'child', o.id);
    const e = clone(templates.wrapper), child = clone(templates.child), t = o.transform;
    identify(e, id, `isekai:${o.id}`); identify(child, childId, `modelo:${o.id} (editar o pai)`);
    e.node.position = [t.position.x * 100, t.position.y * 100, t.position.z * 100];
    e.node.scaling = [t.scale.x * 100, t.scale.y * 100, t.scale.z * 100];
    e.node.rotationQuaternion = [0, Math.sin(t.rotationY / 2), 0, Math.cos(t.rotationY / 2)];
    child.node.position = [0, 0, 0]; child.node.scaling = [1, 1, 1];
    child.node.metadata = { parentId: id.uniqueId, scripts: [] };
    child.support.metadata = { ...(child.support.metadata as Value), parentId: id.uniqueId };
    child.node.delayLoadingFile = String(child.node.delayLoadingFile).replace('assets/example.scene/', 'assets/technical.scene/');
    entries.push(e, child); objects.push({ sourceId: o.id, kind: 'marker', meshId: id.id, uniqueId: id.uniqueId, childId: childId.id, childUniqueId: childId.uniqueId });
  }
  const floor = clone(templates.floor);
  identify(floor, stableId(content.id, 'reference', 'floor'), 'referencia:piso (nao exportar)');
  floor.node.rotation = [0, 0, 0]; delete floor.node.rotationQuaternion;
  floor.node.position = [0, 0, 0]; floor.node.scaling = [content.bounds.width / 1024, 1, content.bounds.depth / 1024];
  floor.node.delayLoadingFile = String(floor.node.delayLoadingFile).replace('assets/example.scene/', 'assets/technical.scene/');
  entries.push(floor);
  return { version: 1, sourceText, snapshot: { entries, geometryHashes: clone(geometryHashes) }, objects, assetHash };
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
  // Filhos, referência e campos não suportados não são transformações de autoria.
  for (const before of baseline.snapshot.entries) {
    const after = byId(saved, String(before.node.id));
    if (!equal(managed.has(String(before.node.id)) ? frozen(before) : before, managed.has(String(before.node.id)) ? frozen(after) : after)) throw new Error(`${String(before.node.name)}: alteração fora do recorte (filho/parent, geometria, material, script ou identidade). Edite posição/escala/rotação Y do pai isekai.`);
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
      for (const [i, axis] of ['x', 'y', 'z'].entries()) {
        const key = axis as 'x' | 'y' | 'z';
        t.position[key] = preserveNumber(trs.position[i]! / 100, t.position[key]);
        t.scale[key] = preserveNumber(trs.scale[i]! / 100, t.scale[key]);
      }
      const delta = Math.atan2(Math.sin(trs.rotationY - t.rotationY), Math.cos(trs.rotationY - t.rotationY));
      t.rotationY = near(delta, 0) ? t.rotationY : trs.rotationY;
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
    target.colliders = target.colliders.filter(c => c.id !== op.id);
    target.presentation.objects = target.presentation.objects.filter(o => o.id !== op.id && !(o.kind === 'collider' && o.colliderId === op.id));
  } else if (op.kind === 'duplicate') {
    const box = source.colliders.find(c => c.id === op.id), marker = source.presentation.objects.find(o => o.id === op.id);
    if (box) {
      target.colliders.push({ ...box, id: op.newId, x: op.x, z: op.z });
      target.presentation.objects.push({ id: `visual-${op.newId}`, kind: 'collider', colliderId: op.newId });
    } else if (marker?.kind === 'asset') target.presentation.objects.push({ ...clone(marker), id: op.newId, transform: { ...clone(marker.transform), position: { ...marker.transform.position, x: op.x, z: op.z } } });
    else throw new Error(`Objeto duplicável inexistente: ${op.id}`);
  } else if (op.kind === 'box') {
    target.colliders.push({ id: op.id, x: op.x, z: op.z, width: 1, depth: 1, height: 1 });
    target.presentation.objects.push({ id: `visual-${op.id}`, kind: 'collider', colliderId: op.id });
  } else {
    const asset = target.assets.find(a => a.path === 'assets/test-marker-flat.glb');
    if (!asset) throw new Error('GLB ciano mínimo ausente');
    target.presentation.objects.push({ id: op.id, kind: 'asset', assetId: asset.id, transform: { position: { x: op.x, y: 0, z: op.z }, rotationY: 0, scale: { x: 1, y: 1, z: 1 } } });
  }
  parseRegionContent(target, 'composição completa', assetExists);
  return { targetText: JSON.stringify(target, null, 2) + '\n', changes: describeChanges(source, target) };
}
export function validateBaseline(baseline: WorldBaseline) {
  if (baseline.version !== 1 || !Array.isArray(baseline.objects)) throw new Error('Transação M2 inválida');
  worldPatch(baseline, baseline.snapshot, () => true);
  for (const e of baseline.snapshot.entries) if (e.node.localMatrix && !equal(e.node.localMatrix, identity)) throw new Error('Baseline: matriz não suportada');
}
