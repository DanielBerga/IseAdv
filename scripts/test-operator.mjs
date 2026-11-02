import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createServer } from 'node:http';
import { writeFileSync } from 'node:fs';
import { once } from 'node:events';

// Executar isoladamente, com as portas próprias livres; nunca encerrar instâncias alheias.
const sentinel = createServer((_, res) => res.end('instancia-preservada'));
await new Promise((resolve, reject) => { sentinel.once('error', reject); sentinel.listen(2577, '127.0.0.1', resolve); });
const worker = spawn(process.execPath, ['ops/operator.mjs'], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
const events = [], waiting = new Set();
createInterface({ input: worker.stdout }).on('line', line => {
  const event = JSON.parse(line); events.push({ at: new Date().toISOString(), ...event });
  for (const waiter of waiting) if (waiter.predicate(event)) { clearTimeout(waiter.timer); waiting.delete(waiter); waiter.resolve(event); }
});
const wait = (predicate, ms = 60000) => new Promise((resolve, reject) => {
  const waiter = { predicate, resolve, timer: setTimeout(() => { waiting.delete(waiter); reject(Error('Tempo limite de teste do supervisor')); }, ms) }; waiting.add(waiter);
});
const send = (action, extra = {}) => worker.stdin.write(JSON.stringify({ action, ...extra }) + '\n');
async function request(action, predicate, extra = {}) { const result = wait(predicate); send(action, extra); return result; }
let passed = false;
try {
  await wait(e => e.message.startsWith('Pronto.') && e.region === 'adventure');
  await request('open', e => e.type === 'error' && e.message.includes('Inicie'));
  await request('start', e => !e.busy && e.type === 'error' && e.message.includes('2577 ocupada'));
  assert.equal(await (await fetch('http://127.0.0.1:2577')).text(), 'instancia-preservada');
  await new Promise(resolve => sentinel.close(resolve));
  await request('select-technical', e => e.type === 'state' && e.region === 'technical');
  await request('preview', e => !e.busy && e.type === 'state' && e.region === 'technical' && e.message.includes('Conferência'));
  await request('select-adventure', e => e.type === 'state' && e.region === 'adventure');
  await request('preview', e => !e.busy && e.type === 'state' && e.region === 'adventure' && e.message.includes('Conferência'));
  const online = wait(e => e.type === 'state' && e.online);
  const busy = wait(e => e.type === 'error' && e.message.includes('andamento'));
  send('start'); send('restart'); await busy; await online;
  assert((await fetch('http://127.0.0.1:5190')).ok);
  await request('open', e => e.type === 'open' && e.message === 'http://127.0.0.1:5190');
  await request('select-technical', e => e.type === 'state' && e.region === 'technical');
  await request('open', e => e.type === 'open' && e.message === 'http://127.0.0.1:5190/?region=technical');
  await request('select-adventure', e => e.type === 'state' && e.region === 'adventure');
  await request('restart', e => e.type === 'state' && e.online && e.message.includes('progresso temporário'));
  await request('stop', e => e.type === 'state' && !e.online);
  for (const port of [2577, 5190]) await assert.rejects(fetch('http://127.0.0.1:' + port));
  passed = true;
} finally {
  if (sentinel.listening) await new Promise(resolve => sentinel.close(resolve));
  const exited = once(worker, 'exit'); send('quit'); const [code] = await exited;
  assert.equal(code, 0);
  writeFileSync('docs/metrics/night/operator-smoke.json', JSON.stringify({
    at: new Date().toISOString(),
    passed,
    checks: [
      'abrir offline informa erro',
      'porta ocupada preserva serviço preexistente',
      'seleção explícita de região (adventure e technical)',
      'preview escopado por região',
      'operação concorrente rejeitada',
      'início só após saúde',
      'abrir emite URL correspondente à região selecionada',
      'reinício informa reinicialização de sessões/progresso temporário',
      'stop libera portas',
      'quit termina com código zero',
    ],
    events,
  }, null, 2) + '\n');
}
console.log('Supervisor: verificações de operação, região e encerramento passaram.');
