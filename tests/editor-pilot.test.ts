import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, writeFileSync, readdirSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decideWrite, guardedWrite, preparePilotPatch, readEditorSnapshot, sha256, type EditorSnapshot } from '../scripts/editor-pilot.ts';

const pilot = new URL('../pilots/editor-m13/', import.meta.url);
const source = readFileSync(new URL('source-before.json', pilot), 'utf8');
const before = readEditorSnapshot(fileURLToPath(new URL('editor-before.scene', pilot)));
const after = readEditorSnapshot(fileURLToPath(new URL('editor-after.scene', pilot)));
const prepare = (edited = after) => preparePilotPatch(source, before, edited, () => true);
function node(snapshot: EditorSnapshot, name: string) { return snapshot.entries.find(e => e.node.name === name)!.node; }

test('Editor real 5.5.2: IDs explícitos, cm/metragem, quaternion/yaw e preservação do documento', () => {
  const reordered = structuredClone(after); reordered.entries.reverse();
  const { patch, targetText } = prepare(reordered);
  assert.deepEqual(patch.changes.collider.after, { id: 'block-east', x: 7, z: 5, width: 3.5, depth: 2, height: 3 });
  assert.deepEqual(patch.changes.decoration.after.position, { x: -3, y: 0, z: -3 });
  assert(Math.abs(patch.changes.decoration.after.rotationY - Math.PI / 6) < 1e-12);
  assert.deepEqual(patch.changes.decoration.after.scale, { x: 1, y: 1, z: 1 });
  const original = JSON.parse(source), target = JSON.parse(targetText);
  target.colliders = target.colliders.map((c: { id: string }) => c.id === 'block-east' ? original.colliders.find((o: { id: string }) => o.id === c.id) : c);
  target.presentation.objects = target.presentation.objects.map((o: { id: string }) => o.id === 'marker-a' ? original.presentation.objects.find((old: { id: string }) => old.id === o.id) : o);
  assert.deepEqual(target, original, 'todos os campos fora do patch preservados');
  assert.equal(prepare().targetText, targetText, 'ordem da lista não define identidade');
});

test('Editor: rejeita IDs ausentes/duplicados, parent, transformações e conversão/filho alterados', () => {
  const mutations: ((s: EditorSnapshot) => void)[] = [
    s => { node(s, 'isekai:block-east').name = 'box'; },
    s => { s.entries.push(structuredClone(s.entries.find(e => e.node.name === 'isekai:marker-a')!)); },
    s => { node(s, 'isekai:block-east').parentId = 'another'; },
    s => { node(s, 'isekai:marker-a').metadata = { parentId: 7 }; },
    s => { node(s, 'isekai:block-east').rotation = [0, .1, 0]; },
    s => { node(s, 'isekai:marker-a').rotationQuaternion = [.1, 0, 0, Math.sqrt(.99)]; },
    s => { node(s, 'isekai:marker-a').scaling = [-100, 100, 100]; },
    s => { node(s, 'isekai:block-east').position = [700, 151, 500]; },
    s => { node(s, 'isekai:block-east').scaling = [3.5, 4, 2]; },
    s => { node(s, 'isekai:marker-a').localMatrix = [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    s => { s.entries.find(e => e.node.name === 'isekai:marker-a')!.support.basePoseMatrix = []; },
    s => { node(s, 'test-cube-base-pivot').position = [1, 0, 0]; },
    s => { s.geometryHashes[Object.keys(s.geometryHashes)[0]!] = 'changed'; },
    s => { node(s, 'isekai:block-east').metadata = { type: 'Box', scripts: [{ key: 'arbitrary.ts' }] }; },
  ];
  for (const mutate of mutations) { const candidate = structuredClone(after); mutate(candidate); assert.throws(() => prepare(candidate)); }
});

test('Editor: valida fonte completa, arquivo de asset, limites e correspondência da baseline', () => {
  const outside = structuredClone(after); node(outside, 'isekai:block-east').position = [1200, 150, 500];
  assert.throws(() => prepare(outside), /fora dos limites/);
  assert.throws(() => preparePilotPatch(source, before, after, () => false), /arquivo inexistente/);
  const modified = JSON.parse(source); modified.presentation.background = '#123456'; modified.colliders[1].x = 6;
  assert.throws(() => preparePilotPatch(JSON.stringify(modified), before, after, () => true), /baseline não reproduz/);
});

test('Editor: exportação idempotente, conflito após edição manual e reversão protegida em arquivo real', () => {
  const { targetText } = prepare();
  assert.equal(decideWrite(source, source, targetText), targetText);
  assert.equal(decideWrite(targetText, source, targetText), null);
  assert.equal(preparePilotPatch(source, before, before, () => true).targetText, source, 'export sem mudança preserva bytes');
  assert.equal(decideWrite(targetText, source, targetText, true), source);
  assert.equal(decideWrite(source, source, targetText, true), null);
  const directory = mkdtempSync(join(tmpdir(), 'isekai-m13-'));
  const filename = join(directory, 'technical.json');
  try {
    writeFileSync(filename, source);
    const occupied = `${filename}.m13-${process.pid}.tmp`;
    writeFileSync(occupied, 'arquivo preexistente');
    assert.throws(() => guardedWrite(filename, source, targetText), /EEXIST/);
    assert.equal(readFileSync(occupied, 'utf8'), 'arquivo preexistente');
    unlinkSync(occupied);
    guardedWrite(filename, source, targetText);
    assert.equal(sha256(readFileSync(filename)), sha256(targetText));
    const manual = JSON.parse(targetText); manual.presentation.background = '#123456';
    const manualText = JSON.stringify(manual, null, 2) + '\n'; writeFileSync(filename, manualText);
    assert.throws(() => decideWrite(readFileSync(filename, 'utf8'), source, targetText), /Conflito de hash/);
    assert.throws(() => decideWrite(manualText, source, targetText, true), /Conflito de hash/);
    assert.throws(() => guardedWrite(filename, targetText, source), /Conflito de hash/);
    assert.equal(readFileSync(filename, 'utf8'), manualText, 'edição manual preservada');
    assert.deepEqual(readdirSync(directory), ['technical.json'], 'nenhum temporário deixado');
  } finally { unlinkSync(filename); rmdirSync(directory); }
});
