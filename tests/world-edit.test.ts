import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { execFileSync } from 'node:child_process';
import { parseRegionContent, regionRules, movePosition, MOVEMENT } from '@isekai/shared';
import { authorObject, generateWorld, worldPatch, type Templates } from '../scripts/world-edit.ts';
import { readEditorSnapshot, sha256, type EditorSnapshot } from '../scripts/editor-pilot.ts';
import { WorldWorkspace, treeHash } from '../scripts/world-workspace.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = join(root, 'pilots/editor-m13/editor-after.scene');
const snapshot = readEditorSnapshot(fixture);
const entry = (name: string) => snapshot.entries.find(e => e.node.name === name)!;
const templates: Templates = { box: entry('isekai:block-east'), wrapper: entry('isekai:marker-a'), child: entry('test-cube-base-pivot'), floor: entry('reference-floor') };
const source = readFileSync(join(root, 'pilots/editor-m13/sessions/avaliacao-01/source-before.json'), 'utf8');
const baseline = () => generateWorld(source, templates, snapshot.geometryHashes, 'asset');
function n(scene: EditorSnapshot, name: string) { return scene.entries.find(e => e.node.name === name)!.node; }
function tempWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'isekai-m2-'));
  mkdirSync(join(dir, 'pilots/editor-m13/project'), { recursive: true });
  cpSync(fixture, join(dir, 'pilots/editor-m13/editor-after.scene'), { recursive: true });
  cpSync(join(root, 'pilots/editor-m13/project/project.bjseditor'), join(dir, 'pilots/editor-m13/project/project.bjseditor'));
  mkdirSync(join(dir, 'apps/client/public/assets'), { recursive: true });
  cpSync(join(root, 'apps/client/public/assets/test-marker-flat.glb'), join(dir, 'apps/client/public/assets/test-marker-flat.glb'));
  mkdirSync(join(dir, 'content/regions'), { recursive: true }); writeFileSync(join(dir, 'content/regions/technical.json'), source);
  const workspace = new WorldWorkspace(dir, () => {});
  return { dir, workspace, cleanup() { assert(resolve(dir).startsWith(resolve(tmpdir()) + '\\') || resolve(dir).startsWith(resolve(tmpdir()) + '/')); assert(/^isekai-m2-/.test(dir.split(/[\\/]/).at(-1)!)); rmSync(dir, { recursive: true }); } };
}
function editFile(workspace: WorldWorkspace, name: string, change: (node: Record<string, unknown>) => void) {
  const meshes = join(workspace.scene, 'meshes');
  const file = readdirSync(meshes).find(f => JSON.parse(readFileSync(join(meshes, f), 'utf8')).meshes[0].name === name)!;
  const path = join(meshes, file), data = JSON.parse(readFileSync(path, 'utf8')); change(data.meshes[0]); writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
}

test('M2 autoria inicia dos fontes TypeScript sem exigir dist compartilhado previamente', () => {
  const script = `import {registerHooks} from 'node:module'; registerHooks({resolve(s,c,next){if(s==='@isekai/shared')throw Error('dist não disponível neste teste');return next(s,c)}}); await import('./scripts/world-workspace.ts'); console.log('ok')`;
  assert.match(execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', script], { cwd: root, encoding: 'utf8' }), /ok/);
});

test('M2 geração do JSON: todos os objetos, IDs estáveis, GLB/conversão e caixas com pivô na base', () => {
  const a = baseline(), b = baseline(); assert.deepEqual(a, b);
  assert.equal(a.objects.length, 4); assert.equal(a.snapshot.entries.length, 9);
  assert.equal(new Set(a.snapshot.entries.map(e => e.node.id)).size, 9);
  assert.equal(new Set(a.snapshot.entries.map(e => e.node.uniqueId)).size, 9);
  assert.deepEqual(n(a.snapshot, 'isekai:block-west').position, [-800, 0, 600]);
  assert.deepEqual(n(a.snapshot, 'isekai:block-east').scaling, [3.5, 3, 2]);
  assert.deepEqual(n(a.snapshot, 'forma:block-east (editar o pai)').position, [0, 50, 0]);
  assert.equal(worldPatch(a, a.snapshot, () => true).targetText, source, 'no-op preserva bytes');
  const changedSource = JSON.parse(source); changedSource.colliders[1].x = 6.25;
  const c = generateWorld(JSON.stringify(changedSource), templates, snapshot.geometryHashes, 'asset');
  assert.deepEqual(n(c.snapshot, 'isekai:block-east').position, [625, 0, 500]);
  assert.deepEqual(c.objects, a.objects, 'alteração no JSON não muda identidade');
  const reordered = structuredClone(a.snapshot); reordered.entries.reverse();
  assert.equal(worldPatch(a, reordered, () => true).targetText, source);
});

test('M2 transformações e limites: conversão automática, altura na base, campos fora do recorte preservados', () => {
  const a = baseline(), saved = structuredClone(a.snapshot);
  n(saved, 'isekai:block-west').scaling = [2.5, 3.5, 2];
  n(saved, 'isekai:marker-b').position = [175, 25, -350];
  n(saved, 'isekai:marker-b').rotationQuaternion = [0, Math.sin(.6), 0, Math.cos(.6)];
  const result = worldPatch(a, saved, () => true), target = JSON.parse(result.targetText), old = JSON.parse(source);
  assert.equal(target.colliders[0].height, 3.5); assert.equal(target.colliders[0].width, 2.5);
  assert.deepEqual(target.presentation.objects[3].transform.position, { x: 1.75, y: .25, z: -3.5 });
  assert(Math.abs(target.presentation.objects[3].transform.rotationY - 1.2) < 1e-12);
  target.colliders[0] = old.colliders[0]; target.presentation.objects[3] = old.presentation.objects[3]; assert.deepEqual(target, old);
  const mutations = [
    (s: EditorSnapshot) => { n(s, 'isekai:block-east').rotationQuaternion = [0, Math.sin(.2), 0, Math.cos(.2)]; },
    (s: EditorSnapshot) => { n(s, 'isekai:block-east').position = [700, 1, 500]; },
    (s: EditorSnapshot) => { n(s, 'isekai:block-east').position = [1200, 0, 500]; },
    (s: EditorSnapshot) => { n(s, 'isekai:marker-b').rotationQuaternion = [.1, 0, 0, Math.sqrt(.99)]; },
    (s: EditorSnapshot) => { n(s, 'isekai:marker-b').scaling = [0, 100, 100]; },
    (s: EditorSnapshot) => { n(s, 'isekai:marker-b').metadata = { parentId: 1 }; },
    (s: EditorSnapshot) => { n(s, 'modelo:marker-b (editar o pai)').position = [1, 0, 0]; },
    (s: EditorSnapshot) => { n(s, 'isekai:block-east').pivotMatrix = [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    (s: EditorSnapshot) => { s.geometryHashes.extra = 'bad'; },
    (s: EditorSnapshot) => { s.entries.pop(); },
    (s: EditorSnapshot) => { s.entries.push(structuredClone(s.entries[0]!)); },
  ];
  for (const mutation of mutations) { const s = structuredClone(a.snapshot); mutation(s); assert.throws(() => worldPatch(a, s, () => true)); }
});

test('M2 composição explícita: adicionar, duplicar, remover pares e testar colisão derivada', () => {
  let text = authorObject(source, { kind: 'box', id: 'new-box', x: -10, z: -8 }, () => true).targetText;
  text = authorObject(text, { kind: 'duplicate', id: 'new-box', newId: 'copy-box', x: 10, z: -8 }, () => true).targetText;
  text = authorObject(text, { kind: 'marker', id: 'new-marker', x: -8, z: -8 }, () => true).targetText;
  text = authorObject(text, { kind: 'duplicate', id: 'new-marker', newId: 'copy-marker', x: 8, z: -8 }, () => true).targetText;
  const content = parseRegionContent(JSON.parse(text), 'teste'); assert.equal(content.presentation.objects.length, 8);
  const rules = regionRules(content);
  let position = { x: -10, z: -9.8 };
  for (let i = 0; i < 100; i++) position = movePosition(position, { x: 0, z: 1 }, .05, rules);
  assert(position.z <= -8.5 - MOVEMENT.radius + 1e-6, 'colisão com nova caixa');
  const removed = authorObject(text, { kind: 'remove', id: 'new-box' }, () => true);
  assert(removed.changes.every(line => line.startsWith('REMOVER')));
  const after = JSON.parse(removed.targetText); assert(!after.colliders.some((c: { id: string }) => c.id === 'new-box'));
  assert(!after.presentation.objects.some((o: { id: string }) => o.id === 'visual-new-box'));
  assert(isDeepStrictEqual(after.spawns, content.spawns)); assert.equal(after.presentation.objects.length, 7);
  assert.throws(() => authorObject(text, { kind: 'box', id: 'new-box', x: -9, z: 8 }, () => true), /duplicado/);
  assert.throws(() => authorObject(text, { kind: 'remove', id: 'visual-new-box' }, () => true), /par visual/);
  assert.throws(() => authorObject(text, { kind: 'remove', id: 'does-not-exist' }, () => true), /inexistente/);
});

test('M2 primeiro Ctrl+S real 5.5.2: caminhos e parent repetido já são gerados corretamente', () => {
  const evidence = JSON.parse(readFileSync(join(root, 'pilots/world-edit/evidence/first-save.json'), 'utf8'));
  const canonical = generateWorld(evidence.baseline.sourceText, templates, snapshot.geometryHashes, evidence.baseline.assetHash);
  const patch = worldPatch(canonical, evidence.saved, () => true);
  assert.equal(patch.changes.length, 1); assert.match(patch.changes[0]!, /block-east/);
  assert.equal(JSON.parse(patch.targetText).colliders[1].x, 6.5);
  assert.deepEqual(evidence.saved.geometryHashes, canonical.snapshot.geometryHashes);
});

test('M2 workspace real: três ciclos, no-op, dry-run e reversão sem apagar edição posterior', async () => {
  const t = tempWorkspace(), w = t.workspace;
  try {
    await w.edit();
    for (let cycle = 0; cycle < 3; cycle++) {
      editFile(w, 'isekai:marker-b', n => { (n.position as number[])[0] = 200 + cycle * 25; });
      const before = readFileSync(w.source, 'utf8'); const preview = await w.preview(); assert.equal(preview.changes.length, 1); assert.equal(readFileSync(w.source, 'utf8'), before);
      await w.apply(); assert.equal(JSON.parse(readFileSync(w.source, 'utf8')).presentation.objects[3].transform.position.x, 2 + cycle * .25);
      const hash = treeHash(w.scene); await w.edit(); assert.equal(treeHash(w.scene), hash, 'reabrir não reseta a cena');
      assert.match((await w.apply()).action, /no-op/);
    }
    const last = JSON.parse(readFileSync(join(w.state, 'last-applied.json'), 'utf8')).id;
    const after = readFileSync(w.source, 'utf8'); await w.undo(last, true); assert.equal(readFileSync(w.source, 'utf8'), after);
    const manual = JSON.parse(after); manual.presentation.background = '#123456'; writeFileSync(w.source, JSON.stringify(manual));
    await assert.rejects(w.undo(last), /Conflito de hash/); assert.equal(JSON.parse(readFileSync(w.source, 'utf8')).presentation.background, '#123456');
    writeFileSync(w.source, after); await w.undo(last); assert.equal(JSON.parse(readFileSync(w.source, 'utf8')).presentation.objects[3].transform.position.x, 2.25);
    await w.edit(); assert.equal((n(readEditorSnapshot(w.scene), 'isekai:marker-b').position as number[])[0], 225);
  } finally { t.cleanup(); }
});

test('M2 conflitos dos dois lados, cópias preservadas, falhas sem escrita parcial e regeneração do JSON', async () => {
  const t = tempWorkspace(), w = t.workspace;
  try {
    await w.edit();
    const first = JSON.parse(readFileSync(w.source, 'utf8')); first.colliders[1].x = 6.25; writeFileSync(w.source, JSON.stringify(first, null, 2) + '\n');
    await w.edit(); assert.deepEqual(n(readEditorSnapshot(w.scene), 'isekai:block-east').position, [625, 0, 500]);
    editFile(w, 'isekai:block-east', n => { n.position = [600, 0, 500]; });
    const changed = JSON.parse(readFileSync(w.source, 'utf8')); changed.presentation.background = '#123456'; const manual = JSON.stringify(changed); writeFileSync(w.source, manual);
    const hash = treeHash(w.scene); await assert.rejects(w.edit(), /CONFLITO/); await assert.rejects(w.apply(), /Conflito de hash/);
    assert.equal(treeHash(w.scene), hash); assert.equal(readFileSync(w.source, 'utf8'), manual);
    await w.edit(true); assert.equal(readFileSync(w.source, 'utf8'), manual); assert(existsSync(join(w.state, 'archives')));
    editFile(w, 'isekai:block-east', n => { n.position = [1200, 0, 500]; });
    await assert.rejects(w.apply(), /fora dos limites/); assert.equal(readFileSync(w.source, 'utf8'), manual);
    await w.edit(true); editFile(w, 'isekai:block-east', n => { n.position = [600, 0, 500]; });
    const applying = w.apply(); writeFileSync(w.source, manual + '\n');
    await assert.rejects(applying, /Conflito de hash/); assert.equal(readFileSync(w.source, 'utf8'), manual + '\n');
    writeFileSync(w.source, manual); const applyingScene = w.apply(); editFile(w, 'isekai:block-east', n => { n.position = [575, 0, 500]; });
    await assert.rejects(applyingScene, /Cena mudou/); assert.equal(readFileSync(w.source, 'utf8'), manual);
    const noEditor = new WorldWorkspace(t.dir, () => { throw new Error('Editor aberto'); }); await assert.rejects(noEditor.edit(true), /Editor aberto/);
    assert.equal(sha256(readFileSync(w.source)), sha256(manual));
  } finally { t.cleanup(); }
});

test('M2 arquivo ausente e GLB substituído não apagam nem aplicam parcialmente a fonte', async () => {
  const t = tempWorkspace(), w = t.workspace;
  try {
    await w.edit(); const original = readFileSync(w.source, 'utf8');
    const meshes = join(w.scene, 'meshes'), filename = join(meshes, readdirSync(meshes)[0]!);
    const bytes = readFileSync(filename); unlinkSync(filename);
    await assert.rejects(w.apply(), /adição\/remoção|ausente/); assert.equal(readFileSync(w.source, 'utf8'), original);
    writeFileSync(filename, bytes);
    const asset = join(t.dir, 'apps/client/public/assets/test-marker-flat.glb'), glb = readFileSync(asset);
    writeFileSync(asset, Buffer.from('invalid'));
    await assert.rejects(w.apply(), /GLB ciano/); assert.equal(readFileSync(w.source, 'utf8'), original);
    writeFileSync(asset, glb);
    assert.match((await w.apply()).action, /no-op/);
    const pendingNoOp = w.apply(); writeFileSync(w.source, original + '\n');
    await assert.rejects(pendingNoOp, /Conflito de hash/);
    assert.equal(readFileSync(w.source, 'utf8'), original + '\n');
  } finally { t.cleanup(); }
});

test('M2 salvar só a vista do Editor: no-op aceita a vista e libera composição sem mexer na fonte', async () => {
  const t = tempWorkspace(), w = t.workspace;
  try {
    await w.edit(); const before = readFileSync(w.source, 'utf8');
    const path = join(w.scene, 'config.json'), config = JSON.parse(readFileSync(path, 'utf8'));
    config.editorCamera.position = [1700, 1900, -2200]; writeFileSync(path, JSON.stringify(config));
    assert(w.status().sceneChanged); await w.apply(); assert(!w.status().sceneChanged);
    assert.equal(readFileSync(w.source, 'utf8'), before);
    await w.author({ kind: 'box', id: 'authored-after-view', x: -10, z: -8 });
    assert.equal(w.status().boxes, 3);
  } finally { t.cleanup(); }
});

