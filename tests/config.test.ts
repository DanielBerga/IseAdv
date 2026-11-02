import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Client } from '@colyseus/sdk';
import { ROOM_NAME, type RegionState } from '@isekai/shared';
import { loadConfig } from '../apps/server/src/config.ts';
import { createGameServer } from '../apps/server/src/server.ts';

test('configuração recusa bind público, origem inválida e modo restrito incompleto', () => {
  assert.throws(() => loadConfig({ HOST: '0.0.0.0' }), /loopback/);
  assert.throws(() => loadConfig({ ALLOWED_ORIGINS: '*' }), /origens/);
  assert.throws(() => loadConfig({ RESTRICTED_MODE: 'true' }), /32 caracteres/);
  assert.throws(() => loadConfig({ RESTRICTED_MODE: 'yes' }), /true ou false/);
  assert.throws(() => loadConfig({ PORT: 'NaN' }), /PORT/);
  assert.throws(() => loadConfig({ INPUT_TIMEOUT_MS: '99999' }), /INPUT_TIMEOUT_MS/);
  assert.equal(loadConfig({}).host, '127.0.0.1');
});

test('acesso restrito: chave e origem exata são exigidas, sem chave no estado público', { timeout: 15000 }, async () => {
  const key = 'test-only-not-a-secret-01234567890123456789';
  const origin = 'https://game.example.invalid';
  const server = createGameServer({ restricted: true, accessKey: key, allowedOrigins: [origin] });
  await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const endpoint = `http://127.0.0.1:${address.port}`;
  try {
    const client = new Client(endpoint, { headers: { Origin: origin } });
    await assert.rejects(() => client.joinOrCreate(ROOM_NAME, { nickname: 'Sem chave' }), /Chave de acesso/);
    const room = await client.joinOrCreate<RegionState>(ROOM_NAME, { nickname: 'Autorizado', accessKey: key });
    room.reconnection.enabled = false;
    await new Promise<void>(resolve => room.onStateChange.once(() => resolve()));
    assert.equal(JSON.stringify(room.state.toJSON()).includes(key), false);
    const forbidden = new Client(endpoint, { headers: { Origin: 'https://forbidden.example.invalid' } });
    await assert.rejects(() => forbidden.joinById(room.roomId, { nickname: 'Origem indevida', accessKey: key }));
    const response = await fetch(`${endpoint}/__healthcheck`, { headers: { Origin: 'https://forbidden.example.invalid' } });
    assert.notEqual(response.headers.get('access-control-allow-origin'), 'https://forbidden.example.invalid');
    await room.leave();
  } finally { await server.gracefullyShutdown(false); }
});
