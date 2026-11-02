import { MAX_VISITORS, MOVEMENT, type RegionDefinition } from './index.js';
import type { AdventureSource, AdventureTuning } from './adventure.js';

export interface Vector { x: number; y: number; z: number }
export interface ObjectTransform { position: Vector; rotationY: number; scale: Vector }
export interface LocalAsset { id: string; path: string }
export type VisualObject = { id: string; kind: 'collider'; colliderId: string } |
  { id: string; kind: 'asset'; assetId: string; transform: ObjectTransform; colliders?: string[] };
export interface RegionContent {
  formatVersion: 1 | 2; id: string;
  bounds: { width: number; depth: number };
  spawns: { id: string; x: number; z: number }[];
  colliders: { id: string; x: number; z: number; width: number; depth: number; height: number }[];
  assets: LocalAsset[];
  presentation: { background: string; ground: string; colliderColor: string; light: { direction: Vector; intensity: number }; objects: VisualObject[] };
  prototype?: AdventureSource;
}
export interface CompiledContent { formatVersion: 1; rulesHash: string; content: RegionContent }

/** Formato deliberadamente estreito: piso horizontal, AABBs e decoração por asset. */
export function parseRegionContent(value: unknown, source: string, assetExists?: (path: string) => boolean): RegionContent {
  function fail(field: string, message: string): never { throw new Error(`${source} :: ${field}: ${message}`); }
  function object(v: unknown, field: string, keys: string[]): Record<string, unknown> {
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail(field, 'objeto esperado');
    for (const key of Object.keys(v)) if (!keys.includes(key)) fail(`${field}.${key}`, 'campo/transformação não suportado');
    return v as Record<string, unknown>;
  }
  function list(v: unknown, field: string): unknown[] { if (!Array.isArray(v)) fail(field, 'lista esperada'); return v; }
  function number(v: unknown, field: string, positive = false): number {
    if (typeof v !== 'number' || !Number.isFinite(v) || (positive && v <= 0)) fail(field, positive ? 'número finito positivo esperado' : 'número finito esperado');
    return v;
  }
  const ids = new Set<string>();
  function id(v: unknown, field: string): string {
    if (typeof v !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(v)) fail(field, 'ID estável em minúsculas esperado');
    if (ids.has(v)) fail(field, `ID duplicado: ${v}`); ids.add(v); return v;
  }
  function reference(v: unknown, field: string, available: Set<string>): string {
    if (typeof v !== 'string' || !available.has(v)) fail(field, `referência inexistente: ${String(v)}`); return v;
  }
  function vector(v: unknown, field: string, positive = false): Vector {
    const p = object(v, field, ['x', 'y', 'z']);
    return { x: number(p.x, `${field}.x`, positive), y: number(p.y, `${field}.y`, positive), z: number(p.z, `${field}.z`, positive) };
  }
  function color(v: unknown, field: string): string {
    if (typeof v !== 'string' || !/^#[a-f0-9]{6}$/i.test(v)) fail(field, 'cor #RRGGBB esperada'); return v;
  }
  const root = object(value, '$', ['formatVersion', 'id', 'bounds', 'spawns', 'colliders', 'assets', 'presentation', 'prototype']);
  if (root.formatVersion !== 1 && root.formatVersion !== 2) fail('formatVersion', 'versões reconhecidas: 1, 2');
  if (root.formatVersion === 1 && root.prototype !== undefined) fail('prototype', 'exige migração explícita para formato 2');
  const regionId = id(root.id, 'id');
  const b = object(root.bounds, 'bounds', ['width', 'depth']);
  const bounds = { width: number(b.width, 'bounds.width', true), depth: number(b.depth, 'bounds.depth', true) };
  if (bounds.width <= MOVEMENT.radius * 2 || bounds.depth <= MOVEMENT.radius * 2) fail('bounds', 'área deve comportar o corpo do visitante');
  const spawns = list(root.spawns, 'spawns').map((v, i) => {
    const field = `spawns[${i}]`, p = object(v, field, ['id', 'x', 'z']);
    const result = { id: id(p.id, `${field}.id`), x: number(p.x, `${field}.x`), z: number(p.z, `${field}.z`) };
    if (Math.abs(result.x) > bounds.width / 2 - MOVEMENT.radius || Math.abs(result.z) > bounds.depth / 2 - MOVEMENT.radius) fail(`${field}(${result.id})`, 'entrada fora dos limites úteis');
    return result;
  });
  if (spawns.length !== MAX_VISITORS) fail('spawns', `esta região técnica exige ${MAX_VISITORS} entradas, preservando o limite testado`);
  const colliders = list(root.colliders, 'colliders').map((v, i) => {
    const field = `colliders[${i}]`, p = object(v, field, ['id', 'x', 'z', 'width', 'depth', 'height']);
    const result = { id: id(p.id, `${field}.id`), x: number(p.x, `${field}.x`), z: number(p.z, `${field}.z`), width: number(p.width, `${field}.width`, true), depth: number(p.depth, `${field}.depth`, true), height: number(p.height, `${field}.height`, true) };
    if (Math.abs(result.x) + result.width / 2 > bounds.width / 2 || Math.abs(result.z) + result.depth / 2 > bounds.depth / 2) fail(`${field}(${result.id})`, 'colisor fora dos limites');
    return result;
  });
  for (const spawn of spawns) for (const box of colliders) {
    const x = Math.max(box.x - box.width / 2, Math.min(spawn.x, box.x + box.width / 2));
    const z = Math.max(box.z - box.depth / 2, Math.min(spawn.z, box.z + box.depth / 2));
    if (Math.hypot(spawn.x - x, spawn.z - z) < MOVEMENT.radius) fail(`spawns(${spawn.id})`, `entrada intercepta colisor ${box.id}`);
  }
  const assets = list(root.assets, 'assets').map((v, i) => {
    const field = `assets[${i}]`, p = object(v, field, ['id', 'path']);
    const assetId = id(p.id, `${field}.id`);
    if (typeof p.path !== 'string' || !/^assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(glb|gltf)$/.test(p.path)) fail(`${field}(${assetId}).path`, 'caminho local assets/*.glb ou *.gltf esperado, sem URL/traversal');
    if (assetExists && !assetExists(p.path)) fail(`${field}(${assetId}).path`, `arquivo inexistente: ${p.path}`);
    return { id: assetId, path: p.path };
  });
  const p = object(root.presentation, 'presentation', ['background', 'ground', 'colliderColor', 'light', 'objects']);
  const l = object(p.light, 'presentation.light', ['direction', 'intensity']);
  const light = { direction: vector(l.direction, 'presentation.light.direction'), intensity: number(l.intensity, 'presentation.light.intensity', true) };
  if (Math.hypot(light.direction.x, light.direction.y, light.direction.z) === 0) fail('presentation.light.direction', 'direção não pode ser zero');
  const colliderIds = new Set(colliders.map(c => c.id)), assetIds = new Set(assets.map(a => a.id)), visibleColliders = new Set<string>(), linkedColliders = new Set<string>();
  const objects = list(p.objects, 'presentation.objects').map((v, i): VisualObject => {
    const field = `presentation.objects[${i}]`;
    const initial = object(v, field, ['id', 'kind', 'colliderId', 'assetId', 'transform', 'colliders']);
    const objectId = id(initial.id, `${field}.id`), label = `${field}(${objectId})`;
    if (initial.kind === 'collider') {
      object(v, label, ['id', 'kind', 'colliderId']);
      const colliderId = reference(initial.colliderId, `${label}.colliderId`, colliderIds);
      if (visibleColliders.has(colliderId)) fail(label, 'colisor já tem representação'); visibleColliders.add(colliderId);
      return { id: objectId, kind: 'collider', colliderId };
    }
    if (initial.kind !== 'asset') fail(`${label}.kind`, 'tipos suportados: collider, asset');
    object(v, label, ['id', 'kind', 'assetId', 'transform', 'colliders']);
    const t = object(initial.transform, `${label}.transform`, ['position', 'rotationY', 'scale']);
    const bound = initial.colliders === undefined ? undefined : list(initial.colliders, `${label}.colliders`).map((cid, ci) => {
      const ref = reference(cid, `${label}.colliders[${ci}]`, colliderIds);
      if (linkedColliders.has(ref)) fail(`${label}.colliders[${ci}]`, `colisor já vinculado a outro objeto: ${ref}`);
      linkedColliders.add(ref);
      return ref;
    });
    if (bound && !bound.length) fail(`${label}.colliders`, 'lista de colisores vinculados não pode ser vazia');
    return { id: objectId, kind: 'asset', assetId: reference(initial.assetId, `${label}.assetId`, assetIds), transform: { position: vector(t.position, `${label}.transform.position`), rotationY: number(t.rotationY, `${label}.transform.rotationY`), scale: vector(t.scale, `${label}.transform.scale`, true) }, ...(bound ? { colliders: bound } : {}) };
  });
  for (const colliderId of colliderIds) if (!visibleColliders.has(colliderId)) fail('presentation.objects', `falta representação do colisor ${colliderId}`);
  let prototype: AdventureSource | undefined;
  if (root.formatVersion === 2) {
    const spec = object(root.prototype, 'prototype', ['hubId', 'discoveryId', 'sentinelId', 'tuning']);
    const tuningKeys = ['dashDistance', 'dashCooldownMs', 'powerRange', 'powerCooldownMs', 'maxHP', 'enemyHP', 'powerDamage', 'attackDamage', 'windupMs', 'attackRadius', 'attackIntervalMs'];
    const params = object(spec.tuning, 'prototype.tuning', tuningKeys), tuning = {} as AdventureTuning;
    for (const key of tuningKeys as (keyof AdventureTuning)[]) {
      tuning[key] = number(params[key], `prototype.tuning.${key}`, true);
      if (tuning[key] > (key.endsWith('Ms') ? 60000 : 1000) || key.endsWith('Ms') && tuning[key] < 250) fail(`prototype.tuning.${key}`, 'valor fora dos limites do protótipo');
    }
    const point = (key: 'hubId' | 'discoveryId' | 'sentinelId') => {
      const found = objects.find(o => o.id === spec[key]);
      if (found?.kind !== 'asset') fail(`prototype.${key}`, 'referência a decoração local esperada');
      if (Math.abs(found.transform.position.x) > bounds.width / 2 - 3 || Math.abs(found.transform.position.z) > bounds.depth / 2 - 3) fail(`prototype.${key}`, 'interação fora da região');
      if (colliders.some(c => Math.abs(found.transform.position.x - c.x) < c.width / 2 + MOVEMENT.radius && Math.abs(found.transform.position.z - c.z) < c.depth / 2 + MOVEMENT.radius)) fail(`prototype.${key}`, 'interação dentro de colisor');
      if (key === 'hubId') {
        const rx = found.transform.position.x, rz = found.transform.position.z - 3;
        if (Math.abs(rx) > bounds.width / 2 - MOVEMENT.radius || Math.abs(rz) > bounds.depth / 2 - MOVEMENT.radius) fail('prototype.hubId', 'ponto de retorno seguro do farol (z - 3) fora dos limites úteis');
        if (colliders.some(c => Math.abs(rx - c.x) < c.width / 2 + MOVEMENT.radius && Math.abs(rz - c.z) < c.depth / 2 + MOVEMENT.radius)) fail('prototype.hubId', 'ponto de retorno seguro do farol (z - 3) dentro de colisor');
      }
      return found.id;
    };
    prototype = { hubId: point('hubId'), discoveryId: point('discoveryId'), sentinelId: point('sentinelId'), tuning };
    if (new Set([prototype.hubId, prototype.discoveryId, prototype.sentinelId]).size !== 3) fail('prototype', 'pontos devem ser distintos');
  }
  return { formatVersion: root.formatVersion, id: regionId, bounds, spawns, colliders, assets, presentation: { background: color(p.background, 'presentation.background'), ground: color(p.ground, 'presentation.ground'), colliderColor: color(p.colliderColor, 'presentation.colliderColor'), light, objects }, ...(prototype ? { prototype } : {}) };
}

export function regionRules(content: RegionContent): RegionDefinition {
  const point = (id: string) => { const o = content.presentation.objects.find(o => o.id === id); if (o?.kind !== 'asset') throw Error('Ponto inválido'); return { id, x: o.transform.position.x, z: o.transform.position.z }; };
  return { id: content.id, ...content.bounds, spawns: content.spawns.map(s => ({ ...s })), obstacles: content.colliders.map(c => ({ ...c })), ...(content.prototype ? { adventure: { hub: point(content.prototype.hubId), discovery: point(content.prototype.discoveryId), sentinel: point(content.prototype.sentinelId), tuning: content.prototype.tuning } } : {}) };
}
export function colliderVisual(content: RegionContent, colliderId: string) {
  const box = content.colliders.find(c => c.id === colliderId);
  if (!box) throw new Error(`${content.id} :: colliderId: inexistente ${colliderId}`);
  return { position: { x: box.x, y: box.height / 2, z: box.z }, size: { width: box.width, height: box.height, depth: box.depth } };
}
