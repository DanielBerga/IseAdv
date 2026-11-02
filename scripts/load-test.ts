import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { Client, type Room } from '@colyseus/sdk';
import { ROOM_NAME, type RegionState } from '@isekai/shared';
import { createGameServer } from '../apps/server/src/server.js';
import { summarize } from '../apps/client/src/metrics.ts';

const durationMs = Number(process.env.LOAD_DURATION_MS ?? 10000);
if (!Number.isFinite(durationMs) || durationMs < 3000 || durationMs > 1200000) throw new Error('LOAD_DURATION_MS deve ficar entre 3000 e 1200000.');
const counts = (process.env.LOAD_COUNTS ?? '10,20,30').split(',').map(Number);
if (!counts.length || counts.some(count => ![10, 20, 30].includes(count))) throw new Error('LOAD_COUNTS aceita 10,20,30.');
const label = process.env.LOAD_LABEL;
if (label && !/^[a-z0-9-]{1,50}$/.test(label)) throw new Error('LOAD_LABEL inválido.');
const external = process.env.LOAD_SERVER_URL;
const server = external ? undefined : createGameServer({ reconnectSeconds: 0.5 });
let endpoint = external ?? '';
if (server) {
  await server.listen(0, '127.0.0.1');
  const address = server.transport.server!.address(); assert(address && typeof address !== 'string');
  endpoint = `http://127.0.0.1:${address.port}`;
}
const results: unknown[] = [];
try {
  for (const count of counts) {
    const rooms: Room<RegionState>[] = [];
    const timers: ReturnType<typeof setInterval>[] = [];
    const rtts: number[] = [];
    let timeouts = 0;
    let disconnects = 0, finishing = false;
    const memorySamples: unknown[] = [];
    const paths = new Map<string, { x: number; z: number; distance: number; updates: number }>();
    const eventLoop = monitorEventLoopDelay({ resolution: 10 });
    const memoryBefore = process.memoryUsage();
    let roomId = '';
    try {
      for (let index = 0; index < count; index++) {
        const client = new Client(endpoint);
        const room = index === 0
          ? await client.create<RegionState>(ROOM_NAME, { nickname: `Carga ${index}` })
          : await client.joinById<RegionState>(roomId, { nickname: `Carga ${index}` });
        roomId = room.roomId; room.reconnection.enabled = false;
        room.onMessage('notice', () => {});
        room.onLeave(() => { if (!finishing) disconnects++; });
        rooms.push(room);
      }
      await delay(300);
      assert(rooms.every(room => room.state.visitors.size === count), 'todos receberam a população correta');
      const initial = rooms.map(room => ({ x: room.state.visitors.get(room.sessionId)!.x, z: room.state.visitors.get(room.sessionId)!.z }));
      for (const [index, room] of rooms.entries()) {
        paths.set(room.sessionId, { ...initial[index]!, distance: 0, updates: 0 });
        room.onStateChange(state => {
          const own = state.visitors.get(room.sessionId), path = paths.get(room.sessionId)!;
          if (!own) return;
          const distance = Math.hypot(own.x - path.x, own.z - path.z);
          path.distance += distance; path.x = own.x; path.z = own.z;
          if (distance > 0) path.updates++;
        });
      }
      const start = performance.now();
      const cpuStart = process.cpuUsage();
      const startedAt = new Date().toISOString();
      timers.push(setInterval(() => {
        const { fps: _reciprocal, ...latency } = summarize(rtts);
        memorySamples.push({ elapsedMs: performance.now() - start, memory: process.memoryUsage(), rtt: latency, disconnects, pingTimeouts: timeouts });
        if (label) void writeFile(new URL(`../docs/metrics/m06/${label}-progress.json`, import.meta.url), JSON.stringify({ startedAt, requestedMovementMs: durationMs, clients: count, memoryScope: 'Harness SDKs, não servidor', memorySamples }, null, 2));
      }, 10000));
      eventLoop.enable();
      for (const [index, room] of rooms.entries()) {
        let seq = 0, nonce = 0;
        const pending = new Map<number, number>();
        room.onMessage<number>('pong', id => {
          const sent = pending.get(id);
          if (sent !== undefined) { rtts.push(performance.now() - sent); pending.delete(id); }
        });
        timers.push(setInterval(() => {
          const phase = Math.floor((performance.now() - start) / 1500) + index;
          room.send('move', { seq: seq++, x: Math.cos(phase), z: Math.sin(phase) });
        }, 50));
        timers.push(setInterval(() => {
          const now = performance.now();
          for (const [id, sent] of pending) if (now - sent > 2000) { timeouts++; pending.delete(id); }
          const id = nonce++; pending.set(id, now); room.send('ping', id);
        }, 500));
      }
      await delay(durationMs);
      timers.forEach(clearInterval);
      // Para intenções e aguarda um patch final antes de comparar snapshots.
      rooms.forEach(room => room.send('move', { seq: 100000, x: 0, z: 0 }));
      await delay(400);
      const elapsedMs = performance.now() - start;
      const cpu = process.cpuUsage(cpuStart);
      const snapshots = rooms.map(room => JSON.stringify(room.state.toJSON()));
      assert(snapshots.every(value => value === snapshots[0]), 'snapshots canônicos convergem');
      assert(rooms.some((room, index) => Math.hypot(room.state.visitors.get(room.sessionId)!.x - initial[index]!.x, room.state.visitors.get(room.sessionId)!.z - initial[index]!.z) > 0.5), 'houve movimento real');
      assert([...paths.values()].every(path => path.distance > 0.5), 'todos os SDKs tiveram movimento canônico real');
      const latency = summarize(rtts);
      const result = {
        clients: count, roomId, startedAt, requestedMovementMs: durationMs, durationMs: elapsedMs, rtt: { samples: latency.samples, meanMs: latency.meanMs, p95Ms: latency.p95Ms, p99Ms: latency.p99Ms }, pingTimeouts: timeouts, unexpectedDisconnects: disconnects, memorySamples,
        canonicalSnapshotsEqual: true, canonicalPaths: [...paths].map(([sessionId, path]) => ({ sessionId, ...path })), memoryBefore, memoryAfter: process.memoryUsage(),
        eventLoopMs: { mean: eventLoop.mean / 1e6, p95: eventLoop.percentile(95) / 1e6, max: eventLoop.max / 1e6 },
        cpuMs: { user: cpu.user / 1000, system: cpu.system / 1000 },
        scope: server ? 'Processo combinado: servidor + SDKs bots no mesmo processo. Sem renderização. Não é FPS nem memória isolada do servidor.' : 'SDKs bots neste processo; servidor separado em LOAD_SERVER_URL. Sem renderização.',
      };
      results.push(result);
      console.info(`Carga ${count}: RTT médio ${result.rtt.meanMs.toFixed(2)} ms / p95 ${result.rtt.p95Ms.toFixed(2)} ms; snapshots iguais; ${elapsedMs.toFixed(0)} ms.`);
      if (count === 30) {
        await assert.rejects(() => new Client(endpoint).joinById(roomId, { nickname: 'Sala cheia' }));
      }
    } finally {
      finishing = true;
      timers.forEach(clearInterval); eventLoop.disable();
      await Promise.allSettled(rooms.map(room => room.leave()));
      await delay(150);
    }
  }
} finally { await server?.gracefullyShutdown(false); }
const report = { capturedAt: new Date().toISOString(), node: process.version, platform: process.platform, endpoint: external ? 'LOAD_SERVER_URL configurado' : 'loopback, porta dinâmica', results };
const directory = new URL('../docs/metrics/', import.meta.url);
await mkdir(directory, { recursive: true });
const filename = label ? `m06/${label}.json` : external ? 'protocol-load-separated.json' : 'protocol-load.json';
await mkdir(new URL('m06/', directory), { recursive: true });
await writeFile(new URL(filename, directory), JSON.stringify(report, null, 2) + '\n');
console.info(`Relatório salvo em docs/metrics/${filename}`);
