import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Client, type Room } from '@colyseus/sdk';
import { MOVEMENT, ROOM_NAME, type MoveInput, type RegionState } from '@isekai/shared';
import { createGameServer } from '../apps/server/src/server.ts';
import { startLatencyRelay } from '../scripts/lab/latency-relay.ts';
import { LocalPrediction } from '../apps/client/src/prediction.ts';
import { region } from '../apps/server/src/region.ts';

test('150 ms+jitter: replay, pressão no bloco, parada e reconexão convergem sem duplicação', { timeout: 20000 }, async () => {
  const server = createGameServer({ reconnectSeconds: 2 }); await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const relay = await startLatencyRelay(address.port, { addedRttMs: 150, jitterPerDirectionMs: 15, seed: 6006 });
  const client = new Client(`http://127.0.0.1:${relay.port}`), rooms: Room<RegionState>[] = [];
  const prediction = new LocalPrediction(region);
  try {
    const a = await client.create<RegionState>(ROOM_NAME, { nickname: 'Pressão' }); rooms.push(a); a.reconnection.enabled = false;
    const b = await client.joinById<RegionState>(a.roomId, { nickname: 'Observador' }); rooms.push(b); b.reconnection.enabled = false;
    a.onStateChange(state => { const own = state.visitors.get(a.sessionId); if (own) prediction.reconcile(own, own.lastSeq); });
    await delay(250); prediction.reconcile(a.state.visitors.get(a.sessionId)!, -1);
    let seq = 0;
    async function send(x: number, z: number, count: number) {
      for (let i = 0; i < count; i++) {
        const input: MoveInput = { seq: seq++, x, z }; prediction.push(input); a.send('move', input); await delay(MOVEMENT.stepMs);
      }
    }
    await send(-1, 0, 24); await send(0, 1, 32); await send(0, 0, 1);
    await delay(800);
    const own = a.state.visitors.get(a.sessionId)!;
    assert(Math.abs(own.x + 8) < 0.001); assert(own.z > 4 && own.z <= 5 - MOVEMENT.radius + 0.001);
    assert.equal(own.lastSeq, seq - 1); assert.equal(prediction.pendingCount, 0);
    assert(Math.hypot(own.x - prediction.position!.x, own.z - prediction.position!.z) < 1e-6);
    const frozen = { x: own.x, z: own.z }, token = a.reconnectionToken;
    a.connection.close(); await delay(300);
    const restored = await client.reconnect<RegionState>(token); rooms.push(restored); restored.reconnection.enabled = false;
    prediction.reset(); await delay(400);
    assert.equal(restored.sessionId, a.sessionId); assert.equal(b.state.visitors.size, 2);
    const after = b.state.visitors.get(a.sessionId)!;
    assert.equal(after.connected, true); assert.equal(after.x, frozen.x); assert.equal(after.z, frozen.z);
    assert.equal(JSON.stringify(restored.state.toJSON()), JSON.stringify(b.state.toJSON()));
  } finally { await Promise.allSettled(rooms.map(room => room.leave())); await relay.close(); await server.gracefullyShutdown(false); }
});

test('comandos: rajada não acelera e passo expirado é consumido sem movimento', { timeout: 10000 }, async () => {
  const server = createGameServer({ inputTimeoutMs: 1 }); await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const room = await new Client(`http://127.0.0.1:${address.port}`).create<RegionState>(ROOM_NAME, { nickname: 'Timeout' });
  room.reconnection.enabled = false;
  try {
    await delay(120); const initial = room.state.visitors.get(room.sessionId)!.x;
    for (let seq = 0; seq < 100; seq++) room.send('move', { seq, x: 1, z: 0, dt: 9999 });
    await delay(500);
    const own = room.state.visitors.get(room.sessionId)!;
    assert.equal(own.lastSeq, 99, 'todos os resultados são resolvidos, inclusive rejeições por limite');
    assert(own.x - initial <= 0.25, 'nenhuma aceleração por rajada ou dt enviado');
    const frozen = own.x; await delay(350); assert.equal(own.x, frozen, 'não repete intenção antiga');
    room.send('move', { seq: 101, x: Infinity, z: 0 }); await delay(120); assert.equal(own.x, frozen);
  } finally { await room.leave(); await server.gracefullyShutdown(false); }
});

test('reconciliação também converge ao parar após comandos descartados por fila cheia', { timeout: 10000 }, async () => {
  const server = createGameServer(); await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const room = await new Client(`http://127.0.0.1:${address.port}`).create<RegionState>(ROOM_NAME, { nickname: 'Rajada' });
  room.reconnection.enabled = false;
  const prediction = new LocalPrediction(region);
  room.onStateChange(state => { const own = state.visitors.get(room.sessionId); if (own) prediction.reconcile(own, own.lastSeq); });
  try {
    await delay(150);
    prediction.reconcile(room.state.visitors.get(room.sessionId)!, -1);
    for (let seq = 0; seq < 20; seq++) {
      const input = { seq, x: seq === 19 ? 0 : 1, z: 0 };
      prediction.push(input); room.send('move', input);
    }
    await delay(700);
    const own = room.state.visitors.get(room.sessionId)!;
    assert.equal(prediction.pendingCount, 0, 'comandos descartados não ficam previstos para sempre');
    assert(Math.hypot(prediction.position!.x - own.x, prediction.position!.z - own.z) < 1e-6);
  } finally { await room.leave(); await server.gracefullyShutdown(false); }
});
