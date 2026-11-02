import { CloseCode, Room, ServerError, type Client } from '@colyseus/core';
import { CHAT, MAX_VISITORS, MOVEMENT, RegionState, Visitor, parseNickname, isMoveInput, movementStep, type MoveInput, type ChatMessage } from '@isekai/shared';
import { loadRegion } from './region.js';
import { AdventureSession } from './AdventureSession.js';
import { timingSafeEqual } from 'node:crypto';

function readNickname(options: unknown): string {
  const value = options && typeof options === 'object' && 'nickname' in options
    ? options.nickname : undefined;
  try { return parseNickname(value); }
  catch (error) { throw new ServerError(400, (error as Error).message); }
}

export class TechnicalRoom extends Room<{ state: RegionState }> {
  override state = new RegionState();
  protected regionKey: 'technical' | 'adventure' = 'technical';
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
  private shuttingDown = false;

  override onCreate(options: { reconnectSeconds: number; inputTimeoutMs: number; accessKey: string }): void {
    this.world = loadRegion(this.regionKey);
    this.state.regionId = this.world.region.id; this.state.regionRevision = this.world.regionRevision;
    this.state.reconnectSeconds = options.reconnectSeconds;
    this.accessKey = options.accessKey;
    this.inputTimeoutMs = options.inputTimeoutMs;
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
      queue.push({ input: { seq: value.seq, x: value.x, z: value.z, ...(value.dash ? { dash: true } : {}) }, receivedAt: now });
      this.intentions.set(client.sessionId, queue);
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
      if (encounter) client.send('notice', encounter.action(value, Date.now()));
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
          if(encounter.visitor.returns!==returns){this.intentions.delete(id);encounter.visitor.lastSeq=this.receivedSequences.get(id)??encounter.visitor.lastSeq;}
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
    const slot = region.spawns.findIndex((_, index) => !used.has(index));
    const spawn = region.spawns[slot];
    if (!spawn) throw new ServerError(503, 'Região sem ponto de entrada disponível.');
    // sessionId, slot e posição pertencem ao servidor. Campos extras do cliente são ignorados.
    const visitor = new Visitor({
      nickname: readNickname(options), slot, x: spawn.x, z: spawn.z,
      hp: region.adventure?.tuning.maxHP ?? 100, enemyHP: region.adventure?.tuning.enemyHP ?? 0,
    });
    this.state.visitors.set(client.sessionId, visitor);
    if (region.adventure) this.adventures.set(client.sessionId, new AdventureSession(visitor, region));
    console.info(`[sala ${this.roomId}] entrou ${client.sessionId}`);
  }

  override onLeave(client: Client): void {
    this.state.visitors.delete(client.sessionId);
    this.adventures.delete(client.sessionId);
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
