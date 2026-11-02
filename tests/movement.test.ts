import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from '@colyseus/sdk';
import { MOVEMENT, ROOM_NAME, isMoveInput, movePosition, type RegionState } from '@isekai/shared';
import { region } from '../apps/server/src/region.js';
import { createGameServer } from '../apps/server/src/server.js';

test('movimento: diagonal, independência do frame, limites e obstáculos', () => {
  const start = { x: 0, z: 0 };
  const straight = movePosition(start, { x: 1, z: 0 }, 0.5, region);
  const diagonal = movePosition(start, { x: 1, z: 1 }, 0.5, region);
  assert(Math.abs(Math.hypot(diagonal.x, diagonal.z) - straight.x) < 1e-9);
  let smallSteps = start;
  for (let i = 0; i < 10; i++) smallSteps = movePosition(smallSteps, { x: 1, z: 0 }, 0.05, region);
  assert(Math.abs(smallSteps.x - straight.x) < 1e-9);
  assert.equal(movePosition(start, { x: 1, z: 0 }, 10, region).x, region.width / 2 - MOVEMENT.radius);
  const blocked = movePosition({ x: -8, z: 3 }, { x: 0, z: 1 }, 2, region);
  assert(blocked.z <= 5 - MOVEMENT.radius + 1e-6, 'não atravessa o bloco');
  assert(blocked.z > 4, 'avança até a proximidade do bloco');
  const slide = movePosition({ x: -9.5, z: 5.5 }, { x: 1, z: 1 }, 0.4, region);
  assert(slide.z > 5.5, 'desliza no eixo livre');
  for (const value of [null, {}, { seq: 1, x: NaN, z: 0 }, { seq: 1, x: Infinity, z: 0 }, { seq: 1, x: 100, z: 0 }, { seq: -1, x: 0, z: 0 }]) assert.equal(isMoveInput(value), false);
});

test('rede: validação, repetição, excesso e parada por ausência de intenção', { timeout: 15000 }, async () => {
  const server = createGameServer();
  await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const room = await new Client(`http://127.0.0.1:${address.port}`).joinOrCreate<RegionState>(ROOM_NAME, { nickname: 'Movimento' });
  room.reconnection.enabled = false;
  try {
    await delay(150);
    const visitor = () => room.state.visitors.get(room.sessionId)!;
    const originalX = visitor().x;
    room.send('move', { seq: 1, x: 1, z: 0, dt: 100000, position: { x: 9999, z: 9999 } });
    await delay(650);
    assert(visitor().x > originalX);
    assert(visitor().x - originalX <= MOVEMENT.speed * (MOVEMENT.staleMs / 1000 + 0.05));
    const stopped = visitor().x;
    room.send('move', { seq: 1, x: -1, z: 0 }); // replay
    room.send('move', { seq: 2, x: Infinity, z: 0 });
    room.send('move', { seq: 2, x: 99, z: 0 });
    await delay(250);
    assert.equal(visitor().x, stopped);
    assert.equal(visitor().lastSeq, 1);
    await delay(200);
    for (let seq = 2; seq < 120; seq++) room.send('move', { seq, x: 0, z: 0 });
    const deadline = performance.now() + 1500;
    while (visitor().lastSeq !== 119 && performance.now() < deadline) await delay(10);
    assert.equal(visitor().lastSeq, 119, 'rajada sem deslocamento é resolvida, inclusive comandos rejeitados');
    assert.equal(visitor().x, stopped);
  } finally { await room.leave(); await server.gracefullyShutdown(false); }
});
