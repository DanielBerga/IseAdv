import { cp, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
const root = process.cwd(), label = process.argv[2];
if (!label || !/^[a-z0-9-]{1,80}$/.test(label)) throw Error('Informe um nome novo de checkpoint em minúsculas/hífens');
const artifacts = path.join(root, 'artifacts'), output = path.join(artifacts, 'checkpoints', `${label}.zip`);
await mkdir(path.dirname(output), { recursive: true });
if (await access(output).then(() => true, () => false)) throw Error('Checkpoint existente; não sobrescrever');
const stage = await mkdtemp(path.join(artifacts, 'checkpoint-stage-'));
const excluded = new Set(['node_modules', '.git', 'dist', '.next', '.cache', '.bjseditor', '.export-cache.json', 'artifacts']);
try {
  const entries = ['.gitignore', '.gitattributes', 'package.json', 'package-lock.json', 'tsconfig.base.json', 'tsconfig.tests.json', 'AGENTS.md', 'README.md', 'apps', 'packages', 'content', 'docs', 'CTX', 'ops', 'scripts', 'tests', 'pilots', 'Abrir Painel.cmd', 'Jogar Local.cmd'];
  for (const entry of entries) if (await access(path.join(root, entry)).then(() => true, () => false)) await cp(path.join(root, entry), path.join(stage, entry), { recursive: true, filter(source) {
    const name = path.basename(source); return !excluded.has(name) && !(name.startsWith('.env') && !name.endsWith('.example')) && !/\.(log|tmp|key|pfx|pem)$/i.test(name);
  }});
  const manifest = [];
  async function walk(dir) { for (const e of await readdir(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) await walk(f); else manifest.push(`${createHash('sha256').update(await readFile(f)).digest('hex')}  ${path.relative(stage, f).replaceAll('\\', '/')}`); }}
  await walk(stage); await writeFile(path.join(stage, 'SHA256SUMS.txt'), manifest.sort().join('\n') + '\n');
  const command = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory($env:ISEKAI_STAGE,$env:ISEKAI_ZIP,[IO.Compression.CompressionLevel]::Optimal,$false)`;
  await promisify(execFile)('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { env: { ...process.env, ISEKAI_STAGE: stage, ISEKAI_ZIP: output } });
  const hash = createHash('sha256').update(await readFile(output)).digest('hex');
  await writeFile(`${output}.json`, JSON.stringify({ output, sha256: hash, files: manifest.length, createdAt: new Date().toISOString(), excludes: [...excluded], secretsExcluded: true }, null, 2) + '\n');
  console.log(JSON.stringify({ output, sha256: hash, files: manifest.length }));
} finally {
  const relative = path.relative(await realpath(artifacts), await realpath(stage));
  if (!relative.startsWith('checkpoint-stage-') || relative.includes(path.sep) || path.isAbsolute(relative)) throw Error('Staging inesperado; limpeza recusada');
  await rm(stage, { recursive: true });
}
