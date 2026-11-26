import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  MAX_ACCOUNT_CHARACTERS, PLAYABLE_RACES, parseCharacterId, parseEmail, parseLoginIdentifier, parseNickname, parsePassword, parseProfileToken, parseRace,
  type AuthAccountView, type CharacterSummary, type PlayableRaceId,
} from '@isekai/shared';

export class AccountError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export interface SavedProfile {
  nickname: string;
  race?: PlayableRaceId;
  quest: number;
  returns: number;
  updatedAt: number;
  accountEmail?: string;
  characterId?: string;
}

export interface StoredCharacter {
  id: string;
  nickname: string;
  race?: PlayableRaceId;
  quest: number;
  returns: number;
  updatedAt: number;
}

export interface StoredAccount {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  activeCharacterId: string;
  characters: StoredCharacter[];
  rareRaceUnlocked?: boolean;
  createdAt: number;
  updatedAt: number;
}

interface StoreFile {
  version: 1;
  profiles: Record<string, SavedProfile>;
  accounts?: Record<string, StoredAccount>;
}

function normalizeQuest(quest: number): number {
  if (!Number.isFinite(quest)) return 0;
  return quest >= 4 ? 4 : quest >= 3 ? 3 : quest >= 1 ? 1 : 0;
}

function normalizeReturns(returns: number): number {
  return Math.max(0, Math.floor(returns || 0));
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function validateInput<T>(fn: () => T): T {
  try { return fn(); }
  catch (error) { throw new AccountError(400, (error as Error).message); }
}

function normalizeRace(raw: unknown): PlayableRaceId {
  return typeof raw === 'string' && PLAYABLE_RACES.includes(raw as PlayableRaceId) ? raw as PlayableRaceId : 'humano';
}

function isRareUnlocked(acc: StoredAccount): boolean {
  return Boolean(acc.rareRaceUnlocked || acc.characters.some(c => normalizeQuest(c.quest) >= 4));
}

function computeResonanceLevel(acc: StoredAccount): number {
  return acc.characters.filter(c => normalizeQuest(c.quest) >= 4).length;
}

function toSummary(char: StoredCharacter): CharacterSummary {
  return { id: char.id, nickname: char.nickname, race: normalizeRace(char.race), quest: normalizeQuest(char.quest), returns: normalizeReturns(char.returns) };
}

/** Persistência local enxuta em disco para perfis locais e contas provisórias (e-mail + senha). */
export class ProfileStore {
  private readonly filePath: string;
  private data: StoreFile;

  constructor(filePath: string) {
    this.filePath = resolve(filePath);
    this.data = this.load();
  }

  private load(): StoreFile {
    if (!existsSync(this.filePath)) return { version: 1, profiles: {}, accounts: {} };
    const raw = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<StoreFile>;
    if (raw.version !== 1 || !raw.profiles || typeof raw.profiles !== 'object' || Array.isArray(raw.profiles)) {
      throw new Error(`Formato inválido no arquivo de perfis: ${this.filePath}`);
    }
    const accounts = raw.accounts && typeof raw.accounts === 'object' && !Array.isArray(raw.accounts) ? raw.accounts : {};
    return { version: 1, profiles: raw.profiles, accounts };
  }

  private persist(): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const text = JSON.stringify(this.data, null, 2) + '\n';
    const temp = `${this.filePath}.tmp-${process.pid}`;
    try {
      writeFileSync(temp, text, 'utf8');
      renameSync(temp, this.filePath);
    } catch {
      writeFileSync(this.filePath, text, 'utf8');
    }
  }

  private resolveCharacter(acc: StoredAccount, characterId?: string): StoredCharacter {
    return acc.characters.find(c => c.id === (characterId ?? acc.activeCharacterId)) ?? acc.characters[0]!;
  }

  private accountView(acc: StoredAccount, profileToken: string): AuthAccountView {
    const active = this.resolveCharacter(acc);
    return {
      email: acc.email,
      profileToken,
      activeCharacter: toSummary(active),
      characters: acc.characters.map(toSummary),
      rareRaceUnlocked: isRareUnlocked(acc),
      resonanceLevel: computeResonanceLevel(acc),
    };
  }

  private bindTokenToCharacter(token: string, acc: StoredAccount, char: StoredCharacter): void {
    this.data.profiles[hashToken(token)] = {
      nickname: char.nickname,
      race: normalizeRace(char.race),
      quest: normalizeQuest(char.quest),
      returns: normalizeReturns(char.returns),
      updatedAt: Date.now(),
      accountEmail: acc.email,
      characterId: char.id,
    };
  }

  private issueTokenProfile(acc: StoredAccount, char: StoredCharacter): string {
    const profileToken = randomBytes(32).toString('hex');
    this.bindTokenToCharacter(profileToken, acc, char);
    return profileToken;
  }

  private requireAccountSession(rawToken: unknown): { token: string; entry: SavedProfile; acc: StoredAccount } {
    let token: string | undefined;
    try { token = parseProfileToken(rawToken); }
    catch { token = undefined; }
    if (!token) throw new AccountError(401, 'Sessão inválida ou expirada.');
    const entry = this.data.profiles[hashToken(token)];
    const acc = entry?.accountEmail ? this.data.accounts?.[entry.accountEmail] : undefined;
    if (!entry || !acc) throw new AccountError(401, 'Sessão inválida ou expirada.');
    const char = entry.characterId ? acc.characters.find(c => c.id === entry.characterId) : this.resolveCharacter(acc);
    if (char) {
      char.quest = Math.max(normalizeQuest(char.quest), normalizeQuest(entry.quest));
      char.returns = Math.max(normalizeReturns(char.returns), normalizeReturns(entry.returns));
    }
    return { token, entry, acc };
  }

  get(token: string): SavedProfile | undefined {
    const entry = this.data.profiles[hashToken(token)];
    if (!entry) return undefined;
    const acc = entry.accountEmail ? this.data.accounts?.[entry.accountEmail] : undefined;
    const char = acc ? this.resolveCharacter(acc, entry.characterId) : undefined;
    if (acc && char) {
      const sameChar = !entry.characterId || entry.characterId === char.id;
      return {
        nickname: char.nickname,
        race: normalizeRace(char.race),
        quest: Math.max(sameChar ? normalizeQuest(entry.quest) : 0, normalizeQuest(char.quest)),
        returns: Math.max(sameChar ? normalizeReturns(entry.returns) : 0, normalizeReturns(char.returns)),
        updatedAt: Math.max(sameChar ? entry.updatedAt || 0 : 0, char.updatedAt || 0),
        accountEmail: acc.email,
        characterId: char.id,
      };
    }
    return {
      nickname: entry.nickname,
      race: normalizeRace(entry.race),
      quest: normalizeQuest(entry.quest),
      returns: normalizeReturns(entry.returns),
      updatedAt: entry.updatedAt || 0,
    };
  }

  save(token: string, data: { nickname: string; race?: string; quest: number; returns: number; characterId?: string }): SavedProfile {
    const key = hashToken(token);
    const prev = this.data.profiles[key];
    const acc = prev?.accountEmail ? this.data.accounts?.[prev.accountEmail] : undefined;
    const now = Date.now();
    if (acc) {
      const targetId = data.characterId ?? prev?.characterId;
      const char = targetId ? acc.characters.find(c => c.id === targetId) : this.resolveCharacter(acc);
      if (!char) {
        return {
          nickname: data.nickname,
          race: normalizeRace(data.race ?? prev?.race),
          quest: normalizeQuest(data.quest),
          returns: normalizeReturns(data.returns),
          updatedAt: now,
        };
      }
      const sameTokenChar = !prev?.characterId || prev.characterId === char.id;
      const quest = Math.max(sameTokenChar && prev ? normalizeQuest(prev.quest) : 0, normalizeQuest(char.quest), normalizeQuest(data.quest));
      const returns = Math.max(sameTokenChar && prev ? normalizeReturns(prev.returns) : 0, normalizeReturns(char.returns), normalizeReturns(data.returns));
      const race = normalizeRace(char.race);
      char.quest = quest;
      char.returns = returns;
      char.updatedAt = now;
      if (quest >= 4) acc.rareRaceUnlocked = true;
      acc.updatedAt = now;
      const record: SavedProfile = {
        nickname: char.nickname, race, quest, returns, updatedAt: now, accountEmail: acc.email, characterId: char.id,
      };
      if (!data.characterId || data.characterId === prev?.characterId) this.data.profiles[key] = record;
      this.persist();
      return record;
    }
    // Preserva maior progresso já alcançado em disco se duas sessões usarem a mesma região.
    const quest = Math.max(prev ? normalizeQuest(prev.quest) : 0, normalizeQuest(data.quest));
    const returns = Math.max(prev ? normalizeReturns(prev.returns) : 0, normalizeReturns(data.returns));
    const race = normalizeRace(data.race ?? prev?.race);
    const record: SavedProfile = { nickname: data.nickname, race, quest, returns, updatedAt: now };
    this.data.profiles[key] = record;
    this.persist();
    return record;
  }

  private isNicknameTaken(nickname: string): boolean {
    const lower = nickname.toLowerCase();
    return Object.values(this.data.accounts ?? {}).some(acc => acc.characters.some(c => c.nickname.toLowerCase() === lower));
  }

  registerAccount(input: { email: unknown; password: unknown; nickname: unknown; race?: unknown; claimToken?: unknown }): AuthAccountView {
    const email = validateInput(() => parseEmail(input.email));
    const password = validateInput(() => parsePassword(input.password));
    const nickname = validateInput(() => parseNickname(input.nickname));
    const claimToken = validateInput(() => parseProfileToken(input.claimToken));
    const claimed = claimToken ? this.get(claimToken) : undefined;
    const unlocked = Boolean(claimed && normalizeQuest(claimed.quest) >= 4);
    const race = validateInput(() => parseRace(input.race, { allowRare: unlocked }));
    this.data.accounts ??= {};
    if (this.data.accounts[email]) throw new AccountError(409, 'Este e-mail já está cadastrado.');
    if (this.isNicknameTaken(nickname)) throw new AccountError(409, 'Este apelido de personagem já está em uso.');
    const now = Date.now();
    const salt = randomBytes(16).toString('hex');
    const passwordHash = scryptSync(password, salt, 64).toString('hex');
    const char: StoredCharacter = {
      id: 'char-1',
      nickname,
      race,
      quest: claimed ? normalizeQuest(claimed.quest) : 0,
      returns: claimed ? normalizeReturns(claimed.returns) : 0,
      updatedAt: now,
    };
    const acc: StoredAccount = {
      email,
      passwordSalt: salt,
      passwordHash,
      activeCharacterId: char.id,
      characters: [char],
      rareRaceUnlocked: unlocked,
      createdAt: now,
      updatedAt: now,
    };
    this.data.accounts[email] = acc;
    const profileToken = this.issueTokenProfile(acc, char);
    this.persist();
    return this.accountView(acc, profileToken);
  }

  loginAccount(input: { email: unknown; password: unknown }): AuthAccountView {
    const identifier = validateInput(() => parseLoginIdentifier(input.email));
    const password = validateInput(() => parsePassword(input.password));
    let acc: StoredAccount | undefined;
    let matchedChar: StoredCharacter | undefined;
    if (identifier.includes('@')) {
      acc = this.data.accounts?.[identifier];
    } else {
      const lower = identifier.toLowerCase();
      for (const candidate of Object.values(this.data.accounts ?? {})) {
        const found = candidate.characters.find(c => c.nickname.toLowerCase() === lower);
        if (found) { acc = candidate; matchedChar = found; break; }
      }
    }
    if (!acc) throw new AccountError(401, 'E-mail, usuário ou senha incorretos.');
    const actual = scryptSync(password, acc.passwordSalt, 64);
    const expected = Buffer.from(acc.passwordHash, 'hex');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new AccountError(401, 'E-mail, usuário ou senha incorretos.');
    }
    if (matchedChar && acc.activeCharacterId !== matchedChar.id) {
      acc.activeCharacterId = matchedChar.id;
      acc.updatedAt = Date.now();
    }
    const char = this.resolveCharacter(acc);
    const profileToken = this.issueTokenProfile(acc, char);
    this.persist();
    return this.accountView(acc, profileToken);
  }

  getAccountByToken(rawToken: unknown): AuthAccountView {
    const { token, acc } = this.requireAccountSession(rawToken);
    return this.accountView(acc, token);
  }

  createCharacter(rawToken: unknown, rawNickname: unknown, rawRace?: unknown): AuthAccountView {
    const { token, acc } = this.requireAccountSession(rawToken);
    const nickname = validateInput(() => parseNickname(rawNickname));
    const unlocked = isRareUnlocked(acc);
    const race = validateInput(() => parseRace(rawRace, { allowRare: unlocked }));
    if (unlocked) acc.rareRaceUnlocked = true;
    if (acc.characters.length >= MAX_ACCOUNT_CHARACTERS) {
      throw new AccountError(400, `Limite de ${MAX_ACCOUNT_CHARACTERS} personagens por conta atingido.`);
    }
    if (acc.characters.some(c => c.nickname.toLowerCase() === nickname.toLowerCase())) {
      throw new AccountError(409, 'Você já possui um personagem com este apelido.');
    }
    if (this.isNicknameTaken(nickname)) {
      throw new AccountError(409, 'Este apelido de personagem já está em uso.');
    }
    let n = 1;
    while (acc.characters.some(c => c.id === `char-${n}`)) n++;
    const now = Date.now();
    const char: StoredCharacter = { id: `char-${n}`, nickname, race, quest: 0, returns: 0, updatedAt: now };
    acc.characters.push(char);
    acc.activeCharacterId = char.id;
    acc.updatedAt = now;
    this.bindTokenToCharacter(token, acc, char);
    this.persist();
    return this.accountView(acc, token);
  }

  selectCharacter(rawToken: unknown, rawCharacterId: unknown): AuthAccountView {
    const { token, acc } = this.requireAccountSession(rawToken);
    const characterId = validateInput(() => parseCharacterId(rawCharacterId));
    const char = acc.characters.find(c => c.id === characterId);
    if (!char) throw new AccountError(404, 'Personagem não encontrado na conta.');
    acc.activeCharacterId = char.id;
    acc.updatedAt = Date.now();
    this.bindTokenToCharacter(token, acc, char);
    this.persist();
    return this.accountView(acc, token);
  }

  deleteCharacter(rawToken: unknown, rawCharacterId: unknown): AuthAccountView {
    const { token, acc } = this.requireAccountSession(rawToken);
    const characterId = validateInput(() => parseCharacterId(rawCharacterId));
    const idx = acc.characters.findIndex(c => c.id === characterId);
    if (idx === -1) throw new AccountError(404, 'Personagem não encontrado na conta.');
    if (acc.characters.length <= 1) {
      throw new AccountError(400, 'A conta precisa manter pelo menos um personagem.');
    }
    if (isRareUnlocked(acc)) acc.rareRaceUnlocked = true;
    acc.characters.splice(idx, 1);
    if (acc.activeCharacterId === characterId) acc.activeCharacterId = acc.characters[0]!.id;
    acc.updatedAt = Date.now();
    this.bindTokenToCharacter(token, acc, this.resolveCharacter(acc));
    this.persist();
    return this.accountView(acc, token);
  }
}
