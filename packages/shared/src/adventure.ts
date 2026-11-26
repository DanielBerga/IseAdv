import { CONTINENT_SPEED_TIERS, MOVEMENT, movePosition, type MoveInput, type RegionDefinition } from './index.js';
export interface AdventureTuning {
  dashDistance: number; dashCooldownMs: number; powerRange: number; powerCooldownMs: number;
  maxHP: number; enemyHP: number; powerDamage: number; attackDamage: number;
  windupMs: number; attackRadius: number; attackIntervalMs: number;
}
export interface AdventureSource { hubId: string; discoveryId: string; sentinelId: string; tuning: AdventureTuning }
export interface AdventurePoint { id: string; x: number; z: number }
export interface AdventureRules { hub: AdventurePoint; discovery: AdventurePoint; sentinel: AdventurePoint; tuning: AdventureTuning }
export type ActionKind = 'interact' | 'power';
export interface AdventureAction { seq: number; kind: ActionKind; objectId?: string; x: number; z: number }
export function isAdventureAction(value: unknown): value is AdventureAction {
  if (!value || typeof value !== 'object') return false;
  const a = value as AdventureAction;
  return Number.isSafeInteger(a.seq) && a.seq >= 0 && ['interact', 'power'].includes(a.kind) && Number.isFinite(a.x) && Number.isFinite(a.z) && Math.abs(a.x) <= 1 && Math.abs(a.z) <= 1 && (a.objectId === undefined || typeof a.objectId === 'string' && a.objectId.length <= 64);
}
/** Varredura com os mesmos subpassos/colisão; seq impede reaplicar ação já consumida. */
export function movementStep(position: { x: number; z: number }, input: MoveInput, region: RegionDefinition, dash = !!input.dash) {
  if (dash && region.adventure && Math.hypot(input.x, input.z) >= .1) {
    const length = Math.hypot(input.x, input.z);
    return movePosition(position, { x: input.x / length, z: input.z / length }, region.adventure.tuning.dashDistance / MOVEMENT.speed, region);
  }
  const mult = region.id === 'echoes-continent' && input.speed && (CONTINENT_SPEED_TIERS as readonly number[]).includes(input.speed) ? input.speed : 1;
  return movePosition(position, input, (MOVEMENT.stepMs / 1000) * mult, region);
}
export function lineClear(from: { x: number; z: number }, to: { x: number; z: number }, region: RegionDefinition) {
  // Segmento/AABB no plano, sem confiar em raycast do cliente.
  for (const box of region.obstacles) {
    let low = 0, high = 1;
    for (const axis of ['x', 'z'] as const) {
      const half = (axis === 'x' ? box.width : box.depth) / 2, d = to[axis] - from[axis];
      if (Math.abs(d) < 1e-8) { if (from[axis] < box[axis] - half || from[axis] > box[axis] + half) { low = 2; break; } }
      else { const a = (box[axis] - half - from[axis]) / d, b = (box[axis] + half - from[axis]) / d; low = Math.max(low, Math.min(a, b)); high = Math.min(high, Math.max(a, b)); }
    }
    if (low <= high) return false;
  }
  return true;
}
