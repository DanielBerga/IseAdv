import { defineServer, defineRoom, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ROOM_NAME, ADVENTURE_ROOM_NAME } from '@isekai/shared';
import { TechnicalRoom, AdventureRoom } from './TechnicalRoom.js';
import { loadConfig, type ServerConfig } from './config.js';

export function createGameServer(options: Partial<ServerConfig> = {}) {
  const config = { ...loadConfig({}), ...options };
  matchMaker.controller.getCorsHeaders = headers => {
    const origin = headers.get('origin') ?? '';
    return { 'Access-Control-Allow-Origin': config.allowedOrigins.includes(origin) ? origin : 'https://origin-not-allowed.invalid', Vary: 'Origin' };
  };
  const upgrades = new Map<string, { start: number; count: number }>();
  return defineServer({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({
      pingInterval: 3000, pingMaxRetries: 2, maxPayload: 4096,
      beforeUpgrade(request, context) {
        const origin = request.headers.get('origin');
        if ((origin && !config.allowedOrigins.includes(origin)) || (!origin && config.restricted)) return new Response('Origem não permitida', { status: 403 });
        const now = performance.now();
        for (const [ip, rate] of upgrades) if (now - rate.start > 10000) upgrades.delete(ip);
        const ip = context.ip ?? 'unknown';
        let rate = upgrades.get(ip);
        if (!rate || now - rate.start > 1000) { rate = { start: now, count: 0 }; upgrades.set(ip, rate); }
        if (++rate.count > 60 || upgrades.size > 256) return new Response('Muitas tentativas', { status: 429 });
      },
    }),
    rooms: {
      [ROOM_NAME]: defineRoom(TechnicalRoom, { reconnectSeconds: config.reconnectSeconds, inputTimeoutMs: config.inputTimeoutMs, accessKey: config.accessKey }),
      [ADVENTURE_ROOM_NAME]: defineRoom(AdventureRoom, { reconnectSeconds: config.reconnectSeconds, inputTimeoutMs: config.inputTimeoutMs, accessKey: config.accessKey }),
    },
  });
}
