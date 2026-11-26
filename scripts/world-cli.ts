import { spawn, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { WorldWorkspace, type RegionKey } from './world-workspace.ts';
import { ADVENTURE_ADD_KINDS, type AddObjectKind } from './world-edit.ts';

function assertEditorClosed() {
  if (process.platform !== 'win32') throw new Error('A abertura segura M2/M3 foi validada no Windows. Preparação em outro SO ainda não suportada.');
  if (process.env.LOCALAPPDATA?.includes('Packages\\sandbox.')) throw new Error('Preparação requer acesso ao inventário real de processos. Execute este comando no PowerShell normal para verificar que o Editor está fechado.');
  const count = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "@(Get-Process -Name 'BabylonJS Editor' -ErrorAction SilentlyContinue).Count"], { encoding: 'utf8', windowsHide: true }).trim();
  if (!/^\d+$/.test(count)) throw new Error('Não foi possível verificar o estado do Editor; nenhuma cena será substituída.');
  if (Number(count)) throw new Error('Salve e feche todas as janelas do BabylonJS Editor, inclusive Dashboard, antes de preparar/reabrir ou compor. Proteção contra sobrescrever trabalho em memória. world:apply lê a cena salva sem fechá-lo.');
}
const args = process.argv.slice(2), command = args.shift();
const flag = (name: string) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
function option(name: string): string | undefined {
  for (let i = 0; i < args.length; i++) {
    if (args[i] === name) {
      const val = args[i + 1];
      if (!val || val.startsWith('--')) throw new Error(`Informe o valor de ${name} (technical, adventure ou continent)`);
      args.splice(i, 2);
      return val;
    }
    if (args[i]!.startsWith(`${name}=`)) {
      const val = args[i]!.slice(name.length + 1);
      args.splice(i, 1);
      return val;
    }
  }
  return undefined;
}
const noOpen = flag('--no-open'), fromSource = flag('--from-source'), dryRun = flag('--dry-run'), jsonOnly = flag('--json');
const regionArg = (option('--region') ?? 'technical') as RegionKey;
const root = fileURLToPath(new URL('../', import.meta.url));
const started = performance.now();
function coordinate(value: string | undefined) { if (!value?.trim() || !Number.isFinite(Number(value))) throw new Error('Informar coordenadas X Z em metros, por exemplo -8 8'); return Number(value); }
let result: unknown;
try {
  const workspace = new WorldWorkspace(root, assertEditorClosed, regionArg);
  if (command === 'edit') {
    if (args.length || dryRun) throw new Error('Uso: world:edit [-- --region technical|adventure] [--from-source] [--no-open]');
    result = await workspace.edit(fromSource);
    if (!noOpen) {
      const executable = process.env.BABYLON_EDITOR_EXE ?? join(homedir(), 'AppData/Local/Programs/BabylonJS Editor/BabylonJS Editor.exe');
      if (!existsSync(executable)) throw new Error(`Editor não encontrado em ${executable}. Configure BABYLON_EDITOR_EXE; cena foi preparada.`);
      const editorEnv: NodeJS.ProcessEnv = { ...process.env };
      for (const k of Object.keys(editorEnv)) {
        if (k.toLowerCase() === 'path') {
          editorEnv[k] = String(editorEnv[k] ?? '').split(';').filter(p => !/nodejs/i.test(p)).join(';');
        }
      }
      const child = spawn(executable, ['--project', join(workspace.project, 'project.bjseditor')], {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
        env: editorEnv,
      });
      await new Promise<void>((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); }); child.unref();
    }
  } else if (command === 'preview' && !args.length && !fromSource && !noOpen && !dryRun) result = await workspace.preview();
  else if (command === 'apply' && !args.length && !fromSource && !noOpen && !dryRun) result = await workspace.apply();
  else if (command === 'status' && !args.length) result = workspace.status();
  else if (command === 'undo' && args.length <= 1 && !fromSource && !noOpen) result = await workspace.undo(args[0], dryRun);
  else if (command === 'add' && args.length === 3 && (['box', 'marker', ...ADVENTURE_ADD_KINDS] as readonly string[]).includes(args[0]!) && !fromSource && !noOpen) result = await workspace.author({ kind: args[0] as AddObjectKind, id: `${args[0]}-${randomUUID().slice(0, 8)}`, x: coordinate(args[1]), z: coordinate(args[2]) }, dryRun);
  else if (command === 'duplicate' && args.length === 3 && !fromSource && !noOpen) result = await workspace.author({ kind: 'duplicate', id: args[0]!, newId: `copy-${randomUUID().slice(0, 8)}`, x: coordinate(args[1]), z: coordinate(args[2]) }, dryRun);
  else if (command === 'remove' && args.length === 1 && !fromSource && !noOpen) result = await workspace.author({ kind: 'remove', id: args[0]! }, dryRun);
  else throw new Error(`Comandos: world:edit | world:preview | world:apply | world:status | world:undo [-- --region technical|adventure|continent] [--dry-run] | world:add -- box|marker|${ADVENTURE_ADD_KINDS.join('|')} X Z | world:duplicate -- ID X Z | world:remove -- ID [--dry-run]`);
  const measurement = { elapsedMs: performance.now() - started, memoryBytes: process.memoryUsage(), scope: 'Processo curto deste comando de autoria; não é memória do Editor, navegador ou orçamento do jogo.' };
  if (jsonOnly) console.info(JSON.stringify({ result, measurement }, null, 2));
  else {
    const { changes, ...summary } = result as Record<string, unknown>;
    if (Array.isArray(changes) && changes.length) console.info(changes.join('\n\n'));
    console.info(JSON.stringify(summary, null, 2));
    console.info(`Autoria (${regionArg}): ${measurement.elapsedMs.toFixed(0)} ms; RSS ${(measurement.memoryBytes.rss / 1048576).toFixed(1)} MiB (somente este comando).`);
  }
} catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
