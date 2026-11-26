import { CloseCode, Room, ServerError, type Client } from '@colyseus/core';
import { CHAT, MAX_VISITORS, MOVEMENT, RegionState, Visitor, continentSectorName, isContinentEvalCommand, isMoveInput, movementStep, parseNickname, parseProfileToken, selectSpawnSlot, type ChatMessage, type MoveInput, type PlayableRaceId } from '@isekai/shared';
import { loadRegion } from './region.js';
import { AdventureSession } from './AdventureSession.js';
import type { ProfileStore } from './profile-store.js';
import { timingSafeEqual } from 'node:crypto';

function readNickname(options: unknown): string {
  const value = options && typeof options === 'object' && 'nickname' in options
    ? options.nickname : undefined;
  try { return parseNickname(value); }
  catch (error) { throw new ServerError(400, (error as Error).message); }
}

export class TechnicalRoom extends Room<{ state: RegionState }> {
  override state = new RegionState();
  protected regionKey: 'technical' | 'adventure' | 'continent' = 'technical';
  private world = loadRegion('technical');
  private adventures = new Map<string, AdventureSession>();
  override maxClients = MAX_VISITORS;
  private intentions = new Map<string, { input: MoveInput; receivedAt: number }[]>();
  private receivedSequences = new Map<string, number>();
  private inputRates = new Map<string, { start: number; count: number }>();
  private accumulator = 0;
  private chatTimes = new Map<string, number[]>();
  private notices = new Map<string, number>();
  private chatSequence = 0;
  private pingTimes = new Map<string, number>();
  private accessKey = '';
  private inputTimeoutMs: number = MOVEMENT.staleMs;
  private profileStore?: ProfileStore;
  private profileTokens = new Map<string, string>();
  private profileCharacterIds = new Map<string, string | undefined>();
  private shuttingDown = false;

  private readProfileToken(options: unknown): string | undefined {
    const raw = options && typeof options === 'object' && 'profileToken' in options ? options.profileToken : undefined;
    try { return parseProfileToken(raw); }
    catch (error) { throw new ServerError(400, (error as Error).message); }
  }

  private persistVisitor(sessionId: string, visitor: Visitor): void {
    const token = this.profileTokens.get(sessionId);
    if (!token || !this.profileStore) return;
    const saved = this.profileStore.save(token, {
      nickname: visitor.nickname,
      race: visitor.race,
      quest: visitor.quest,
      returns: visitor.returns,
      characterId: this.profileCharacterIds.get(sessionId),
    });
    if (saved.characterId) this.profileCharacterIds.set(sessionId, saved.characterId);
    if (saved.accountEmail) visitor.nickname = saved.nickname;
    if (saved.race) visitor.race = saved.race;
    if (this.world.region.adventure) {
      visitor.quest = saved.quest;
      visitor.returns = saved.returns;
      if (saved.quest >= 3) { visitor.enemyHP = 0; visitor.telegraphAt = 0; }
    }
  }

  override onCreate(options: { reconnectSeconds: number; inputTimeoutMs: number; accessKey: string; profileStore?: ProfileStore }): void {
    this.world = loadRegion(this.regionKey);
    this.state.regionId = this.world.region.id; this.state.regionRevision = this.world.regionRevision;
    this.state.reconnectSeconds = options.reconnectSeconds;
    this.accessKey = options.accessKey;
    this.inputTimeoutMs = options.inputTimeoutMs;
    this.profileStore = options.profileStore;
    this.maxMessagesPerSecond = 120;
    this.seatReservationTimeout = 5;
    this.patchRate = MOVEMENT.stepMs;
    this.onMessage('move', (client, value: unknown) => {
      const visitor = this.state.visitors.get(client.sessionId);
      const now = performance.now();
      let rate = this.inputRates.get(client.sessionId);
      if (!rate || now - rate.start >= 1000) {
        rate = { start: now, count: 0 };
        this.inputRates.set(client.sessionId, rate);
      }
      const overRate = ++rate.count > MOVEMENT.maxInputsPerSecond;
      if (!visitor?.connected || !isMoveInput(value) || value.seq <= (this.receivedSequences.get(client.sessionId) ?? -1)) return;
      this.receivedSequences.set(client.sessionId, value.seq);
      const queue = this.intentions.get(client.sessionId) ?? [];
      // Uma rajada nunca compra passos extras de simulação.
      if (overRate || queue.length >= 6) {
        // Mesmo uma rejeição válida precisa ser resolvida para não prender a previsão.
        // Não saltar por cima de comandos aceitos que ainda estão na fila.
        if (!queue.length) visitor.lastSeq = value.seq;
        return;
      }
      const speed = this.regionKey === 'continent' && value.speed && value.speed > 1 ? value.speed : undefined;
      queue.push({ input: { seq: value.seq, x: value.x, z: value.z, ...(value.dash ? { dash: true } : {}), ...(speed ? { speed } : {}) }, receivedAt: now });
      this.intentions.set(client.sessionId, queue);
    });
    this.onMessage('eval', (client, value: unknown) => {
      if (this.regionKey !== 'continent') return;
      const visitor = this.state.visitors.get(client.sessionId);
      if (!visitor?.connected || !isContinentEvalCommand(value)) return;
      if (value.kind === 'teleport') {
        const region = this.world.region;
        const limitX = region.width / 2 - MOVEMENT.radius;
        const limitZ = region.depth / 2 - MOVEMENT.radius;
        let targetX = Math.max(-limitX, Math.min(limitX, value.x));
        let targetZ = Math.max(-limitZ, Math.min(limitZ, value.z));
        for (const box of region.obstacles) {
          const halfW = box.width / 2 + MOVEMENT.radius;
          const halfD = box.depth / 2 + MOVEMENT.radius;
          if (Math.abs(targetX - box.x) < halfW && Math.abs(targetZ - box.z) < halfD) {
            const pushZ = targetZ >= box.z ? box.z + halfD + 0.5 : box.z - halfD - 0.5;
            targetZ = Math.max(-limitZ, Math.min(limitZ, pushZ));
          }
        }
        this.intentions.delete(client.sessionId);
        visitor.x = targetX;
        visitor.z = targetZ;
        visitor.lastSeq = this.receivedSequences.get(client.sessionId) ?? visitor.lastSeq;
        client.send('eval-ack', { kind: 'teleport', x: targetX, z: targetZ });
        client.send('notice', `Viagem rápida: ${continentSectorName(targetX, targetZ)} (${targetX.toFixed(0)}, ${targetZ.toFixed(0)})`);
        return;
      }
      visitor.hp = this.world.region.adventure?.tuning.maxHP ?? 100;
      visitor.dashReadyAt = 0;
      visitor.powerReadyAt = 0;
      visitor.hurtAt = 0;
      client.send('notice', 'Avaliação: vida e recargas restauradas.');
    });
    this.onMessage('chat', (client, value: unknown) => {
      const visitor = this.state.visitors.get(client.sessionId);
      if (!visitor?.connected) return;
      const now = performance.now();
      const times = (this.chatTimes.get(client.sessionId) ?? []).filter(time => now - time < CHAT.windowMs);
      if (times.length >= CHAT.maxMessages) { this.notice(client, 'Aguarde alguns segundos antes de enviar outra mensagem.'); return; }
      // Tentativas inválidas também consomem a cota.
      times.push(now); this.chatTimes.set(client.sessionId, times);
      if (typeof value !== 'string' || !value.trim() || value.length > CHAT.maxLength || /[\u0000-\u001f\u007f]/u.test(value)) {
        this.notice(client, `Use uma mensagem de 1 a ${CHAT.maxLength} caracteres, sem quebras de linha.`); return;
      }
      const message: ChatMessage = { id: this.chatSequence++, sessionId: client.sessionId, nickname: visitor.nickname, text: value.trim(), timestamp: Date.now() };
      this.broadcast('chat', message);
    });
    this.onMessage('ping', (client, value: unknown) => {
      const now = performance.now();
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || now - (this.pingTimes.get(client.sessionId) ?? -Infinity) < 400) return;
      this.pingTimes.set(client.sessionId, now);
      client.send('pong', value);
    });
    this.onMessage('action', (client, value: unknown) => {
      const encounter = this.adventures.get(client.sessionId);
      if (!encounter) return;
      const beforeQuest = encounter.visitor.quest;
      client.send('notice', encounter.action(value, Date.now()));
      if (encounter.visitor.saved && encounter.visitor.quest !== beforeQuest) {
        this.persistVisitor(client.sessionId, encounter.visitor);
      }
    });
    this.onMessage('claim', (client, rawToken: unknown) => {
      const visitor = this.state.visitors.get(client.sessionId);
      if (!visitor?.connected || !this.profileStore) return;
      let token: string | undefined;
      try { token = parseProfileToken(rawToken); }
      catch { this.notice(client, 'Token de conta local inválido.'); return; }
      if (!token) { this.notice(client, 'Token de conta local inválido.'); return; }
      const prev = this.profileStore.get(token);
      if (prev?.accountEmail) visitor.nickname = prev.nickname;
      if (prev?.race) visitor.race = prev.race;
      if (this.world.region.adventure && prev) {
        const bestQuest = Math.max(visitor.quest, prev.quest);
        if (bestQuest > visitor.quest) {
          visitor.quest = bestQuest;
          if (visitor.quest >= 3) { visitor.enemyHP = 0; visitor.telegraphAt = 0; }
        }
        visitor.returns = Math.max(visitor.returns, prev.returns);
      }
      visitor.saved = true;
      this.profileTokens.set(client.sessionId, token);
      this.profileCharacterIds.set(client.sessionId, prev?.characterId);
      this.persistVisitor(client.sessionId, visitor);
      client.send('notice', prev?.accountEmail
        ? 'Conta vinculada! Seu progresso agora é salvo automaticamente.'
        : 'Conta local vinculada! Seu progresso agora é salvo automaticamente.');
    });
    this.setSimulationInterval(deltaMs => {
      this.accumulator += Math.min(deltaMs, 250);
      while (this.accumulator >= MOVEMENT.stepMs) {
        const now = performance.now();
        this.state.serverTime = Date.now();
        for (const [id, queue] of this.intentions) {
          const visitor = this.state.visitors.get(id);
          const intention = queue.shift();
          if (!visitor || !intention) { this.intentions.delete(id); continue; }
          // ACK de resultado: passo consumido, aplicado ou rejeitado por expiração.
          visitor.lastSeq = intention.input.seq;
          if (visitor.connected && now - intention.receivedAt <= this.inputTimeoutMs) {
            const tuning = this.world.region.adventure?.tuning;
            const dash = !!tuning && !!intention.input.dash && this.state.serverTime >= visitor.dashReadyAt;
            if (dash) visitor.dashReadyAt = this.state.serverTime + tuning!.dashCooldownMs;
            const next = movementStep(visitor, intention.input, this.world.region, dash);
            visitor.x = next.x; visitor.z = next.z;
          }
          if (!queue.length) {
            visitor.lastSeq = this.receivedSequences.get(id) ?? visitor.lastSeq;
            this.intentions.delete(id);
          }
        }
        for (const [id, encounter] of this.adventures) {
          const returns=encounter.visitor.returns;
          const message = encounter.tick(this.state.serverTime);
          if(encounter.visitor.returns!==returns){
            this.intentions.delete(id);
            encounter.visitor.lastSeq=this.receivedSequences.get(id)??encounter.visitor.lastSeq;
            if(encounter.visitor.saved) this.persistVisitor(id, encounter.visitor);
          }
          if (message) this.clients.find(c => c.sessionId === id)?.send('notice', message);
        }
        this.accumulator -= MOVEMENT.stepMs;
      }
    }, MOVEMENT.stepMs);
    console.info(`[sala ${this.roomId}] criada`);
  }

  private notice(client: Client, message: string): void {
    const now = performance.now();
    if (now - (this.notices.get(client.sessionId) ?? -Infinity) < 1000) return;
    this.notices.set(client.sessionId, now);
    client.send('notice', message);
  }

  override onDrop(client: Client, code?: number): void {
    this.intentions.delete(client.sessionId);
    const visitor = this.state.visitors.get(client.sessionId);
    if (visitor) visitor.connected = false;
    this.adventures.get(client.sessionId)?.suspend();
    if (this.shuttingDown || code === CloseCode.SERVER_SHUTDOWN) return;
    // Uma sala pode começar a ser descartada entre a queda e a reserva.
    void this.allowReconnection(client, this.state.reconnectSeconds).catch(() => {});
  }

  override async onBeforeShutdown(): Promise<void> {
    this.shuttingDown = true;
    await this.disconnect(CloseCode.SERVER_SHUTDOWN);
  }

  override onReconnect(client: Client): void {
    const visitor = this.state.visitors.get(client.sessionId);
    if (visitor) visitor.connected = true;
    this.intentions.delete(client.sessionId);
  }

  override onAuth(_client: Client, options: unknown): boolean {
    readNickname(options);
    this.readProfileToken(options);
    if (this.accessKey) {
      const supplied = options && typeof options === 'object' && 'accessKey' in options && typeof options.accessKey === 'string' ? options.accessKey : '';
      const expected = Buffer.from(this.accessKey), actual = Buffer.from(supplied);
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new ServerError(403, 'Chave de acesso inválida.');
    }
    return true;
  }

  override onJoin(client: Client, options: unknown): void {
    const region = this.world.region;
    const used = new Set([...this.state.visitors.values()].map(visitor => visitor.slot));
    // sessionId, slot e posição pertencem ao servidor. Campos extras do cliente são ignorados.
    const token = this.readProfileToken(options);
    const saved = token && this.profileStore ? this.profileStore.get(token) : undefined;
    const race = (saved?.race ?? 'humano') as PlayableRaceId;
    const slot = selectSpawnSlot(region.spawns.length, used, race, this.regionKey === 'continent');
    const spawn = region.spawns[slot];
    if (!spawn) throw new ServerError(503, 'Região sem ponto de entrada disponível.');
    const restoredQuest = region.adventure ? (saved?.quest ?? 0) : 0;
    const restoredReturns = region.adventure ? (saved?.returns ?? 0) : 0;
    const restoredEnemyHP = region.adventure ? (restoredQuest >= 3 ? 0 : region.adventure.tuning.enemyHP) : 0;
    const visitor = new Visitor({
      nickname: saved?.accountEmail ? saved.nickname : readNickname(options), race, slot, x: spawn.x, z: spawn.z,
      hp: region.adventure?.tuning.maxHP ?? 100, enemyHP: restoredEnemyHP,
      quest: restoredQuest, returns: restoredReturns, saved: !!(token && this.profileStore),
    });
    this.state.visitors.set(client.sessionId, visitor);
    if (token && this.profileStore) {
      this.profileTokens.set(client.sessionId, token);
      this.profileCharacterIds.set(client.sessionId, saved?.characterId);
      this.persistVisitor(client.sessionId, visitor);
    }
    if (region.adventure) this.adventures.set(client.sessionId, new AdventureSession(visitor, region));
    console.info(`[sala ${this.roomId}] entrou ${client.sessionId}`);
  }

  override onLeave(client: Client): void {
    this.state.visitors.delete(client.sessionId);
    this.adventures.delete(client.sessionId);
    this.profileTokens.delete(client.sessionId);
    this.profileCharacterIds.delete(client.sessionId);
    this.intentions.delete(client.sessionId);
    this.inputRates.delete(client.sessionId);
    this.receivedSequences.delete(client.sessionId);
    this.chatTimes.delete(client.sessionId);
    this.notices.delete(client.sessionId);
    this.pingTimes.delete(client.sessionId);
    console.info(`[sala ${this.roomId}] saiu ${client.sessionId}`);
  }

  override onDispose(): void { console.info(`[sala ${this.roomId}] encerrada`); }
}

export class AdventureRoom extends TechnicalRoom { protected override regionKey = 'adventure' as const; }
export class ContinentRoom extends TechnicalRoom { protected override regionKey = 'continent' as const; }
