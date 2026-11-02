import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js';
import type { AssetContainer } from '@babylonjs/core/assetContainer.js';
import { parseRegionContent, regionRules, colliderVisual } from '@isekai/shared';
import { RegionAssets } from '../apps/client/src/assets.ts';

const source = () => JSON.parse(readFileSync(new URL('../content/regions/technical.json', import.meta.url), 'utf8'));
const path = 'content/regions/technical.json';
const transform = { position: { x: 1, y: 2, z: 3 }, rotationY: Math.PI / 2, scale: { x: 2, y: 3, z: 4 } };
const bytes = () => new Uint8Array(readFileSync(new URL('../apps/client/public/assets/test-marker.glb', import.meta.url)));
function counts(scene: Scene, engine: NullEngine) {
  return { meshes: scene.meshes.length, materials: scene.materials.length, textures: scene.textures.length, geometries: scene.geometries.length, transforms: scene.transformNodes.length, sceneDispose: scene.onDisposeObservable.observers.length, contextRestore: engine.onContextRestoredObservable.observers.length };
}

test('conteúdo: valida versão, finitos, IDs, arquivos, referências e transformações recusadas', () => {
  assert.equal(parseRegionContent(source(), path, () => true).formatVersion, 1);
  const cases: [string, (d: ReturnType<typeof source>) => void][] = [
    ['formatVersion', d => { d.formatVersion = 999; }],
    ['bounds.width', d => { d.bounds.width = -1; }],
    ['colliders[0].x', d => { d.colliders[0].x = NaN; }],
    ['colliders[0].rotationY', d => { d.colliders[0].rotationY = .5; }],
    ['ID duplicado', d => { d.assets[0].id = d.colliders[0].id; }],
    ['.assetId', d => { d.presentation.objects[2].assetId = 'missing'; }],
    ['.scale.x', d => { d.presentation.objects[2].transform.scale.x = 0; }],
    ['.rotationX', d => { d.presentation.objects[2].transform.rotationX = .5; }],
    ['.path', d => { d.assets[0].path = '../private.glb'; }],
    ['spawns', d => { d.spawns[0].x = 999; }],
  ];
  for (const [field, change] of cases) {
    const data = source(); change(data);
    assert.throws(() => parseRegionContent(data, path, () => true), error => error instanceof Error && error.message.includes(path) && error.message.includes(field));
  }
  assert.throws(() => parseRegionContent(source(), path, () => false), /test-marker.*path.*inexistente/);
});

test('conteúdo: alterar colisor altera regra e representação sem outra transformação concorrente', () => {
  const data = source(); data.colliders[1].x = 7.5; data.colliders[1].width = 3;
  const content = parseRegionContent(data, path), rules = regionRules(content), visual = colliderVisual(content, data.colliders[1].id);
  assert.equal(visual.position.x, rules.obstacles[1]!.x);
  assert.equal(visual.size.width, rules.obstacles[1]!.width);
  assert.equal(visual.position.y, rules.obstacles[1]!.height / 2);
  data.presentation.objects[1].transform = transform;
  assert.throws(() => parseRegionContent(data, path), /visual-east.*transform.*não suportado/);
});

test('GLB real: duas instâncias compartilham material, transformam pivô e liberam dez ciclos', async () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  const pool = new RegionAssets(scene, () => LoadAssetContainerAsync(bytes(), scene, { pluginExtension: '.glb' }));
  const warm = await pool.acquire('test.glb', 'warm', transform); warm.dispose(); await delay(20);
  // BRDF é cache compartilhado da cena PBR, não um recurso exclusivo do container.
  const baseline = counts(scene, engine);
  assert.equal(scene.textures.length, 1); assert.match(scene.textures[0]!.name, /EnvironmentBRDFTexture/);
  try {
    for (let cycle = 0; cycle < 10; cycle++) {
      const [a, b] = await Promise.all([pool.acquire('test.glb', 'a', transform), pool.acquire('test.glb', 'b', transform)]);
      assert.equal(pool.info().instances, 2); assert.equal(pool.info().containers, 1);
      assert.equal(pool.info().loadRequests, cycle + 2, 'uma carga simultânea por caminho, além do warmup');
      const point = Vector3.TransformCoordinates(new Vector3(1, 0, 0), a.root.computeWorldMatrix(true));
      assert(Vector3.Distance(point, new Vector3(1, 2, 1)) < 1e-6, 'metros, escala e yaw em torno do pivô da base');
      const ma = a.root.getChildMeshes().find(mesh => mesh.getTotalVertices() > 0)!;
      const mb = b.root.getChildMeshes().find(mesh => mesh.getTotalVertices() > 0)!;
      assert(ma && mb); assert.equal(ma.material, mb.material);
      a.dispose(); assert.equal(b.root.isDisposed(), false); assert(mb.getTotalVertices() > 0);
      assert.equal(pool.info().instances, 1); assert.equal(pool.info().containers, 1);
      b.dispose(); await delay(20);
      assert.equal(pool.info().containers, 0); assert.equal(pool.info().references, 0);
      assert.deepEqual(counts(scene, engine), baseline, `ciclo ${cycle + 1} libera recursos e observables`);
    }
  } finally { pool.dispose(); scene.dispose(); engine.dispose(); }
  assert.equal(scene.textures.length, 0, 'descarte da cena libera também cache BRDF');
});

test('assets: falha recupera na próxima tentativa e descarte durante carga não deixa referências', async () => {
  const engine = new NullEngine(), scene = new Scene(engine); let attempt = 0;
  const load = () => LoadAssetContainerAsync(bytes(), scene, { pluginExtension: '.glb' });
  const pool = new RegionAssets(scene, async () => { if (++attempt === 1) throw new Error('arquivo indisponível'); return load(); });
  const warm = await load(); warm.dispose(); await delay(20);
  const baseline = counts(scene, engine);
  try {
    await assert.rejects(pool.acquire('test.glb', 'retry', transform), /indisponível/);
    assert.equal(pool.info().references, 0);
    const lease = await pool.acquire('test.glb', 'retry', transform); lease.dispose(); await delay(20);
    assert.deepEqual(counts(scene, engine), baseline);
    let finish!: (container: AssetContainer) => void;
    const pendingPool = new RegionAssets(scene, () => new Promise(resolve => { finish = resolve; }));
    const pending = pendingPool.acquire('test.glb', 'pending', transform);
    await Promise.resolve(); pendingPool.dispose(); finish(await load());
    await assert.rejects(pending, /cancelado/); await delay(20);
    assert.equal(pendingPool.info().references, 0); assert.deepEqual(counts(scene, engine), baseline);
  } finally { pool.dispose(); scene.dispose(); engine.dispose(); }
});
