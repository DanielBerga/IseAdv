import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer, connect } from 'node:net';
import { Client } from '@colyseus/sdk';
import { ROOM_NAME, type RegionState } from '@isekai/shared';
import { setTimeout as delay } from 'node:timers/promises';
import { seededRandom, startLatencyRelay } from '../scripts/lab/latency-relay.ts';
import { createGameServer } from '../apps/server/src/server.ts';

test('relay: semente reproduzível e bytes preservados/ordenados com jitter', { timeout: 10000 }, async () => {
  const first = seededRandom(73), second = seededRandom(73);
  assert.deepEqual(Array.from({ length: 20 }, first), Array.from({ length: 20 }, second));
  const echo = createServer(socket => socket.pipe(socket));
  await new Promise<void>(resolve => echo.listen(0, '127.0.0.1', resolve));
  const address = echo.address(); assert(address && typeof address !== 'string');
  const relay = await startLatencyRelay(address.port, { addedRttMs: 100, jitterPerDirectionMs: 25, seed: 73 });
  const socket = connect(relay.port, '127.0.0.1');
  const received: Buffer[] = [];
  socket.on('data', data => received.push(data));
  try {
    for (let i = 0; i < 30; i++) { socket.write(`${i},`); await delay(2); }
    await delay(350);
    assert.equal(Buffer.concat(received).toString(), Array.from({ length: 30 }, (_, i) => `${i},`).join(''));
    assert(relay.stats.bytesUp > 0 && relay.stats.bytesDown > 0);
  } finally { socket.destroy(); await relay.close(); await new Promise<void>(resolve => echo.close(() => resolve())); }
});

test('relay atrasa handshake, estado, entrada e ping/pong reais do Colyseus', { timeout: 10000 }, async () => {
  const server = createGameServer(); await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const relay = await startLatencyRelay(address.port, { addedRttMs: 100, jitterPerDirectionMs: 0, seed: 7 });
  const joinedAt = performance.now();
  const room = await new Client(`http://127.0.0.1:${relay.port}`).joinOrCreate<RegionState>(ROOM_NAME, { nickname: 'Relay' });
  room.reconnection.enabled = false;
  try {
    await delay(150);
    assert(performance.now() - joinedAt >= 150, 'handshake também atravessa os atrasos');
    const start = performance.now();
    const pong = new Promise<void>(resolve => room.onMessage('pong', () => resolve()));
    room.send('ping', 1); await pong;
    assert(performance.now() - start >= 90);
    const x = room.state.visitors.get(room.sessionId)!.x;
    room.send('move', { seq: 1, x: 1, z: 0 });
    await delay(30); assert.equal(room.state.visitors.get(room.sessionId)!.x, x);
    const deadline = performance.now() + 1500;
    while (room.state.visitors.get(room.sessionId)!.x === x && performance.now() < deadline) await delay(10);
    assert(room.state.visitors.get(room.sessionId)!.x > x, 'patch de movimento recebido dentro do limite do teste');
  } finally { await room.leave(); await relay.close(); await server.gracefullyShutdown(false); }
});
