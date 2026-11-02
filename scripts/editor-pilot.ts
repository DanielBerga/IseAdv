import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parseRegionContent, type ObjectTransform, type RegionContent } from '../packages/shared/src/content.ts';

// Adaptador do experimento 5.5.2 inspecionado, não um importador de cenas.
type RecordValue = Record<string, unknown>;
export interface EditorEntry { node: RecordValue; support: RecordValue }
export interface EditorSnapshot { entries: EditorEntry[]; geometryHashes: Record<string, string> }
type Collider = RegionContent['colliders'][number];
export interface PilotPatch {
  formatVersion: 1; baselineHash: string; targetHash: string; sceneHash: string;
  confirmedChild?: { inputSceneHash: string; childId: string; wrapperId: string; scope: 'marker-a' };
  changes: { collider: { id: 'block-east'; before: Collider; after: Collider };
    decoration: { id: 'marker-a'; before: ObjectTransform; after: ObjectTransform } };
}
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const gltfBasePose = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const sha256 = (text: string | Uint8Array) => createHash('sha256').update(text).digest('hex');
function record(value: unknown): RecordValue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Editor: objeto serializado esperado');
  return value as RecordValue;
}
function vec(value: unknown, count = 3): number[] {
  if (!Array.isArray(value) || value.length !== count || value.some(v => typeof v !== 'number' || !Number.isFinite(v))) throw new Error('Editor: vetor finito inválido');
  return value as number[];
}
function near(a: number, b: number) { return Math.abs(a - b) < 1e-8; }
function sameNumbers(a: unknown, b: number[]) { return vec(a, b.length).every((v, i) => near(v, b[i]!)); }

export function readEditorSnapshot(directory: string): EditorSnapshot {
  const entries: EditorEntry[] = [];
  for (const kind of ['meshes', 'nodes']) for (const f of readdirSync(join(directory, kind), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!f.isFile() || !f.name.endsWith('.json')) continue;
    const data = record(JSON.parse(readFileSync(join(directory, kind, f.name), 'utf8')));
    if (kind === 'nodes') entries.push({ node: data, support: {} });
    else {
      if (!Array.isArray(data.meshes) || data.meshes.length !== 1 || ['transformNodes', 'cameras', 'lights'].some(k => !Array.isArray(data[k]) || data[k].length)) throw new Error('Editor: envelope de mesh diferente da amostra 5.5.2');
      const { meshes, ...support } = data;
      entries.push({ node: record(meshes[0]), support });
    }
  }
  const geometryHashes: Record<string, string> = {};
  for (const f of readdirSync(join(directory, 'geometries'), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!f.isFile()) throw new Error('Editor: geometria deve ser arquivo local plano');
    geometryHashes[f.name] = sha256(readFileSync(join(directory, 'geometries', f.name)));
  }
  return { entries, geometryHashes };
}
function selected(snapshot: EditorSnapshot, name: string): EditorEntry {
  const matches = snapshot.entries.filter(e => e.node.name === name);
  if (matches.length !== 1) throw new Error(`Editor: ID explícito ${name} ausente ou duplicado`);
  return matches[0]!;
}
function yaw(node: RecordValue): number {
  if (node.rotationQuaternion !== undefined) {
    const [x, y, z, w] = vec(node.rotationQuaternion, 4) as [number, number, number, number];
    if (!near(Math.hypot(x, y, z, w), 1) || !near(x, 0) || !near(z, 0)) throw new Error('Editor: quaternion com pitch/roll ou norma não suportada');
    if (node.rotation !== undefined && !sameNumbers(node.rotation, [0, 0, 0])) throw new Error('Editor: duas rotações concorrentes');
    return 2 * Math.atan2(y, w);
  }
  const [x, y, z] = vec(node.rotation) as [number, number, number];
  if (!near(x, 0) || !near(z, 0)) throw new Error('Editor: pitch/roll não suportados');
  return y;
}
export function rootTransform(entry: EditorEntry) {
  const n = entry.node, metadata = record(n.metadata ?? {});
  if (n.parentId != null || metadata.parentId != null || record(entry.support.metadata ?? {}).parentId != null) throw new Error('Editor: parent no objeto selecionado não suportado');
  for (const key of ['localMatrix', 'pivotMatrix', 'preTransformMatrix']) if (n[key] !== undefined && !sameNumbers(n[key], identity)) throw new Error(`Editor: ${key} não suportada`);
  for (const key of ['animations', 'instances']) if (n[key] !== undefined && (!Array.isArray(n[key]) || n[key].length)) throw new Error(`Editor: ${key} não suportado`);
  if (Array.isArray(metadata.scripts) && metadata.scripts.length) throw new Error('Editor: remover vínculo de script do objeto selecionado');
  if (n.billboardMode !== undefined && n.billboardMode !== 0) throw new Error('Editor: billboard não suportado');
  const position = vec(n.position), scale = vec(n.scaling);
  if (scale.some(v => v <= 0)) throw new Error('Editor: escala deve ser positiva');
  return { position, scale, rotationY: yaw(n) };
}
function frozen(entry: EditorEntry) {
  const node = { ...entry.node };
  for (const key of ['position', 'scaling', 'rotation', 'rotationQuaternion']) delete node[key];
  return { node, support: entry.support };
}
function frozenScope(snapshot: EditorSnapshot) {
  const collider = selected(snapshot, 'isekai:block-east'), marker = selected(snapshot, 'isekai:marker-a');
  const children = snapshot.entries.filter(e => e.node.parentId === marker.node.id || e.node.parentId === marker.node.uniqueId || record(e.node.metadata ?? {}).parentId === marker.node.uniqueId);
  if (children.length !== 1) throw new Error('Editor: este piloto exige o único mesh filho original do GLB');
  return { collider: frozen(collider), marker: frozen(marker), children, geometryHashes: snapshot.geometryHashes };
}
function extract(snapshot: EditorSnapshot, oldCollider: Collider) {
  const box = selected(snapshot, 'isekai:block-east'), marker = selected(snapshot, 'isekai:marker-a');
  const b = rootTransform(box), m = rootTransform(marker), metadata = record(box.node.metadata ?? {});
  if (!near(b.rotationY, 0)) throw new Error('Editor: rotação do colisor não suportada');
  if (metadata.type !== 'Box' || !sameNumbers(box.node.boundingBoxMinimum, [-50, -50, -50]) || !sameNumbers(box.node.boundingBoxMaximum, [50, 50, 50])) throw new Error('Editor: primitiva do bloco diferente da amostra de 100 unidades');
  if (box.support.basePoseMatrix !== undefined && !sameNumbers(box.support.basePoseMatrix, identity)) throw new Error('Editor: basePose do colisor não suportada');
  if (!sameNumbers(marker.support.basePoseMatrix, gltfBasePose) || marker.node.geometryId !== undefined) throw new Error('Editor: wrapper/conversão glTF diferente da amostra');
  const height = b.scale[1]!;
  if (!near(height, oldCollider.height) || !near(b.position[1]! / 100 - height / 2, 0)) throw new Error('Editor: altura/base Y=0 do colisor devem ser preservadas');
  return {
    collider: { ...oldCollider, x: b.position[0]! / 100, z: b.position[2]! / 100, width: b.scale[0]!, depth: b.scale[2]! },
    transform: { position: { x: m.position[0]! / 100, y: m.position[1]! / 100, z: m.position[2]! / 100 }, rotationY: m.rotationY,
      scale: { x: m.scale[0]! / 100, y: m.scale[1]! / 100, z: m.scale[2]! / 100 } },
  };
}
function scope(content: RegionContent) {
  const collider = content.colliders.find(c => c.id === 'block-east');
  const decoration = content.presentation.objects.find(o => o.id === 'marker-a');
  if (!collider || decoration?.kind !== 'asset') throw new Error('Fonte: IDs do piloto ausentes/tipo alterado');
  return { collider, decoration };
}
/** Exceção explícita após o usuário confirmar o filho ciano; não libera o importador comum. */
export function normalizeConfirmedMarkerChild(before: EditorSnapshot, edited: EditorSnapshot) {
  const wrapper = selected(before, 'isekai:marker-a'), liveWrapper = selected(edited, 'isekai:marker-a');
  if (!isDeepStrictEqual(wrapper, liveWrapper)) throw new Error('Decoração: wrapper também mudou; conversão do filho não pode ser presumida');
  const children = before.entries.filter(e => record(e.node.metadata ?? {}).parentId === wrapper.node.uniqueId);
  if (children.length !== 1 || children[0]!.node.name !== 'test-cube-base-pivot') throw new Error('Decoração: filho conhecido da baseline ausente/ambíguo');
  const original = children[0]!, matches = edited.entries.filter(e => e.node.id === original.node.id);
  if (matches.length !== 1) throw new Error('Decoração: ID do filho confirmado ausente/duplicado');
  const child = matches[0]!;
  const unchanged = (entry: EditorEntry) => {
    const node = { ...entry.node }; delete node.position; delete node.scaling;
    return { node, support: entry.support };
  };
  if (!isDeepStrictEqual(unchanged(original), unchanged(child))) throw new Error('Decoração: só posição/escala do filho confirmado são suportadas; parent, rotação, pivô e geometria devem permanecer');
  if (!sameNumbers(original.node.position, [0, 0, 0]) || !sameNumbers(original.node.scaling, [1, 1, 1]) || !near(yaw(child.node), 0)) throw new Error('Decoração: baseline do filho deve ser identidade, sem rotação adicional');
  const geometry = original.node.delayLoadingFile;
  if (typeof geometry !== 'string' || !before.geometryHashes[basename(geometry)] || before.geometryHashes[basename(geometry)] !== edited.geometryHashes[basename(geometry)]) throw new Error('Decoração: geometria original do GLB mudou');
  const p = rootTransform(wrapper), offset = vec(child.node.position), scale = vec(child.node.scaling);
  if (scale.some(value => value <= 0)) throw new Error('Decoração: escala deve ser positiva');
  const dx = offset[0]! * p.scale[0]!, dz = offset[2]! * p.scale[2]!;
  const cosine = Math.cos(p.rotationY), sine = Math.sin(p.rotationY);
  // Filho sem rotação: SRT pode ser absorvido no pai sem introduzir shear.
  const normalized = structuredClone(before), normalizedWrapper = selected(normalized, 'isekai:marker-a');
  normalizedWrapper.node.position = [p.position[0]! + cosine * dx + sine * dz,
    p.position[1]! + offset[1]! * p.scale[1]!, p.position[2]! - sine * dx + cosine * dz];
  normalizedWrapper.node.scaling = p.scale.map((value, i) => value * scale[i]!);
  // Colisores e demais elementos vêm da baseline do jogo, não do template reaberto.
  return { snapshot: normalized, receipt: { childId: String(original.node.id), wrapperId: String(wrapper.node.id), scope: 'marker-a' as const } };
}
export function preparePilotPatch(sourceText: string, before: EditorSnapshot, after: EditorSnapshot, assetExists: (path: string) => boolean) {
  const content = parseRegionContent(JSON.parse(sourceText), 'baseline da região', assetExists), original = scope(content);
  const baseline = extract(before, original.collider), edited = extract(after, original.collider);
  if (!isDeepStrictEqual(baseline.collider, original.collider) || !isDeepStrictEqual(baseline.transform, original.decoration.transform)) throw new Error('Editor: baseline não reproduz a fonte; preparar novamente a partir do JSON atual');
  if (!isDeepStrictEqual(frozenScope(before), frozenScope(after))) throw new Error('Editor: identidade, parent/conversão, geometria ou filho do GLB alterado fora do recorte');
  // Clonar o documento original preserva campos/ordem fora do recorte; o validador não é serializador.
  const target = JSON.parse(sourceText) as RegionContent, targetScope = scope(target);
  Object.assign(targetScope.collider, edited.collider); targetScope.decoration.transform = edited.transform;
  parseRegionContent(target, 'proposta completa da região', assetExists);
  const targetText = isDeepStrictEqual(target, JSON.parse(sourceText)) ? sourceText : JSON.stringify(target, null, 2) + '\n';
  const patch: PilotPatch = { formatVersion: 1, baselineHash: sha256(sourceText), targetHash: sha256(targetText), sceneHash: sha256(JSON.stringify(after)), changes: {
    collider: { id: 'block-east', before: original.collider, after: edited.collider },
    decoration: { id: 'marker-a', before: original.decoration.transform, after: edited.transform },
  } };
  return { patch, targetText };
}
export function decideWrite(current: string, baseline: string, target: string, revert = false): string | null {
  const currentHash = sha256(current), expected = revert ? target : baseline, destination = revert ? baseline : target;
  if (currentHash === sha256(destination)) return null;
  if (currentHash !== sha256(expected)) throw new Error('Conflito de hash: fonte mudou desde a preparação; nenhuma escrita realizada');
  return destination;
}
/** Staging no mesmo diretório, comparação imediatamente antes do rename; não restaurar backup às cegas. */
export function guardedWrite(filename: string, current: string, destination: string) {
  const temporary = `${filename}.m13-${process.pid}.tmp`;
  let created = false;
  if (sha256(readFileSync(filename)) !== sha256(current)) throw new Error('Conflito de hash antes de preparar escrita');
  try {
    writeFileSync(temporary, destination, { flag: 'wx' });
    created = true;
    if (sha256(readFileSync(filename)) !== sha256(current)) throw new Error('Conflito de hash antes de aplicar escrita');
    renameSync(temporary, filename);
  } finally { if (created && existsSync(temporary)) unlinkSync(temporary); }
}
