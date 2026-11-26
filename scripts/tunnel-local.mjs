import { createInterface } from 'node:readline';
import { fork, spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const clientOut = path.join(root, 'artifacts', 'tunnel', 'client');
mkdirSync(clientOut, { recursive: true });

function parseArgs(argv) {
  let port = Number(process.env.PORT ?? 2567);
  let useCloudflared = true;
  const origins = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--no-cloudflared') { useCloudflared = false; continue; }
    if (arg === '--port') { port = Number(argv[++i]); continue; }
    if (arg === '--origin') { origins.push(...String(argv[++i] ?? '').split(',')); continue; }
    throw new Error(`Argumento desconhecido: ${arg}`);
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Porta inválida para o túnel.');
  if (process.env.TUNNEL_ORIGIN) origins.push(...process.env.TUNNEL_ORIGIN.split(','));
  return { port, useCloudflared, origins: normalizeOrigins(origins) };
}

function normalizeOrigins(rawList) {
  const valid = [];
  for (const raw of rawList) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(`Origem inválida: ${trimmed}`);
    if (!valid.includes(parsed.origin)) valid.push(parsed.origin);
  }
  return valid;
}

async function ensurePortFree(port) {
  await new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', () => reject(new Error(`Porta ${port} ocupada. Feche a instância existente antes de iniciar o modo túnel.`)));
    probe.listen(port, '127.0.0.1', () => probe.close(resolve));
  });
}

async function runBuildStep(args, env = {}) {
  await new Promise((resolve, reject) => {
    const p = spawn(process.execPath, args, {
      cwd: root,
      env: { ...process.env, ...env },
      windowsHide: true,
      stdio: 'inherit',
    });
    p.once('error', reject);
    p.once('exit', code => code === 0 ? resolve() : reject(new Error(`Etapa falhou (código ${code}): ${args.join(' ')}`)));
  });
}

let serverChild;
let tunnelChild;
let closing = false;
let currentOrigins = [];

async function stopServer() {
  if (!serverChild) return;
  const child = serverChild;
  serverChild = undefined;
  if (child.exitCode === null) {
    await new Promise(resolve => {
      const timer = setTimeout(() => { child.kill(); resolve(); }, 8000);
      child.once('exit', () => { clearTimeout(timer); resolve(); });
      if (child.connected) child.send({ type: 'm06-stop' });
      else { clearTimeout(timer); resolve(); }
    });
  }
}

async function startServer(port, origins) {
  await stopServer();
  currentOrigins = [...origins];
  const child = fork(path.join(root, 'apps/server/dist/index.js'), [], {
    cwd: root,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      ALLOWED_ORIGINS: origins.join(','),
      RESTRICTED_MODE: process.env.RESTRICTED_MODE ?? 'false',
      CLIENT_DIST: clientOut,
      CLIENT_DEFAULT_PAGE: 'play.html',
    },
    windowsHide: true,
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  serverChild = child;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Servidor não respondeu em 10 s.')), 10000);
    child.once('error', err => { clearTimeout(timer); reject(err); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error(`Servidor encerrou ao iniciar (código ${code}).`)); });
    child.on('message', msg => {
      if (msg && typeof msg === 'object' && msg.type === 'm06-ready') {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

async function shutdown() {
  if (closing) return;
  closing = true;
  console.info('\nEncerrando túnel e servidor…');
  if (tunnelChild && tunnelChild.exitCode === null) tunnelChild.kill();
  await stopServer();
  process.exit(0);
}

const opts = parseArgs(process.argv.slice(2));
const localOrigin = `http://127.0.0.1:${opts.port}`;
await ensurePortFree(opts.port);

console.info('ISEKAI · Preparando build unificado para túnel (VITE_SERVER_URL=same-origin)…');
await runBuildStep(['node_modules/typescript/bin/tsc', '-p', 'packages/shared/tsconfig.json']);
await runBuildStep(['--import', 'tsx', 'scripts/content-build.ts']);
await runBuildStep(['node_modules/typescript/bin/tsc', '-p', 'apps/server/tsconfig.json']);
await runBuildStep(
  ['node_modules/vite/bin/vite.js', 'build', 'apps/client', '--config', 'apps/client/vite.config.ts', '--outDir', clientOut],
  { VITE_SERVER_URL: 'same-origin' },
);

const initialOrigins = [localOrigin, ...opts.origins.filter(o => o !== localOrigin)];
await startServer(opts.port, initialOrigins);

const hasCloudflared = opts.useCloudflared && !opts.origins.length && spawnSync('cloudflared', ['--version'], { windowsHide: true, stdio: 'ignore' }).status === 0;

if (hasCloudflared) {
  console.info(`Iniciando Cloudflare Quick Tunnel para ${localOrigin}…`);
  tunnelChild = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', localOrigin], {
    cwd: root,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let announced = false;
  const onOutput = chunk => {
    const text = String(chunk);
    const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (match && !announced) {
      announced = true;
      const tunnelOrigin = match[0];
      void startServer(opts.port, [localOrigin, tunnelOrigin]).then(() => {
        console.info('\n==============================================================');
        console.info(`Túnel ativo! Envie este link para seus amigos:\n  ${tunnelOrigin}/play.html`);
        console.info(`Painel local: ${localOrigin}/play.html`);
        console.info('Digite Q + Enter ou Ctrl+C para encerrar tudo.');
        console.info('==============================================================\n');
      }).catch(err => console.error('Erro ao atualizar origem do túnel:', err.message));
    } else if (!announced && /\b(ERR|error|failed)\b/i.test(text)) {
      process.stderr.write(text);
    }
  };
  tunnelChild.stdout.on('data', onOutput);
  tunnelChild.stderr.on('data', onOutput);
  tunnelChild.once('exit', code => {
    if (!closing) console.error(`cloudflared encerrou (código ${code}).`);
  });
} else {
  console.info('\n==============================================================');
  console.info(`Servidor unificado pronto em: ${localOrigin}/play.html`);
  if (opts.origins.length) {
    console.info(`Origens permitidas: ${initialOrigins.join(', ')}`);
    console.info(`Link esperado para amigos: ${opts.origins[0]}/play.html`);
  } else {
    console.info('Para abrir o túnel em outro terminal, use por exemplo:');
    console.info(`  cloudflared tunnel --url ${localOrigin}`);
    console.info(`  (se não tiver instalado: winget install Cloudflare.cloudflared)`);
    console.info(`  ou ngrok http ${opts.port}  /  tailscale serve ${opts.port}`);
    console.info('\nQuando o túnel mostrar a URL https://..., cole-a aqui e aperte Enter');
    console.info('para liberar o acesso dos seus amigos automaticamente.');
  }
  console.info('Digite Q + Enter ou Ctrl+C para encerrar.');
  console.info('==============================================================\n');
}

const rl = createInterface({ input: process.stdin });
rl.on('line', line => {
  const trimmed = line.trim();
  if (!trimmed) return;
  if (trimmed.toLowerCase() === 'q') { void shutdown(); return; }
  try {
    const added = normalizeOrigins(trimmed.split(','));
    if (!added.length) return;
    const merged = [...new Set([localOrigin, ...currentOrigins, ...added])];
    void startServer(opts.port, merged).then(() => {
      console.info(`Origem liberada! Link para seus amigos: ${added[0]}/play.html`);
    }).catch(err => console.error('Falha ao reiniciar servidor:', err.message));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
  }
});

process.once('SIGINT', () => { void shutdown(); });
process.once('SIGTERM', () => { void shutdown(); });
