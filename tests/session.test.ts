import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Client, type Room } from '@colyseus/sdk';
import { CHAT, ROOM_NAME, type ChatMessage, type RegionState } from '@isekai/shared';
import { createGameServer } from '../apps/server/src/server.js';

test('chat isolado, limites, reconexão sem duplicação e expiração', { timeout: 15000 }, async () => {
  const server = createGameServer({ reconnectSeconds: 0.7 });
  await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  const client = new Client(`http://127.0.0.1:${address.port}`);
  const rooms: Room<RegionState>[] = [];
  async function join(name: string, separate = false) {
    const room = separate ? await client.create<RegionState>(ROOM_NAME, { nickname: name }) : await client.joinOrCreate<RegionState>(ROOM_NAME, { nickname: name, reconnectSeconds: 999 });
    room.reconnection.enabled = false; rooms.push(room);
    room.onMessage('notice', () => {});
    return room;
  }
  try {
    const a = await join('Chat A');
    const b = await join('Chat B');
    const isolated = await join('Outra sala', true);
    const received: ChatMessage[] = [], other: ChatMessage[] = [];
    a.onMessage<ChatMessage>('chat', message => received.push(message));
    b.onMessage('chat', () => {});
    isolated.onMessage<ChatMessage>('chat', message => other.push(message));
    await delay(150);
    assert(Math.abs(a.state.reconnectSeconds - 0.7) < 1e-6, 'cliente não amplia janela reservada');
    assert.equal(a.roomId, b.roomId); assert.notEqual(a.roomId, isolated.roomId);
    b.send('chat', '<b>texto inerte</b>');
    for (let i = 0; i < 8; i++) b.send('chat', `rajada ${i}`);
    a.send('chat', 'x'.repeat(CHAT.maxLength + 1));
    await delay(200);
    assert.equal(received.length, CHAT.maxMessages);
    assert.equal(received[0]?.text, '<b>texto inerte</b>');
    assert.equal(other.length, 0, 'não recebe chat de outra sala');
    assert(received.every(message => message.nickname === 'Chat B'));

    b.send('move', { seq: 1, x: 1, z: 0 });
    await delay(100);
    const token = b.reconnectionToken;
    b.connection.close();
    await delay(180);
    const dropped = a.state.visitors.get(b.sessionId)!;
    assert(dropped); assert.equal(dropped.connected, false);
    const frozenX = dropped.x;
    const restored = await client.reconnect<RegionState>(token);
    restored.reconnection.enabled = false; rooms.push(restored);
    restored.onMessage('chat', () => {}); restored.onMessage('notice', () => {});
    await delay(200);
    assert.equal(restored.sessionId, b.sessionId);
    assert.equal(a.state.visitors.size, 2);
    assert.equal(a.state.visitors.get(b.sessionId)?.connected, true);
    assert.equal(a.state.visitors.get(b.sessionId)?.x, frozenX, 'sem movimento fantasma após reconectar');
    const expiringToken = restored.reconnectionToken;
    restored.connection.close();
    await delay(1100);
    assert.equal(a.state.visitors.has(b.sessionId), false);
    await assert.rejects(() => client.reconnect(expiringToken));
  } finally {
    await Promise.allSettled(rooms.map(room => room.leave()));
    await server.gracefullyShutdown(false);
  }
});
