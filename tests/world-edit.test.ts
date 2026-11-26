import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { execFileSync } from 'node:child_process';
import { parseRegionContent, regionRules, movePosition, MOVEMENT, Visitor } from '@isekai/shared';
import { AdventureSession } from '../apps/server/src/AdventureSession.ts';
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

const adventureSource = readFileSync(join(root, 'content/regions/adventure.json'), 'utf8');
function tempDualWorkspace() {
  const base = tempWorkspace();
  cpSync(join(root, 'apps/client/public/assets/night'), join(base.dir, 'apps/client/public/assets/night'), { recursive: true });
  writeFileSync(join(base.dir, 'content/regions/adventure.json'), adventureSource);
  const technical = base.workspace;
  const adventure = new WorldWorkspace(base.dir, () => {}, 'adventure');
  return { ...base, technical, adventure };
}

test('M3 aventura round-trip e isolamento de regiões: gera adventure.scene com 9 GLBs reais, guias e preserva technical.scene intacta', async () => {
  const t = tempDualWorkspace();
  try {
    const techRes = await t.technical.edit();
    const advRes = await t.adventure.edit();
    assert.equal(techRes.scene, 'technical.scene');
    assert.equal(advRes.scene, 'adventure.scene');
    assert.equal(advRes.objects, 51);
    assert(existsSync(t.technical.scene));
    assert(existsSync(t.adventure.scene));
    const advSnap = readEditorSnapshot(t.adventure.scene);
    assert.equal(advSnap.entries.length, 185);
    assert(advSnap.entries.some(e => e.node.name === 'isekai:hub'));
    assert(advSnap.entries.some(e => e.node.name === 'isekai:discovery'));
    assert(advSnap.entries.some(e => e.node.name === 'isekai:sentinel'));
    assert(advSnap.entries.some(e => e.node.name === 'isekai:trail-arch'));
    assert(advSnap.entries.some(e => e.node.name === 'guia:colisor:arch-left (segue trail-arch - nao exportar)'));
    assert(advSnap.entries.some(e => e.node.name === 'guia:colisor:arch-right (segue trail-arch - nao exportar)'));
    assert(advSnap.entries.some(e => e.node.name === 'guia:retorno-seguro:hub (z-3m - nao exportar)'));
    const prev = await t.adventure.preview();
    assert.equal(prev.noOp, true);
    assert.equal(readFileSync(t.adventure.source, 'utf8'), adventureSource);
    assert.equal(readFileSync(t.technical.source, 'utf8'), source);
  } finally { t.cleanup(); }
});

test('M3 obstáculos com colisores vinculados e decorações: casa (1 colisor) e arcada (2 colunas mantendo vão central livre)', async () => {
  const t = tempDualWorkspace(), w = t.adventure;
  try {
    await w.edit();
    editFile(w, 'isekai:flag-0', node => {
      node.position = [-1400, 0, -1750];
      node.rotationQuaternion = [0, Math.sin(0.25), 0, Math.cos(0.25)];
      node.scaling = [75, 75, 75];
    });
    editFile(w, 'isekai:house-0', node => { node.position = [-2600, 0, -2100]; });
    editFile(w, 'isekai:trail-arch', node => { node.position = [-200, 0, 600]; });
    const prev = await w.preview();
    assert.equal(prev.noOp, false);
    await w.apply();
    const updated = parseRegionContent(JSON.parse(readFileSync(w.source, 'utf8')), 'adventure', w.assetExists);
    const flag0 = updated.presentation.objects.find(o => o.id === 'flag-0');
    assert(flag0?.kind === 'asset');
    assert.deepEqual(flag0.transform.position, { x: -14, y: 0, z: -17.5 });
    assert.deepEqual(flag0.transform.scale, { x: 0.75, y: 0.75, z: 0.75 });
    const house0 = updated.presentation.objects.find(o => o.id === 'house-0');
    const houseCol0 = updated.colliders.find(c => c.id === 'house-body-0')!;
    assert(house0?.kind === 'asset');
    assert.deepEqual(house0.transform.position, { x: -26, y: 0, z: -21 });
    assert.equal(houseCol0.x, -26);
    assert.equal(houseCol0.z, -21);
    const archLeft = updated.colliders.find(c => c.id === 'arch-left')!;
    const archRight = updated.colliders.find(c => c.id === 'arch-right')!;
    assert.equal(archLeft.x, -6.5);
    assert.equal(archLeft.z, 6);
    assert.equal(archRight.x, 2.5);
    assert.equal(archRight.z, 6);
    const rules = regionRules(updated);
    // Vão central em x = -2 permanece livre para passagem
    let walkCenter = { x: -2, z: 4 };
    for (let i = 0; i < 40; i++) walkCenter = movePosition(walkCenter, { x: 0, z: 1 }, 0.05, rules);
    assert(walkCenter.z > 7.5, 'passagem central da arcada permanece livre');
    // Coluna esquerda em x = -6.5 bloqueia avanço
    let walkCol = { x: -6.5, z: 4 };
    for (let i = 0; i < 40; i++) walkCol = movePosition(walkCol, { x: 0, z: 1 }, 0.05, rules);
    assert(walkCol.z <= 6 - archLeft.depth / 2 - MOVEMENT.radius + 1e-6, 'coluna esquerda bloqueia avanço na nova posição');
  } finally { t.cleanup(); }
});

test('M3 entidades interativas da aventura: mover discovery, sentinel e hub atualiza regras do servidor e ponto de retorno seguro', async () => {
  const t = tempDualWorkspace(), w = t.adventure;
  try {
    await w.edit();
    editFile(w, 'isekai:discovery', node => { node.position = [2200, 0, 3000]; });
    editFile(w, 'isekai:sentinel', node => { node.position = [-800, 0, 2900]; });
    editFile(w, 'isekai:hub', node => { node.position = [-1500, 0, -2200]; });
    const prev = await w.preview();
    assert(prev.changes.some(c => c.includes('interação discovery')));
    assert(prev.changes.some(c => c.includes('interação sentinel')));
    assert(prev.changes.some(c => c.includes('interação hub') && c.includes('retornoSeguro')));
    await w.apply();
    const updated = parseRegionContent(JSON.parse(readFileSync(w.source, 'utf8')), 'adventure', w.assetExists);
    const rules = regionRules(updated), adv = rules.adventure!;
    assert.deepEqual(adv.discovery, { id: 'discovery', x: 22, z: 30 });
    assert.deepEqual(adv.sentinel, { id: 'sentinel', x: -8, z: 29 });
    assert.deepEqual(adv.hub, { id: 'hub', x: -15, z: -22 });

    const v = new Visitor({ nickname: 'M3', slot: 0, x: 19, z: 28, hp: adv.tuning.maxHP, enemyHP: adv.tuning.enemyHP, connected: true });
    const session = new AdventureSession(v, rules);
    // Posição antiga (19, 28) está a 3.6m da nova (22, 30) -> servidor rejeita
    assert.match(session.action({ seq: 0, kind: 'interact', objectId: 'discovery', x: 0, z: 1 }, 1000), /Aproxime/);
    assert.equal(v.quest, 0);
    // Nova posição (22, 30) desbloqueia o poder
    v.x = 22; v.z = 30;
    session.action({ seq: 1, kind: 'interact', objectId: 'discovery', x: 0, z: 1 }, 2000);
    assert.equal(v.quest, 1);
    // Retorno seguro ao ser derrotado pela sentinela leva a (hub.x, hub.z - 3) = (-15, -25)
    let time = 5000;
    for (let i = 0; i < 3; i++) {
      v.x = adv.sentinel.x; v.z = adv.sentinel.z - 4;
      session.tick(time);
      const impact = v.telegraphAt;
      session.tick(impact);
      time = impact + adv.tuning.attackIntervalMs + 1;
    }
    assert.equal(v.returns, 1);
    assert.equal(v.x, -15);
    assert.equal(v.z, -25);
  } finally { t.cleanup(); }
});

test('M3 rejeição de edições inválidas na aventura e reversão isolada por região', async () => {
  const t = tempDualWorkspace(), wAdv = t.adventure, wTech = t.technical;
  try {
    await wTech.edit();
    await wAdv.edit();
    const baseSnap = readEditorSnapshot(wAdv.scene);
    const active = JSON.parse(readFileSync(join(wAdv.state, 'active.json'), 'utf8')).baseline;
    const invalidCases: [RegExp, (s: EditorSnapshot) => void][] = [
      [/house-0.*rotação/, s => { n(s, 'isekai:house-0').rotationQuaternion = [0, Math.sin(0.3), 0, Math.cos(0.3)]; }],
      [/trail-arch.*escala/, s => { n(s, 'isekai:trail-arch').scaling = [100, 90, 90]; }],
      [/house-0.*Position Y/, s => { n(s, 'isekai:house-0').position = [-2900, 50, -2400]; }],
      [/discovery.*Position Y/, s => { n(s, 'isekai:discovery').position = [1900, 40, 2800]; }],
      [/discoveryId.*fora da região/, s => { n(s, 'isekai:discovery').position = [4200, 0, 2800]; }],
      [/discoveryId.*dentro de colisor/, s => { n(s, 'isekai:discovery').position = [-2900, 0, -2400]; }],
      [/retorno seguro do farol.*dentro de colisor/, s => { n(s, 'isekai:hub').position = [0, 0, -3200]; }],
      [/guia:colisor:arch-left.*fora do recorte/, s => { n(s, 'guia:colisor:arch-left (segue trail-arch - nao exportar)').position = [0, 0, 0]; }],
    ];
    for (const [pattern, mutate] of invalidCases) {
      const candidate = structuredClone(baseSnap);
      mutate(candidate);
      assert.throws(() => worldPatch(active, candidate, wAdv.assetExists), pattern);
    }
    // Aplica uma mudança válida em adventure e verifica reversão isolada de technical
    editFile(wTech, 'isekai:marker-b', node => { node.position = [210, 0, -350]; });
    const techApplied = await wTech.apply();
    editFile(wAdv, 'isekai:tree-0', node => { node.position = [-3000, 0, -200]; });
    const advApplied = await wAdv.apply();
    assert(techApplied.transaction && advApplied.transaction);
    await assert.rejects(wTech.undo(advApplied.transaction), /não pertence à região technical/);
    await wAdv.undo();
    assert.equal(readFileSync(wAdv.source, 'utf8'), adventureSource);
    assert.equal(JSON.parse(readFileSync(wTech.source, 'utf8')).presentation.objects[3].transform.position.x, 2.1);
  } finally { t.cleanup(); }
});

test('M4A composição completa na aventura e giro de 90° em colisores AABB', async () => {
  const t = tempDualWorkspace(), w = t.adventure, wTech = t.technical;
  try {
    await w.edit();
    await w.author({ kind: 'tree', id: 'tree-m4a', x: 10, z: -20 });
    await w.author({ kind: 'house', id: 'house-m4a', x: 20, z: -20 });
    await w.author({ kind: 'arch', id: 'arch-m4a', x: 10, z: 12 });
    await w.author({ kind: 'duplicate', id: 'house-0', newId: 'house-dup', x: 20, z: 0 });

    const composed = parseRegionContent(JSON.parse(readFileSync(w.source, 'utf8')), 'adventure', w.assetExists);
    assert(composed.presentation.objects.some(o => o.id === 'tree-m4a'));
    assert(composed.colliders.some(c => c.id === 'house-m4a-body' && c.x === 20 && c.z === -20));
    assert(composed.colliders.some(c => c.id === 'arch-m4a-left' && c.x === 5.5 && c.z === 12));
    assert(composed.colliders.some(c => c.id === 'arch-m4a-right' && c.x === 14.5 && c.z === 12));
    assert(composed.colliders.some(c => c.id === 'house-dup-body' && c.x === 20 && c.z === 0));
    assert.equal((await w.preview()).noOp, true);

    await assert.rejects(w.author({ kind: 'remove', id: 'discovery' }), /ponto essencial da aventura/);
    await assert.rejects(w.author({ kind: 'remove', id: 'house-body-0' }), /pertence a house-0/);

    await w.author({ kind: 'remove', id: 'house-dup' });
    await w.author({ kind: 'remove', id: 'arch-m4a' });
    await w.author({ kind: 'remove', id: 'house-m4a' });
    await w.author({ kind: 'remove', id: 'tree-m4a' });
    assert.equal(readFileSync(w.source, 'utf8'), adventureSource);

    // Giro de 90° em casa e arcada da aventura (+pi/2)
    editFile(w, 'isekai:house-0', node => { node.rotationQuaternion = [0, Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4)]; });
    editFile(w, 'isekai:trail-arch', node => { node.rotationQuaternion = [0, Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4)]; });
    const prev = await w.preview();
    assert.equal(prev.noOp, false);
    await w.apply();

    const rotated = parseRegionContent(JSON.parse(readFileSync(w.source, 'utf8')), 'adventure', w.assetExists);
    const houseBody0 = rotated.colliders.find(c => c.id === 'house-body-0')!;
    assert.equal(houseBody0.width, 4.6);
    assert.equal(houseBody0.depth, 5.7);

    const archLeft = rotated.colliders.find(c => c.id === 'arch-left')!;
    const archRight = rotated.colliders.find(c => c.id === 'arch-right')!;
    assert.equal(archLeft.x, -5); assert.equal(archLeft.z, 6.5);
    assert.equal(archLeft.width, 2); assert.equal(archLeft.depth, 1.8);
    assert.equal(archRight.x, -5); assert.equal(archRight.z, -2.5);
    assert.equal(archRight.width, 2); assert.equal(archRight.depth, 1.8);

    const rules = regionRules(rotated);
    let walkThrough = { x: -8, z: 2 };
    for (let i = 0; i < 40; i++) walkThrough = movePosition(walkThrough, { x: 1, z: 0 }, 0.05, rules);
    assert(walkThrough.x > -2.5, 'passagem da arcada rotacionada 90° continua livre ao longo de X');
    let walkCol = { x: -8, z: 6.5 };
    for (let i = 0; i < 40; i++) walkCol = movePosition(walkCol, { x: 1, z: 0 }, 0.05, rules);
    assert(walkCol.x <= -5 - archLeft.width / 2 - MOVEMENT.radius + 1e-6, 'coluna girada bloqueia avanço em Z = 6.5');

    // Regenerar cena após giro 90° mantém noOp e ajusta guias locais
    await w.edit(true);
    assert.equal((await w.preview()).noOp, true);
    const rotSnap = readEditorSnapshot(w.scene);
    const guideLeft = n(rotSnap, 'guia:colisor:arch-left (segue trail-arch - nao exportar)');
    assert(Math.abs((guideLeft.position as number[])[0]! - (-4.5 / 0.9)) < 1e-6);
    assert(Math.abs((guideLeft.position as number[])[2]!) < 1e-6);
    assert(Math.abs((guideLeft.scaling as number[])[0]! - 1.8 / 0.9) < 1e-6);
    assert(Math.abs((guideLeft.scaling as number[])[2]! - 2 / 0.9) < 1e-6);

    // Novo giro de +90° (total 180°) e rejeição fora de múltiplos de 90°
    editFile(w, 'isekai:house-0', node => { node.rotationQuaternion = [0, 1, 0, 0]; });
    await w.apply();
    const rot180 = parseRegionContent(JSON.parse(readFileSync(w.source, 'utf8')), 'adventure', w.assetExists);
    assert.equal(rot180.colliders.find(c => c.id === 'house-body-0')!.width, 5.7);
    await w.undo();

    editFile(w, 'isekai:house-0', node => { node.rotationQuaternion = [0, Math.sin(0.3), 0, Math.cos(0.3)]; });
    await assert.rejects(w.preview(), /múltiplos de 90°/);

    // Giro de 90° em caixa AABB isolada na área técnica
    await wTech.edit();
    editFile(wTech, 'isekai:block-east', node => { node.rotationQuaternion = [0, Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4)]; });
    await wTech.apply();
    const techRot = parseRegionContent(JSON.parse(readFileSync(wTech.source, 'utf8')), 'technical');
    assert.equal(techRot.colliders.find(c => c.id === 'block-east')!.width, 2);
    assert.equal(techRot.colliders.find(c => c.id === 'block-east')!.depth, 3.5);
  } finally { t.cleanup(); }
});

test('Continente dos Ecos: gera continent.scene com continent-base.glb e round-trip neutro (noOp)', async () => {
  const t = tempDualWorkspace();
  try {
    cpSync(join(root, 'apps/client/public/assets/continent'), join(t.dir, 'apps/client/public/assets/continent'), { recursive: true });
    writeFileSync(join(t.dir, 'content/regions/continent.json'), readFileSync(join(root, 'content/regions/continent.json'), 'utf8'));
    const wCont = new WorldWorkspace(t.dir, () => {}, 'continent');
    const res = await wCont.edit();
    assert.equal(res.scene, 'continent.scene');
    assert(existsSync(wCont.scene));
    const snap = readEditorSnapshot(wCont.scene);
    const contNode = snap.entries.find(e => e.node.name === 'isekai:continent-base')?.node;
    const floorNode = snap.entries.find(e => e.node.name === 'referencia:piso (nao exportar)')?.node;
    assert(contNode);
    assert(floorNode);
    assert.deepEqual(contNode.scaling, [10000, 3500, 10000]);
    assert.equal((floorNode.position as number[])[1], -6300);
    assert.equal((await wCont.preview()).noOp, true);
  } finally { t.cleanup(); }
});


