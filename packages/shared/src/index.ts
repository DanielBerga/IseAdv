import { schema, t, type SchemaType } from '@colyseus/schema';
export * from './content.js';
export * from './adventure.js';
import type { AdventureRules } from './adventure.js';

export const ROOM_NAME = 'technical_region';
export const ADVENTURE_ROOM_NAME = 'adventure_region';
export const MAX_VISITORS = 30; // Limite técnico para testes; não comprova capacidade do RPG final.
export const NICKNAME_MAX_LENGTH = 20;
export interface JoinOptions { nickname: string; accessKey?: string }
export const CHAT = { maxLength: 240, maxMessages: 4, windowMs: 5000 } as const;
export interface ChatMessage { id: number; sessionId: string; nickname: string; text: string; timestamp: number }

export const MOVEMENT = { speed: 5, radius: 0.38, stepMs: 50, staleMs: 300, maxInputsPerSecond: 40 } as const;
export interface MoveInput { seq: number; x: number; z: number; dash?: boolean }
export interface RegionDefinition {
  id: string; width: number; depth: number;
  spawns: { x: number; z: number }[];
  obstacles: { x: number; z: number; width: number; depth: number; height: number }[];
  adventure?: AdventureRules;
}
export function isMoveInput(value: unknown): value is MoveInput {
  if (!value || typeof value !== 'object') return false;
  const input = value as MoveInput;
  return Number.isSafeInteger(input.seq) && input.seq >= 0 &&
    Number.isFinite(input.x) && Number.isFinite(input.z) && Math.abs(input.x) <= 1 && Math.abs(input.z) <= 1 && (input.dash === undefined || typeof input.dash === 'boolean');
}

/** Passo puro usado pelo servidor. O cliente nunca escolhe dt/posição canônica. */
export function movePosition(position: { x: number; z: number }, input: { x: number; z: number }, dt: number, region: RegionDefinition) {
  const magnitude = Math.hypot(input.x, input.z);
  const divisor = Math.max(1, magnitude);
  const distance = MOVEMENT.speed * dt;
  const limitX = region.width / 2 - MOVEMENT.radius;
  const limitZ = region.depth / 2 - MOVEMENT.radius;
  function free(x: number, z: number) {
    return !region.obstacles.some(box => {
      const closestX = Math.max(box.x - box.width / 2, Math.min(x, box.x + box.width / 2));
      const closestZ = Math.max(box.z - box.depth / 2, Math.min(z, box.z + box.depth / 2));
      return (x - closestX) ** 2 + (z - closestZ) ** 2 < MOVEMENT.radius ** 2;
    });
  }
  // Subpassos curtos também tornam chamadas de teste com dt maior resistentes a atravessamento.
  const steps = Math.max(1, Math.ceil(distance / (MOVEMENT.radius / 2)));
  let { x, z } = position;
  for (let i = 0; i < steps; i++) {
    const nextX = Math.max(-limitX, Math.min(limitX, x + input.x / divisor * distance / steps));
    if (free(nextX, z)) x = nextX;
    const nextZ = Math.max(-limitZ, Math.min(limitZ, z + input.z / divisor * distance / steps));
    if (free(x, nextZ)) z = nextZ;
  }
  return { x, z };
}

export const Visitor = schema({
  nickname: t.string(),
  slot: t.uint8(),
  x: t.number(),
  z: t.number(),
  // Maior sequência resolvida: aplicada ou rejeitada, sem comandos aceitos anteriores pendentes.
  lastSeq: t.number().default(-1),
  connected: t.boolean().default(true),
  hp: t.number().default(100),
  quest: t.uint8().default(0),
  enemyHP: t.number().default(0),
  dashReadyAt: t.number().default(0),
  powerReadyAt: t.number().default(0),
  telegraphAt: t.number().default(0),
  dangerX: t.number().default(0),
  dangerZ: t.number().default(0),
  pulseAt: t.number().default(0),
  hurtAt: t.number().default(0),
  returns: t.number().default(0),
  actionSeq: t.number().default(-1),
}, 'Visitor');
export type Visitor = SchemaType<typeof Visitor>;

export const RegionState = schema({
  regionId: t.string(),
  regionRevision: t.string(),
  reconnectSeconds: t.number().default(8),
  serverTime: t.number().default(0),
  visitors: t.map(Visitor),
}, 'RegionState');
export type RegionState = SchemaType<typeof RegionState>;

// Apenas texto e espaços simples; o servidor também valida antes de admitir a sessão.
export function parseNickname(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Informe um apelido de 1 a 20 caracteres.');
  const nickname = value.trim().normalize('NFC');
  if (nickname.length < 1 || nickname.length > NICKNAME_MAX_LENGTH ||
      !/^[\p{L}\p{N} _-]+$/u.test(nickname)) {
    throw new Error('Use 1 a 20 letras, números, espaços, _ ou - no apelido.');
  }
  return nickname;
}
