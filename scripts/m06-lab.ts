import { fork } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { startLatencyRelay } from './lab/latency-relay.ts';

const metrics = new URL('../docs/metrics/m06/', import.meta.url);
await mkdir(metrics, { recursive: true });
const server = fork(fileURLToPath(new URL('../apps/server/dist/index.js', import.meta.url)), [], {
  env: { ...process.env, PORT: '3588', ALLOWED_ORIGINS: 'http://127.0.0.1:5180', RESTRICTED_MODE: 'false', ACCESS_KEY: '' },
  stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
});
server.stdout?.on('data', data => process.stdout.write(data));
server.stderr?.on('data', data => process.stderr.write(data));
const samples: unknown[] = [];
server.on('message', message => { samples.push({ at: new Date().toISOString(), sample: message }); });
const profileDefinitions = [0, 50, 100, 150, 250, 150].map((addedRttMs, index) => ({
  port: 3580 + index, addedRttMs, jitterPerDirectionMs: index === 5 ? 15 : 0, seed: 6006,
}));
const relays: Awaited<ReturnType<typeof startLatencyRelay>>[] = [];
let stopping = false;
let sampler: ReturnType<typeof setInterval> | undefined;
let persistence: ReturnType<typeof setInterval> | undefined;
const collector = createServer(async (request, response) => {
  const origin = request.headers.origin;
  if (origin && origin !== 'http://127.0.0.1:5180') { response.writeHead(403).end(); return; }
  response.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:5180');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (request.method === 'OPTIONS') { response.writeHead(204).end(); return; }
  if (request.method === 'POST' && request.url === '/stop') {
    response.writeHead(200).end('stopping own lab'); void stop(); return;
  }
  if (request.method === 'GET' && request.url === '/status') {
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify({ profiles: profileDefinitions, serverPid: server.pid, relays: relays.map(relay => relay.stats), latestServer: samples.at(-1) })); return;
  }
  if (request.method !== 'POST' || !/^\/recordings\/[a-z0-9-]{1,60}$/.test(request.url ?? '')) { response.writeHead(404).end(); return; }
  const buffers: Buffer[] = []; let size = 0;
  try {
    for await (const part of request) { size += part.length; if (size > 2 * 1024 * 1024) { response.writeHead(413).end(); return; } buffers.push(part); }
    const data = JSON.parse(Buffer.concat(buffers).toString());
    const name = request.url!.split('/').at(-1)!;
    await writeFile(new URL(`${name}.json`, metrics), JSON.stringify(data, null, 2) + '\n');
    response.writeHead(200).end('saved');
  } catch { response.writeHead(400).end('invalid JSON'); }
});
try {
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => finish(new Error('Servidor do laboratório não iniciou em 5 s')), 5000);
    const ready = (message: unknown) => { if (message && typeof message === 'object' && 'type' in message && message.type === 'm06-ready') finish(); };
    const exited = () => finish(new Error('Servidor do laboratório encerrou antes de iniciar'));
    const finish = (error?: Error) => { clearTimeout(timeout); server.off('message', ready); server.off('exit', exited); server.off('error', finish); error ? reject(error) : resolve(); };
    server.on('message', ready); server.once('exit', exited); server.once('error', finish);
  });
  for (const definition of profileDefinitions) relays.push(await startLatencyRelay(3588, definition, definition.port));
  await new Promise<void>((resolve, reject) => { collector.once('error', reject); collector.listen(3589, '127.0.0.1', resolve); });
  sampler = setInterval(() => { if (server.connected) server.send({ type: 'm06-memory' }); }, 5000);
  persistence = setInterval(() => { void writeFile(new URL('server-process.json', metrics), JSON.stringify({ scope: 'Processo do servidor compilado, separado do harness e relay', pid: server.pid, samples }, null, 2)); }, 10000);
  console.info('M0.6 lab local: servidor 3588; relays 3580–3585; coletor 3589. Sem publicação.');
  server.once('exit', () => { if (!stopping) { process.exitCode = 1; void stop(); } });
} catch (error) {
  console.error('Falha ao iniciar laboratório:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1; await stop();
}
async function stop() {
  if (stopping) return; stopping = true; clearInterval(sampler); clearInterval(persistence);
  await Promise.all(relays.map(relay => relay.close()));
  if (collector.listening) await new Promise<void>(resolve => collector.close(() => resolve()));
  await writeFile(new URL('relay-stats.json', metrics), JSON.stringify(relays.map(relay => ({ profile: relay.profile, stats: relay.stats })), null, 2));
  await writeFile(new URL('server-process.json', metrics), JSON.stringify({ scope: 'Processo do servidor compilado separado', pid: server.pid, samples }, null, 2));
  if (server.exitCode === null && server.signalCode === null) {
    if (server.connected) server.send({ type: 'm06-stop' });
    const fallback = setTimeout(() => server.kill('SIGTERM'), 5000);
    server.once('exit', () => clearTimeout(fallback));
  }
}
process.once('SIGINT', () => { void stop(); }); process.once('SIGTERM', () => { void stop(); });
