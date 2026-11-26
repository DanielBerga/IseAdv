import { schema, t, type SchemaType } from '@colyseus/schema';
export * from './content.js';
export * from './adventure.js';
import type { AdventureRules } from './adventure.js';

export const ROOM_NAME = 'technical_region';
export const ADVENTURE_ROOM_NAME = 'adventure_region';
export const CONTINENT_ROOM_NAME = 'continent_region';
export const MAX_VISITORS = 30; // Limite técnico para testes; não comprova capacidade do RPG final.
export const NICKNAME_MAX_LENGTH = 20;
export interface JoinOptions { nickname: string; accessKey?: string; profileToken?: string }
export const CHAT = { maxLength: 240, maxMessages: 4, windowMs: 5000 } as const;
export interface ChatMessage { id: number; sessionId: string; nickname: string; text: string; timestamp: number }

export const MOVEMENT = { speed: 5, radius: 0.38, stepMs: 50, staleMs: 300, maxInputsPerSecond: 40 } as const;
export const CONTINENT_SPEED_TIERS = [1, 6, 25, 80] as const;
export type ContinentSpeedTier = (typeof CONTINENT_SPEED_TIERS)[number];
export interface MoveInput { seq: number; x: number; z: number; dash?: boolean; speed?: ContinentSpeedTier }
export interface ContinentWaypoint { id: string; label: string; x: number; z: number }
export const CONTINENT_WAYPOINTS: readonly ContinentWaypoint[] = [
  { id: 'convergenia-hub', label: 'Convergenia · Praça Central (0, 0)', x: 0, z: 0 },
  { id: 'planalto-spawn', label: 'Planalto da Alvorada · Assentamento (4400, 1600)', x: 4400, z: 1600 },
  { id: 'planalto-mesa', label: 'Planalto da Alvorada · Mesa Leste (8100, 2350)', x: 8100, z: 2350 },
  { id: 'geleira-arena', label: 'Geleira · Arena do Relógio (4250, 4800)', x: 4250, z: 4800 },
  { id: 'mata-spawn', label: 'Mata das Feras · Clareira NW (-3200, 3150)', x: -3200, z: 3150 },
  { id: 'umbria-peninsula', label: 'Bosques Micóticos · Península (-8350, 2250)', x: -8350, z: 2250 },
  { id: 'salina-lagoa', label: 'Salina · Lagoa Espelhada (-6000, -1800)', x: -6000, z: -1800 },
  { id: 'bastilha-viaduto', label: 'Bastilha · Cânion & Viadutos (1800, -2800)', x: 1800, z: -2800 },
  { id: 'bastilha-viaduto-sul', label: 'Bastilha · Viaduto do Fiorde (550, -4250)', x: 550, z: -4250 },
  { id: 'bastilha-spawn', label: 'Bastilha · Terraço Leste (5200, -2050)', x: 5200, z: -2050 },
  { id: 'cicatriz-caldeira', label: 'Cicatriz · Caldeira Abissal (7800, -4450)', x: 7800, z: -4450 },
] as const;
export type ContinentEvalCommand =
  | { kind: 'teleport'; x: number; z: number }
  | { kind: 'resetCooldowns' };
export function isContinentEvalCommand(value: unknown): value is ContinentEvalCommand {
  if (!value || typeof value !== 'object') return false;
  const cmd = value as ContinentEvalCommand;
  if (cmd.kind === 'resetCooldowns') return true;
  if (cmd.kind === 'teleport') {
    return typeof cmd.x === 'number' && typeof cmd.z === 'number' &&
      Number.isFinite(cmd.x) && Number.isFinite(cmd.z) &&
      Math.abs(cmd.x) <= 100000 && Math.abs(cmd.z) <= 100000;
  }
  return false;
}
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
    Number.isFinite(input.x) && Number.isFinite(input.z) && Math.abs(input.x) <= 1 && Math.abs(input.z) <= 1 &&
    (input.dash === undefined || typeof input.dash === 'boolean') &&
    (input.speed === undefined || (typeof input.speed === 'number' && (CONTINENT_SPEED_TIERS as readonly number[]).includes(input.speed)));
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
  const reach = distance + MOVEMENT.radius;
  const nearObstacle = region.obstacles.some(box =>
    Math.abs(position.x - box.x) <= box.width / 2 + reach &&
    Math.abs(position.z - box.z) <= box.depth / 2 + reach
  );
  // Em campo livre longe de obstáculos, um único passo mantém velocidade alta em O(1).
  const steps = nearObstacle ? Math.max(1, Math.ceil(distance / (MOVEMENT.radius / 2))) : 1;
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
  race: t.string().default('humano'),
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
  saved: t.boolean().default(false),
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

export function parseProfileToken(value: unknown): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !/^[a-f0-9]{32,64}$/i.test(value.trim())) throw new Error('Token de conta local inválido.');
  return value.trim().toLowerCase();
}

export const INITIAL_RACES = ['humano', 'celestino', 'bestial', 'ogro', 'anao'] as const;
export const RARE_RACE = 'draconiano' as const;
export const PLAYABLE_RACES = ['humano', 'celestino', 'bestial', 'ogro', 'anao', 'draconiano'] as const;
export type PlayableRaceId = (typeof PLAYABLE_RACES)[number];
export const RACE_LABELS: Record<PlayableRaceId, string> = {
  humano: 'Humano',
  celestino: 'Celestino',
  bestial: 'Bestial',
  ogro: 'Ogro',
  anao: 'Anão',
  draconiano: 'Draconiano',
};

export interface CharacterSummary { id: string; nickname: string; race: PlayableRaceId; quest: number; returns: number }
export interface AuthAccountView {
  email: string;
  profileToken: string;
  activeCharacter: CharacterSummary;
  characters: CharacterSummary[];
  rareRaceUnlocked: boolean;
  resonanceLevel: number;
}

export function parseEmail(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Informe um e-mail válido.');
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 120 || /[\u0000-\u001f\u007f]/u.test(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Informe um e-mail válido.');
  }
  return email;
}

/** Valida identificador de entrada aceitando e-mail ou apelido/nome de usuário do personagem. */
export function parseLoginIdentifier(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Informe seu e-mail ou nome de usuário.');
  const trimmed = value.trim();
  if (trimmed.includes('@')) return parseEmail(trimmed);
  try { return parseNickname(trimmed); }
  catch { throw new Error('Informe um e-mail ou nome de usuário válido.'); }
}

export function parsePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < 6 || value.length > 128) {
    throw new Error('A senha deve ter de 6 a 128 caracteres.');
  }
  return value;
}

export const MAX_ACCOUNT_CHARACTERS = 4;

export function parseRace(value: unknown, options?: { allowRare?: boolean }): PlayableRaceId {
  if (value === undefined || value === null || value === '') return 'humano';
  if (typeof value !== 'string') throw new Error('Raça inválida.');
  const race = value.trim().toLowerCase() as PlayableRaceId;
  if (!PLAYABLE_RACES.includes(race)) throw new Error('Raça inválida ou bloqueada.');
  if (race === RARE_RACE && !options?.allowRare) {
    throw new Error('Raça inválida ou bloqueada: conclua a etapa 4 para liberar Draconiano.');
  }
  return race;
}

export function parseCharacterId(value: unknown): string {
  if (typeof value !== 'string') throw new Error('ID de personagem inválido.');
  const id = value.trim();
  if (!/^char-[a-z0-9]{1,24}$/i.test(id)) throw new Error('ID de personagem inválido.');
  return id;
}

export const INITIAL_REGION_BY_RACE: Record<PlayableRaceId, string> = {
  humano: 'Planalto da Alvorada',
  celestino: 'Planalto da Alvorada',
  draconiano: 'Planalto da Alvorada',
  bestial: 'Mata das Feras e Espíritos',
  ogro: 'Bastilha da Forja e Cânions',
  anao: 'Bastilha da Forja e Cânions',
};

export function preferredSpawnRange(race: PlayableRaceId): [number, number] {
  if (race === 'bestial') return [10, 19];
  if (race === 'ogro' || race === 'anao') return [20, 29];
  return [0, 9];
}

export function selectSpawnSlot(spawnsCount: number, usedSlots: Set<number>, race: PlayableRaceId, byRaceSector: boolean): number {
  if (byRaceSector && spawnsCount >= 30) {
    const [start, end] = preferredSpawnRange(race);
    for (let i = start; i <= Math.min(end, spawnsCount - 1); i++) {
      if (!usedSlots.has(i)) return i;
    }
  }
  for (let i = 0; i < spawnsCount; i++) {
    if (!usedSlots.has(i)) return i;
  }
  return -1;
}

export function continentSectorName(x: number, z: number): string {
  if (Math.hypot(x, z) <= 2200) return 'Convergenia (Cidade Central)';
  if (x >= 200 && z >= 3400) return 'Geleira do Relógio Parado';
  if (x <= -4600 && z > 200) return 'Bosques Micóticos de Umbria';
  if (x <= -2000 && z <= 400) return 'Salina dos Espelhos e Miragens';
  if (x >= 4400 && z <= -3000) return 'Cicatriz da Colisão';
  if (z >= 1000 && x >= 0) return 'Planalto da Alvorada';
  if (z >= 0 && x < 0) return 'Mata das Feras e Espíritos';
  if (z < -1000) return 'Bastilha da Forja e Cânions';
  return 'Estradas de Convergenia';
}
