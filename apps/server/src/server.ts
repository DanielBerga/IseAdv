import { timingSafeEqual } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { createEndpoint, createRouter, defineServer, defineRoom, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ROOM_NAME, ADVENTURE_ROOM_NAME, CONTINENT_ROOM_NAME } from '@isekai/shared';
import { TechnicalRoom, AdventureRoom, ContinentRoom } from './TechnicalRoom.js';
import { loadConfig, type ServerConfig } from './config.js';
import { AccountError, ProfileStore } from './profile-store.js';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.woff2': 'font/woff2',
};

function createStaticHandler(clientDist: string, defaultPage: 'index.html' | 'play.html') {
  const root = resolve(clientDist);
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.end('Method Not Allowed');
      return;
    }
    let pathname: string;
    try {
      const rawPath = (req.url ?? '/').split('?')[0] || '/';
      pathname = decodeURIComponent(rawPath);
    } catch {
      res.statusCode = 400;
      res.end('Bad Request');
      return;
    }
    const rel = pathname === '/' ? defaultPage : pathname.replace(/^\/+/, '');
    const target = resolve(root, rel);
    if (target !== root && !target.startsWith(root + sep)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
    try {
      const info = await stat(target);
      if (!info.isFile()) {
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }
      const ext = extname(target).toLowerCase();
      res.statusCode = 200;
      res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
      res.setHeader('Cache-Control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(await readFile(target));
    } catch {
      res.statusCode = 404;
      res.end('Not Found');
    }
  };
}

function allowRate(buckets: Map<string, { start: number; count: number }>, key: string, maxPerSecond: number): boolean {
  const now = performance.now();
  for (const [k, rate] of buckets) if (now - rate.start > 10000) buckets.delete(k);
  let rate = buckets.get(key);
  if (!rate || now - rate.start > 1000) { rate = { start: now, count: 0 }; buckets.set(key, rate); }
  return ++rate.count <= maxPerSecond && buckets.size <= 256;
}

export function createGameServer(options: Partial<ServerConfig> = {}) {
  const config = { ...loadConfig({}), ...options };
  const profileStore = new ProfileStore(config.profileStorePath);
  matchMaker.controller.getCorsHeaders = headers => {
    const origin = headers.get('origin') ?? '';
    return {
      'Access-Control-Allow-Origin': config.allowedOrigins.includes(origin) ? origin : 'https://origin-not-allowed.invalid',
      'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Access-Key, X-Profile-Token',
      Vary: 'Origin',
    };
  };
  const upgrades = new Map<string, { start: number; count: number }>();
  const authRates = new Map<string, { start: number; count: number }>();

  function guardAuthHttp(headers: Headers | undefined, bodyAccessKey?: unknown): Response | undefined {
    const h = headers ?? new Headers();
    const origin = h.get('origin');
    if ((origin && !config.allowedOrigins.includes(origin)) || (!origin && config.restricted)) {
      return Response.json({ error: 'Origem não permitida.' }, { status: 403 });
    }
    if (!allowRate(authRates, origin || 'direct', 60)) {
      return Response.json({ error: 'Muitas tentativas.' }, { status: 429 });
    }
    if (config.accessKey) {
      const supplied = typeof bodyAccessKey === 'string' && bodyAccessKey ? bodyAccessKey : h.get('x-access-key') ?? '';
      const expected = Buffer.from(config.accessKey);
      const actual = Buffer.from(supplied);
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
        return Response.json({ error: 'Chave de acesso inválida.' }, { status: 403 });
      }
    }
    return undefined;
  }

  function runAuth(headers: Headers | undefined, accessKey: unknown, task: () => unknown): Response {
    const blocked = guardAuthHttp(headers, accessKey);
    if (blocked) return blocked;
    try { return Response.json(task(), { status: 200 }); }
    catch (error) {
      if (error instanceof AccountError) return Response.json({ error: error.message }, { status: error.status });
      return Response.json({ error: 'Falha ao processar solicitação da conta.' }, { status: 500 });
    }
  }

  function readBearerToken(headers: Headers | undefined): string {
    const auth = headers?.get('authorization') ?? '';
    const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    return bearer || headers?.get('x-profile-token') || '';
  }

  const bodyObj = (raw: unknown): Record<string, unknown> => (raw && typeof raw === 'object' ? raw as Record<string, unknown> : {});

  const routes = createRouter({
    authRegister: createEndpoint('/auth/register', { method: 'POST', requireHeaders: true }, async ctx => {
      const body = bodyObj(ctx.body);
      return runAuth(ctx.headers, body.accessKey, () => profileStore.registerAccount({
        email: body.email,
        password: body.password,
        nickname: body.nickname,
        race: body.race,
        claimToken: body.claimToken,
      }));
    }),
    authLogin: createEndpoint('/auth/login', { method: 'POST', requireHeaders: true }, async ctx => {
      const body = bodyObj(ctx.body);
      return runAuth(ctx.headers, body.accessKey, () => profileStore.loginAccount({
        email: body.email,
        password: body.password,
      }));
    }),
    authMe: createEndpoint('/auth/me', { method: 'GET', requireHeaders: true }, async ctx => {
      return runAuth(ctx.headers, undefined, () => profileStore.getAccountByToken(readBearerToken(ctx.headers)));
    }),
    authCharactersCreate: createEndpoint('/auth/characters', { method: 'POST', requireHeaders: true }, async ctx => {
      const body = bodyObj(ctx.body);
      return runAuth(ctx.headers, body.accessKey, () => profileStore.createCharacter(readBearerToken(ctx.headers), body.nickname, body.race));
    }),
    authCharactersSelect: createEndpoint('/auth/characters/select', { method: 'POST', requireHeaders: true }, async ctx => {
      const body = bodyObj(ctx.body);
      return runAuth(ctx.headers, body.accessKey, () => profileStore.selectCharacter(readBearerToken(ctx.headers), body.characterId));
    }),
    authCharactersDelete: createEndpoint('/auth/characters/delete', { method: 'POST', requireHeaders: true }, async ctx => {
      const body = bodyObj(ctx.body);
      return runAuth(ctx.headers, body.accessKey, () => profileStore.deleteCharacter(readBearerToken(ctx.headers), body.characterId));
    }),
  });

  return defineServer({
    greet: false,
    gracefullyShutdown: false,
    routes,
    ...(config.clientDist ? {
      express(app) {
        const staticHandler = createStaticHandler(config.clientDist!, config.clientDefaultPage ?? 'index.html');
        app.get('/', (req: IncomingMessage, res: ServerResponse) => { void staticHandler(req, res); });
        app.use((req: IncomingMessage, res: ServerResponse) => { void staticHandler(req, res); });
      },
    } : {}),
    transport: new WebSocketTransport({
      pingInterval: 3000, pingMaxRetries: 2, maxPayload: 4096,
      beforeUpgrade(request, context) {
        const origin = request.headers.get('origin');
        if ((origin && !config.allowedOrigins.includes(origin)) || (!origin && config.restricted)) return new Response('Origem não permitida', { status: 403 });
        if (!allowRate(upgrades, context.ip ?? 'unknown', 60)) return new Response('Muitas tentativas', { status: 429 });
      },
    }),
    rooms: {
      [ROOM_NAME]: defineRoom(TechnicalRoom, { reconnectSeconds: config.reconnectSeconds, inputTimeoutMs: config.inputTimeoutMs, accessKey: config.accessKey, profileStore }),
      [ADVENTURE_ROOM_NAME]: defineRoom(AdventureRoom, { reconnectSeconds: config.reconnectSeconds, inputTimeoutMs: config.inputTimeoutMs, accessKey: config.accessKey, profileStore }),
      [CONTINENT_ROOM_NAME]: defineRoom(ContinentRoom, { reconnectSeconds: config.reconnectSeconds, inputTimeoutMs: config.inputTimeoutMs, accessKey: config.accessKey, profileStore }),
    },
  });
}
