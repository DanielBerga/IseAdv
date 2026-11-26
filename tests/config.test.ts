import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  assert.throws(() => loadConfig({ CLIENT_DEFAULT_PAGE: 'other.html' }), /CLIENT_DEFAULT_PAGE/);
  assert.equal(loadConfig({}).host, '127.0.0.1');
});

test('CLIENT_DIST serve play.html na raiz, bloqueia traversal e mantém rotas Colyseus/auth', { timeout: 15000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'isekai-dist-'));
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'play.html'), '<h1>play-ok</h1>');
  writeFileSync(join(dir, 'assets', 'chunk.bin'), Buffer.from([1, 2, 3, 4]));
  const origin = 'https://tunnel.example.invalid';
  const server = createGameServer({ clientDist: dir, clientDefaultPage: 'play.html', allowedOrigins: [origin] });
  await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  try {
    const rootRes = await fetch(`${base}/`);
    assert.equal(rootRes.status, 200);
    assert.match(await rootRes.text(), /play-ok/);

    const binRes = await fetch(`${base}/assets/chunk.bin`);
    assert.equal(binRes.status, 200);
    assert.equal(binRes.headers.get('content-type'), 'application/octet-stream');

    const traversal = await fetch(`${base}/..%2Fpackage.json`);
    assert.equal(traversal.status, 403);

    const health = await fetch(`${base}/__healthcheck`);
    assert.equal(health.status, 200);
    assert.equal(await health.text(), 'OK');

    const authMe = await fetch(`${base}/auth/me`, { headers: { Origin: origin } });
    assert.equal(authMe.status, 401);
  } finally {
    await server.gracefullyShutdown(false);
    rmSync(dir, { recursive: true, force: true });
  }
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
