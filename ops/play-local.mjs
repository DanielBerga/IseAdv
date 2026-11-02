import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import path from 'node:path';

// Alternativa ao painel nativo. Usa as mesmas ações fixas e o mesmo supervisor.
const root = path.resolve(import.meta.dirname, '..');
const worker = spawn(process.execPath, [path.join(root, 'ops/operator.mjs')], {
  cwd: root, windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'],
});
let closing = false;
const send = action => { if (!worker.stdin.destroyed) worker.stdin.write(JSON.stringify({ action }) + '\n'); };
console.log('ISEKAI ADVENTURES · Jogo local\nPreparando jogo…\nApós ficar pronto: http://127.0.0.1:5190\nA + Enter: abrir | R: reiniciar | P: parar | I: iniciar | Q: encerrar\nEncerrar esta janela perde o progresso provisório da sessão.');
createInterface({ input: worker.stdout }).on('line', line => {
  try {
    const event = JSON.parse(line);
    if (event.type === 'open') {
      // URL fixa emitida pelo supervisor; nunca executar texto recebido do jogador.
      if (event.message === 'http://127.0.0.1:5190') spawn('explorer.exe', [event.message], { windowsHide: true, stdio: 'ignore' }).on('error', error => console.error(error.message));
    } else if (event.type !== 'log' || /falh|error|encerr|validado/i.test(event.message)) console.log(event.message);
  } catch { console.log(line); }
});
const input = createInterface({ input: process.stdin });
input.on('line', line => {
  const action = { a: 'open', r: 'restart', p: 'stop', i: 'start', q: 'quit' }[line.trim().toLowerCase()];
  if (action === 'quit') closing = true;
  if (action) send(action); else console.log('Use A, R, P, I ou Q e Enter.');
});
input.on('close', () => { if (!closing) { closing = true; send('quit'); } });
process.once('SIGINT', () => { closing = true; send('quit'); });
process.once('SIGTERM', () => { closing = true; send('quit'); });
worker.on('error', error => { console.error(error.message); process.exitCode = 1; input.close(); });
worker.on('exit', code => { input.close(); process.exit(code ?? 1); });
send('start');
