import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Client, type Room } from '@colyseus/sdk';
import { ROOM_NAME, type RegionState } from '@isekai/shared';
import { createGameServer } from '../apps/server/src/server.js';

async function until(predicate: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 5000;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error(`Tempo esgotado: ${label}`);
    await delay(25);
  }
}

test('duas conexões reais: estado inicial, entrada, autoridade, saída e nova sessão', { timeout: 20000 }, async () => {
  const server = createGameServer({ reconnectSeconds: 0.25 });
  const rooms: Room<RegionState>[] = [];
  await server.listen(0, '127.0.0.1');
  const httpServer = server.transport.server;
  assert(httpServer);
  const address = httpServer.address();
  assert(address && typeof address !== 'string');
  const endpoint = `http://127.0.0.1:${address.port}`;
  async function join(nickname: string, extra = {}) {
    const room = await new Client(endpoint).joinOrCreate<RegionState>(ROOM_NAME, { nickname, ...extra });
    room.reconnection.enabled = false;
    rooms.push(room);
    return room;
  }
  try {
    const first = await join('Visitante A', { x: 99999, z: 99999, slot: 7, sessionId: 'forjado' });
    await until(() => first.state?.visitors?.size === 1, 'primeiro estado');
    const second = await join('Visitante B');
    await until(() => first.state.visitors.size === 2 && second.state?.visitors?.size === 2, 'entrada e snapshot do segundo');
    assert.equal(first.roomId, second.roomId);
    assert.notEqual(first.sessionId, second.sessionId);
    assert.deepEqual(first.state.toJSON(), second.state.toJSON());
    assert.notEqual(first.sessionId, 'forjado');
    assert.equal(first.state.visitors.get(first.sessionId)?.x, -2);
    assert.equal(first.state.visitors.get(first.sessionId)?.slot, 0);
    assert.notEqual(first.state.visitors.get(first.sessionId)?.x, first.state.visitors.get(second.sessionId)?.x);

    await second.leave();
    await until(() => first.state.visitors.size === 1, 'remoção após saída');
    assert.equal(first.state.visitors.has(second.sessionId), false);
    const third = await join('Visitante C');
    await until(() => first.state.visitors.size === 2 && third.state?.visitors?.size === 2, 'nova entrada');
    assert.notEqual(third.sessionId, second.sessionId);
    assert.equal(third.state.visitors.get(third.sessionId)?.slot, 1, 'reutiliza posição livre sem sobrepor');

    // Fechamento abrupto do socket, sem mensagem de saída consentida.
    third.connection.close();
    await until(() => first.state.visitors.size === 1, 'remoção após perda de conexão');
    await assert.rejects(() => join('<script>'), /apelido/i);
    assert.equal(first.state.visitors.size, 1);
    console.info('PASSOU: mesmo roomId, sessionIds distintos, estados iguais, posições do servidor, saída, nova entrada, queda e apelido inválido.');
  } finally {
    await Promise.allSettled(rooms.map(room => room.leave()));
    await server.gracefullyShutdown(false);
  }
});
