import { cpSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { decideWrite, guardedWrite, normalizeConfirmedMarkerChild, preparePilotPatch, readEditorSnapshot, sha256 } from './editor-pilot.ts';

const root = new URL('../', import.meta.url), pilot = new URL('pilots/editor-m13/', root);
const file = (path: string, base = root) => fileURLToPath(new URL(path, base));
const confirmedChildMode = process.argv.includes('--decoration-child');
const args = process.argv.slice(2).filter(value => value !== '--decoration-child');
const command = args[0];
if (!['prepare', 'preview', 'apply', 'revert-preview', 'revert'].includes(command ?? '')) throw new Error('Use prepare NOME | preview | apply | revert-preview | revert [--session NOME]');
const session = command === 'prepare' ? args[1] : args[1] === '--session' ? args[2] : undefined;
if ((session !== undefined && !/^[a-z][a-z0-9-]{0,39}$/.test(session)) || (command === 'prepare' && !session) || (command !== 'prepare' && args[1] && args[1] !== '--session') || (args[1] === '--session' && !session)) throw new Error('Sessão: nome explícito em minúsculas/letras/números/hífen esperado');
if (confirmedChildMode && (!session || command === 'prepare')) throw new Error('--decoration-child exige uma sessão existente e confirmação do recorte do filho ciano');
const baselineRoot = session ? new URL(`sessions/${session}/`, pilot) : pilot;
const sourceFile = file('content/regions/technical.json');
// O modelo continua vindo do asset do jogo; nunca importar os materiais/scripts da cena.
const asset = readFileSync(file('apps/client/public/assets/test-marker-flat.glb'));
if (sha256(asset) !== sha256(readFileSync(file('project/assets/test-marker-flat.glb', pilot)))) throw new Error('GLB do piloto diverge do asset do jogo');
const assetExists = (path: string) => {
  const filename = file(`apps/client/public/${path}`); return existsSync(filename) && statSync(filename).isFile();
};
const liveScene = file('project/assets/example.scene', pilot);
if (command === 'prepare') {
  const currentSource = readFileSync(sourceFile, 'utf8'), savedScene = readEditorSnapshot(liveScene);
  preparePilotPatch(currentSource, savedScene, savedScene, assetExists); // Exige correspondência dos dois IDs com a fonte atual.
  mkdirSync(file('sessions/', pilot), { recursive: true });
  mkdirSync(file('./', baselineRoot)); // Sem sobrescrever uma sessão/histórico existente.
  cpSync(liveScene, file('editor-before.scene', baselineRoot), { recursive: true });
  if (!isDeepStrictEqual(savedScene, readEditorSnapshot(file('editor-before.scene', baselineRoot))) || sha256(readFileSync(sourceFile)) !== sha256(currentSource)) throw new Error('Fonte/cena mudou ao preparar; sessão parcial preservada, usar outro nome');
  writeFileSync(file('source-before.json', baselineRoot), currentSource);
  writeFileSync(file('baseline.json', baselineRoot), JSON.stringify({ sourceHash: sha256(currentSource), preparedAt: new Date().toISOString(), scopeIds: ['block-east', 'marker-a'] }, null, 2) + '\n');
  console.info(`Sessão ${session} preparada sem alterar o jogo. Agora editar/salvar no Editor e executar preview/apply --session ${session}.`);
  process.exit(0);
}
const baseline = readFileSync(file('source-before.json', baselineRoot), 'utf8');
const prepared = JSON.parse(readFileSync(file('baseline.json', baselineRoot), 'utf8'));
if (prepared.sourceHash !== sha256(baseline)) throw new Error('Baseline do piloto foi alterada; preservar histórico e preparar novamente');
const before = readEditorSnapshot(file('editor-before.scene', baselineRoot));
// Reversão da demonstração usa a evidência congelada, mesmo que se comece outro ensaio visual.
const revert = command!.startsWith('revert');
const inputScene = readEditorSnapshot(!session && revert ? file('editor-after.scene', pilot) : liveScene);
const normalized = confirmedChildMode ? normalizeConfirmedMarkerChild(before, inputScene) : undefined;
const after = normalized?.snapshot ?? inputScene;
const { patch, targetText } = preparePilotPatch(baseline, before, after, assetExists);
if (normalized) patch.confirmedChild = { inputSceneHash: sha256(JSON.stringify(inputScene)), ...normalized.receipt };
const current = readFileSync(sourceFile, 'utf8');
const next = decideWrite(current, baseline, targetText, revert);
const previewFile = file('proposal.json', baselineRoot);
if (command === 'preview') {
  if (normalized) writeFileSync(file('normalized-decoration.json', baselineRoot), JSON.stringify({ receipt: patch.confirmedChild, snapshot: normalized.snapshot }, null, 2) + '\n');
  writeFileSync(previewFile, JSON.stringify(patch, null, 2) + '\n');
  const c = patch.changes.collider, d = patch.changes.decoration;
  writeFileSync(file('proposal.diff', baselineRoot), `block-east\n- ${JSON.stringify(c.before)}\n+ ${JSON.stringify(c.after)}\nmarker-a.transform\n- ${JSON.stringify(d.before)}\n+ ${JSON.stringify(d.after)}\n`);
} else if (command !== 'revert-preview') {
  if (!existsSync(previewFile) || !isDeepStrictEqual(JSON.parse(readFileSync(previewFile, 'utf8')), patch)) throw new Error('Executar preview novamente: proposta ausente ou cena mudou');
  if (next !== null) guardedWrite(sourceFile, current, next);
}
console.info(JSON.stringify({ command, sourceHashBefore: sha256(current), sourceHashAfter: sha256(next ?? current), action: next === null ? 'nenhuma mudança (idempotente)' : command!.includes('preview') ? 'dry-run; fonte intacta' : revert ? 'patch revertido com hash conferido' : 'patch aplicado com hash conferido', ...patch }, null, 2));
