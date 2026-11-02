import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Client, CloseCode } from '@colyseus/sdk';
import { ROOM_NAME, type RegionState } from '@isekai/shared';
import { createGameServer } from '../apps/server/src/server.ts';

test('shutdown encerra visitantes conectados e reservados sem tentar reconectar sala descartada', { timeout: 10000 }, async () => {
  const server = createGameServer({ reconnectSeconds: 1 });
  await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const client = new Client(`http://127.0.0.1:${address.port}`);
  const a = await client.joinOrCreate<RegionState>(ROOM_NAME, { nickname: 'Shutdown A' });
  const b = await client.joinById<RegionState>(a.roomId, { nickname: 'Shutdown B' });
  b.reconnection.enabled = false;
  await delay(100);
  b.connection.close();
  await delay(100);
  assert.equal(a.state.visitors.get(b.sessionId)?.connected, false);
  const left = new Promise<number>(resolve => a.onLeave(code => resolve(code)));
  try {
    await server.gracefullyShutdown(false);
    assert.equal(await left, CloseCode.SERVER_SHUTDOWN);
    assert.equal(server.transport.server!.listening, false);
    await delay(100); // o runner também detecta rejeições assíncronas não tratadas
  } finally { await Promise.allSettled([a.leave(), b.leave()]); }
});
