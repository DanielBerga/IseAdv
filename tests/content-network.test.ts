import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Client } from '@colyseus/sdk';
import { setTimeout as delay } from 'node:timers/promises';
import { ROOM_NAME, MOVEMENT, type RegionState } from '@isekai/shared';
import { createGameServer } from '../apps/server/src/server.ts';
import { region, regionRevision } from '../apps/server/src/region.ts';

test('região compilada: duas sessões confirmam revisão e colisão alterada só por dados', { timeout: 15000 }, async () => {
  const server = createGameServer(); await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const client = new Client(`http://127.0.0.1:${address.port}`);
  const a = await client.create<RegionState>(ROOM_NAME, { nickname: 'Conteúdo A', region: { width: 9999 }, regionRevision: 'falsa' });
  const b = await client.joinById<RegionState>(a.roomId, { nickname: 'Conteúdo B' });
  a.reconnection.enabled = b.reconnection.enabled = false;
  try {
    await delay(150);
    assert.equal(a.state.regionRevision, regionRevision); assert.equal(b.state.regionRevision, regionRevision);
    assert.notEqual(a.sessionId, b.sessionId);
    const box = region.obstacles[1]!;
    let seq = 0;
    const own = () => a.state.visitors.get(a.sessionId)!;
    const horizontalSteps = Math.round((box.x - own().x) / (MOVEMENT.speed * MOVEMENT.stepMs / 1000));
    for (let i = 0; i < horizontalSteps; i++) { a.send('move', { seq: seq++, x: 1, z: 0 }); await delay(50); }
    for (let i = 0; i < 30; i++) { a.send('move', { seq: seq++, x: 0, z: 1 }); await delay(50); }
    a.send('move', { seq: seq++, x: 0, z: 0 }); await delay(400);
    assert(Math.abs(own().x - box.x) <= .26);
    const edge = box.z - box.depth / 2 - MOVEMENT.radius;
    assert(own().z <= edge + 1e-6 && own().z > edge - .3, 'para no limite derivado do colisor editado');
    assert.equal(JSON.stringify(a.state.toJSON()), JSON.stringify(b.state.toJSON()));
  } finally { await Promise.allSettled([a.leave(), b.leave()]); await server.gracefullyShutdown(false); }
});
