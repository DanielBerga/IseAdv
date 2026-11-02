import { cp, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const artifacts = path.join(root, 'artifacts');
await mkdir(artifacts, { recursive: true });
const stage = await mkdtemp(path.join(artifacts, 'package-stage-'));
const output = path.join(artifacts, 'isekai-technical-local.zip');
try {
  const entries = ['.gitignore', '.gitattributes', 'package.json', 'package-lock.json', 'tsconfig.base.json', 'tsconfig.tests.json', 'AGENTS.md', 'README.md', 'apps', 'packages', 'content', 'docs', 'CTX', 'ops', 'scripts', 'tests', 'pilots'];
  for (const entry of entries) await cp(path.join(root, entry), path.join(stage, entry), {
    recursive: true,
    filter(source) {
      const name = path.basename(source);
      return name !== 'node_modules' && name !== '.bjseditor' && name !== '.export-cache.json' && !(name.startsWith('.env') && !name.endsWith('.example')) && !name.endsWith('.log');
    },
  });
  const manifest = [];
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(filename);
      else manifest.push(`${createHash('sha256').update(await readFile(filename)).digest('hex')}  ${path.relative(stage, filename).replaceAll('\\', '/')}`);
    }
  }
  await walk(stage);
  await writeFile(path.join(stage, 'SHA256SUMS.txt'), manifest.sort().join('\n') + '\n');
  await rm(output, { force: true });
  const zipCommand = String.raw`
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $packageArchive = [System.IO.Compression.ZipFile]::Open($env:ISEKAI_PACKAGE_ZIP, 'Create')
    try {
      $stagePrefix = $env:ISEKAI_PACKAGE_STAGE.TrimEnd([char]92) + [char]92
      Get-ChildItem -LiteralPath $env:ISEKAI_PACKAGE_STAGE -Recurse -File | ForEach-Object {
        $entryName = $_.FullName.Substring($stagePrefix.Length).Replace([char]92, [char]47)
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($packageArchive, $_.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
      }
    } finally { $packageArchive.Dispose() }
  `;
  await promisify(execFile)('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', zipCommand],
    { env: { ...process.env, ISEKAI_PACKAGE_STAGE: stage, ISEKAI_PACKAGE_ZIP: output } });
  console.info(`Pacote local: ${output}`);
  console.info(`${manifest.length} arquivos com hashes; sem node_modules, .env de execução ou publicação.`);
} finally {
  const resolvedArtifacts = await realpath(artifacts);
  const resolvedStage = await realpath(stage);
  const relative = path.relative(resolvedArtifacts, resolvedStage);
  if (!relative.startsWith('..') && !path.isAbsolute(relative) && relative.startsWith('package-stage-')) await rm(resolvedStage, { recursive: true, force: true });
  else throw new Error('Diretório de staging fora de artifacts; limpeza recusada.');
}
