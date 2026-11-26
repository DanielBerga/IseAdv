import { createInterface } from 'node:readline';
import { spawn, fork } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdirSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { preview } from 'vite';

const root = process.cwd(), url = 'http://127.0.0.1:5190', out = path.join(root, 'artifacts/operator/client');
mkdirSync(path.dirname(out), { recursive: true });
let child, client, busy = false, closing = false, current = Promise.resolve(), online = false;
let selectedRegion = 'adventure';
const regionLabel = (r = selectedRegion) => r === 'technical' ? 'Área técnica (technical.scene)' : r === 'continent' ? 'Continente dos Ecos (continent.scene)' : 'Jardim do Eco (adventure.scene)';
const emit = (type, message, extra = {}) => process.stdout.write(JSON.stringify({
  type,
  message,
  busy,
  online,
  url,
  region: selectedRegion,
  regionName: regionLabel(selectedRegion),
  ...extra,
}) + '\n');

function log(text) {
  const line = String(text).trim();
  if (!line) return;
  appendFileSync(path.join(root, 'artifacts/operator/operation.log'), new Date().toISOString() + ' ' + line + '\n');
  emit('log', line.slice(-2200));
}

async function run(args, env = {}, capture = false) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    const p = spawn(process.execPath, args, { cwd: root, env: { ...process.env, ...env }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', d => {
      const s = String(d);
      if (capture) stdout += s;
      else log(s);
    });
    p.stderr.on('data', log);
    p.once('error', reject);
    p.once('exit', code => code === 0 ? resolve(stdout) : reject(Error('Operação falhou. Veja o log acima (código ' + code + ').')));
  });
}

async function free(port) {
  await new Promise((res, rej) => {
    const s = createServer();
    s.once('error', () => rej(Error('Porta ' + port + ' ocupada. A instância preexistente foi preservada; feche-a no terminal correspondente ou use o jogo já aberto.')));
    s.listen(port, '127.0.0.1', () => s.close(res));
  });
}

async function stop() {
  online = false;
  emit('status', 'Encerrando somente o jogo deste painel…');
  if (client) {
    const c = client;
    client = undefined;
    await new Promise(res => c.httpServer.close(res));
  }
  if (child) {
    const c = child;
    child = undefined;
    if (c.exitCode === null) {
      await new Promise((res, rej) => {
        const t = setTimeout(() => rej(Error('Servidor próprio ainda encerrando; não foi encerrado à força.')), 12000);
        c.once('exit', () => { clearTimeout(t); res(); });
        if (c.connected) c.send({ type: 'm06-stop' });
        else res();
      });
    }
  }
  emit('status', 'Jogo parado. Nenhum processo preexistente foi encerrado.');
}

async function start() {
  if (online) { emit('status', 'Jogo já está pronto.'); return; }
  await free(2577);
  await free(5190);
  emit('status', 'Validando conteúdo e preparando o jogo…');
  await run(['node_modules/typescript/bin/tsc', '-p', 'packages/shared/tsconfig.json']);
  await run(['--import', 'tsx', 'scripts/content-build.ts']);
  await run(['node_modules/typescript/bin/tsc', '-p', 'apps/server/tsconfig.json']);
  await run(['node_modules/vite/bin/vite.js', 'build', 'apps/client', '--config', 'apps/client/vite.config.ts', '--outDir', out], { VITE_SERVER_URL: 'http://127.0.0.1:2577' });
  if (closing) return;
  child = fork(path.join(root, 'apps/server/dist/index.js'), [], {
    cwd: root,
    env: { ...process.env, HOST: '127.0.0.1', PORT: '2577', ALLOWED_ORIGINS: url, RESTRICTED_MODE: 'false', ACCESS_KEY: '' },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  child.stdout.on('data', log);
  child.stderr.on('data', log);
  child.on('exit', () => { online = false; emit('status', 'Servidor próprio encerrado.'); });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(Error('Servidor não confirmou início em 10 segundos.')), 10000);
    child.once('error', rej);
    child.once('exit', () => { clearTimeout(t); rej(Error('Servidor encerrou durante início.')); });
    child.on('message', m => { if (m?.type === 'm06-ready') { clearTimeout(t); res(); } });
  });
  try {
    client = await preview({ root: path.join(root, 'apps/client'), configFile: path.join(root, 'apps/client/vite.config.ts'), build: { outDir: out }, preview: { host: '127.0.0.1', port: 5190, strictPort: true } });
    const page = await fetch(url), server = await fetch('http://127.0.0.1:2577');
    if (!page.ok || server.status >= 500) throw Error('Healthcheck local falhou.');
    online = true;
    emit('status', 'Jogo pronto em ' + url + ' · Região ativa: ' + regionLabel());
  } catch (e) {
    await stop();
    throw e;
  }
}

async function runWorldAuthoring(cmd, opts = {}) {
  const cleanId = value => String(value ?? '').trim().replace(/^isekai:/, '');
  const cleanCoord = (value, axis) => {
    const normalized = String(value ?? '').trim().replace(',', '.');
    if (!normalized || !Number.isFinite(Number(normalized))) throw Error(`Informe uma coordenada ${axis} válida em metros.`);
    return normalized;
  };
  const args = ['--import', 'tsx', 'scripts/world-cli.ts', cmd, '--region', selectedRegion, '--json'];
  let targetId = '';
  if (cmd === 'edit') {
    if (opts.fromSource) args.push('--from-source');
    if (opts.noOpen) args.push('--no-open');
  } else if (cmd === 'add') {
    const kind = String(opts.kind ?? '').trim();
    if (!kind) throw Error('Escolha o tipo do objeto.');
    args.push(kind, cleanCoord(opts.x, 'X'), cleanCoord(opts.z, 'Z'));
  } else if (cmd === 'duplicate') {
    targetId = cleanId(opts.targetId);
    if (!targetId) throw Error('Informe o ID do objeto para duplicar.');
    args.push(targetId, cleanCoord(opts.x, 'X'), cleanCoord(opts.z, 'Z'));
  } else if (cmd === 'remove') {
    targetId = cleanId(opts.targetId);
    if (!targetId) throw Error('Informe o ID do objeto para remover.');
    args.push(targetId);
  }
  const raw = await run(args, {}, true);
  const parsed = JSON.parse(raw).result;
  if (Array.isArray(parsed.changes) && parsed.changes.length) {
    log(`[${regionLabel()}] Resumo de alterações (${parsed.changes.length}):\n` + parsed.changes.join('\n\n'));
  } else {
    log(JSON.stringify(parsed));
  }
  if (cmd === 'edit') {
    return `Cena ${parsed.scene} pronta para ${regionLabel()}. Edite as raízes isekai:<id> e salve com Ctrl+S.`;
  }
  if (cmd === 'preview') {
    return parsed.noOp
      ? `Conferência (${regionLabel()}): sem alterações pendentes na cena (no-op).`
      : `Conferência (${regionLabel()}): ${parsed.changes.length} alteração(ões) válida(s) pronta(s) para aplicar. Veja o log.`;
  }
  if (cmd === 'apply') {
    return parsed.changes?.length
      ? `Alterações aplicadas em ${regionLabel()} (${parsed.changes.length} item(ns), transação ${parsed.transaction.slice(0, 8)}). Clique em "Reiniciar jogo" para carregar.`
      : `Aplicação (${regionLabel()}): nenhuma escrita na fonte (no-op).`;
  }
  const tx = String(parsed.transaction ?? '').slice(0, 8);
  const createdId = parsed.changes?.map(l => /^ADICIONAR (?:visual|colisor) ([^:]+):/.exec(l)?.[1]).find(Boolean);
  if (cmd === 'add') {
    return `Objeto ${createdId ?? opts.kind} adicionado em ${regionLabel()} e cena atualizada (transação ${tx}).${online ? ' Clique em "Reiniciar jogo" para carregar.' : ''}`;
  }
  if (cmd === 'duplicate') {
    return `Objeto ${targetId} duplicado como ${createdId ?? 'cópia'} em ${regionLabel()} e cena atualizada (transação ${tx}).${online ? ' Clique em "Reiniciar jogo" para carregar.' : ''}`;
  }
  if (cmd === 'remove') {
    return `Objeto ${targetId} removido de ${regionLabel()} e cena atualizada (transação ${tx}).${online ? ' Clique em "Reiniciar jogo" para carregar.' : ''}`;
  }
  if (cmd === 'undo') {
    let regenNote = 'Se o Editor estiver fechado, clique em "Abrir no Editor" ou use --from-source.';
    try {
      await run(['--import', 'tsx', 'scripts/world-cli.ts', 'edit', '--region', selectedRegion, '--from-source', '--no-open', '--json'], {}, true);
      regenNote = `Cena ${selectedRegion}.scene também foi sincronizada com o JSON restaurado.`;
    } catch {
      // Se o Editor estiver aberto, preserva a cena aberta e mantém o JSON revertido.
    }
    return `Última aplicação revertida em ${regionLabel()} (transação ${String(parsed.transaction).slice(0, 8)}). ${regenNote}`;
  }
  return 'Operação concluída.';
}

async function action(name, opts = {}) {
  if (name === 'quit') {
    closing = true;
    await current.catch(() => {});
    await stop();
    emit('closed', 'Painel e processos próprios encerrados.');
    process.exit(0);
  }
  if (busy) { emit('error', 'Outra operação está em andamento. Aguarde o resultado.'); return; }
  if (opts.region === 'technical' || opts.region === 'adventure' || opts.region === 'continent') selectedRegion = opts.region;
  if (name === 'select-adventure' || name === 'select-technical' || name === 'select-continent') {
    selectedRegion = name === 'select-technical' ? 'technical' : name === 'select-continent' ? 'continent' : 'adventure';
    log(`Região ativa alterada para ${regionLabel()}.`);
    emit('state', (online ? 'Jogo pronto · ' + url : 'Jogo parado') + ' · Região: ' + regionLabel());
    return;
  }
  if (name === 'select-region') {
    if (opts.region !== 'technical' && opts.region !== 'adventure' && opts.region !== 'continent') {
      emit('error', 'Região inválida. Escolha technical, adventure ou continent.');
      return;
    }
    selectedRegion = opts.region;
    log(`Região ativa alterada para ${regionLabel()}.`);
    emit('state', (online ? 'Jogo pronto · ' + url : 'Jogo parado') + ' · Região: ' + regionLabel());
    return;
  }
  busy = true;
  emit('status', 'Executando: ' + name + ' (' + regionLabel() + ')');
  current = (async () => {
    let failure, customState;
    try {
      if (name === 'start') await start();
      else if (name === 'restart') {
        log('Reiniciando instância do painel: sessões conectadas e progresso temporário em memória serão reiniciados.');
        await stop();
        await start();
        customState = 'Jogo reiniciado · ' + url + ' (sessões/progresso temporário reiniciados)';
      } else if (name === 'stop') await stop();
      else if (name === 'open') {
        if (!online) throw Error('Inicie o jogo primeiro.');
        if (!(await fetch(url)).ok) throw Error('Jogo não respondeu ao healthcheck.');
        const targetUrl = selectedRegion === 'technical' ? `${url}/?region=technical` : selectedRegion === 'continent' ? `${url}/play.html` : url;
        emit('open', targetUrl);
      } else if (['edit', 'apply', 'preview', 'undo', 'add', 'duplicate', 'remove'].includes(name)) {
        customState = await runWorldAuthoring(name, opts);
        emit('status', customState);
      } else throw Error('Ação desconhecida.');
    } catch (e) {
      failure = e.message;
      if ((name === 'start' || name === 'restart') && (child || client)) await stop().catch(error => log(error.message));
      emit('error', e.message);
      log(e.stack ?? e.message);
    } finally {
      busy = false;
      emit(failure ? 'error' : 'state', failure ?? customState ?? (online ? 'Jogo pronto · ' + url + ' · ' + regionLabel() : 'Jogo parado · ' + regionLabel()));
    }
  })();
  await current;
}

const input = createInterface({ input: process.stdin });
input.on('line', line => {
  try {
    const value = JSON.parse(line);
    void action(value.action, value);
  } catch {
    emit('error', 'Comando do painel inválido.');
  }
});
input.on('close', () => { if (!closing) void action('quit'); });
process.once('SIGINT', () => void action('quit'));
process.once('SIGTERM', () => void action('quit'));
emit('status', 'Pronto. Este painel usa somente 127.0.0.1; fechar para o jogo deste painel.');
