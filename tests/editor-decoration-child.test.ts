import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js';
import { RegionAssets } from '../apps/client/src/assets.ts';
import { normalizeConfirmedMarkerChild, preparePilotPatch, readEditorSnapshot, type EditorSnapshot } from '../scripts/editor-pilot.ts';

const session = new URL('../pilots/editor-m13/sessions/avaliacao-01/', import.meta.url);
const source = readFileSync(new URL('source-before.json', session), 'utf8');
const before = readEditorSnapshot(fileURLToPath(new URL('editor-before.scene', session)));
const edited = readEditorSnapshot(fileURLToPath(new URL('editor-confirmed-child.scene', session)));
const wrapperName = 'isekai:marker-a', childName = 'test-cube-base-pivot';
function node(snapshot: EditorSnapshot, name: string) { return snapshot.entries.find(e => e.node.name === name)!.node; }
function matrix(n: Record<string, unknown>) {
  return Matrix.Compose(Vector3.FromArray(n.scaling as number[]), Quaternion.FromArray(n.rotationQuaternion as number[]), Vector3.FromArray(n.position as number[]));
}

test('filho ciano confirmado: GLB real mantém todos os vértices mundiais e altera apenas a decoração', async () => {
  assert.throws(() => preparePilotPatch(source, before, edited, () => true), /isekai:block-east/);
  const normalized = normalizeConfirmedMarkerChild(before, edited);
  const { patch, targetText } = preparePilotPatch(source, before, normalized.snapshot, () => true);
  const transform = patch.changes.decoration.after;
  assert(Math.abs(transform.position.x - 40.30127018922193) < 1e-10);
  assert(Math.abs(transform.position.z + 28) < 1e-10);
  assert.deepEqual(patch.changes.collider.after, patch.changes.collider.before);
  const expected = JSON.parse(source); expected.presentation.objects.find((o: { id: string }) => o.id === 'marker-a').transform = transform;
  assert.deepEqual(JSON.parse(targetText), expected, 'todos os outros objetos, colisores e campos preservados');

  const child = node(edited, childName), parent = node(edited, wrapperName);
  const childWorld = matrix(child).multiply(matrix(parent));
  const descriptor = (child._binaryInfo as { positionsAttrDesc: { count: number; offset: number } }).positionsAttrDesc;
  const binary = readFileSync(new URL(`editor-confirmed-child.scene/geometries/${basename(child.delayLoadingFile as string)}`, session));
  const editorPoints: Vector3[] = [];
  for (let i = 0; i < descriptor.count; i += 3) {
    const p = new Vector3(binary.readFloatLE(descriptor.offset + i * 4), binary.readFloatLE(descriptor.offset + (i + 1) * 4), binary.readFloatLE(descriptor.offset + (i + 2) * 4));
    editorPoints.push(Vector3.TransformCoordinates(p, childWorld).scale(.01));
  }
  const engine = new NullEngine(), scene = new Scene(engine);
  const pool = new RegionAssets(scene, () => LoadAssetContainerAsync(new Uint8Array(readFileSync(new URL('../apps/client/public/assets/test-marker-flat.glb', import.meta.url))), scene, { pluginExtension: '.glb' }));
  try {
    const lease = await pool.acquire('marker.glb', 'confirmed-child', transform);
    const mesh = lease.root.getChildMeshes().find(m => m.getTotalVertices() > 0)!;
    const vertices = mesh.getVerticesData('position')!, world = mesh.computeWorldMatrix(true), actual: Vector3[] = [];
    for (let i = 0; i < vertices.length; i += 3) actual.push(Vector3.TransformCoordinates(Vector3.FromArray(vertices, i), world));
    assert.equal(actual.length, 24); assert.equal(editorPoints.length, actual.length);
    for (const p of editorPoints) assert(Math.min(...actual.map(q => Vector3.Distance(p, q))) < 1e-5, 'posição mundial equivalente preservando conversão glTF');
    for (const p of actual) assert(Math.min(...editorPoints.map(q => Vector3.Distance(p, q))) < 1e-5);
    lease.dispose();
  } finally { pool.dispose(); scene.dispose(); engine.dispose(); }
});

test('conversão explícita recusa wrapper, rotação/pivô/parent, geometria e identidade ambíguos', () => {
  const mutations: ((s: EditorSnapshot) => void)[] = [
    s => { node(s, wrapperName).position = [0, 0, 0]; },
    s => { node(s, childName).rotationQuaternion = [0, .1, 0, Math.sqrt(.99)]; },
    s => { node(s, childName).metadata = { parentId: 3 }; },
    s => { node(s, childName).localMatrix = [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    s => { node(s, childName).scaling = [-1, 1, 1]; },
    s => { const key = basename(node(s, childName).delayLoadingFile as string); s.geometryHashes[key] = 'changed'; },
    s => { s.entries.push(structuredClone(s.entries.find(e => e.node.name === childName)!)); },
  ];
  for (const mutate of mutations) { const data = structuredClone(edited); mutate(data); assert.throws(() => normalizeConfirmedMarkerChild(before, data)); }
});
