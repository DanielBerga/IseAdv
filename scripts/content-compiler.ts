import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseRegionContent, regionRules, type CompiledContent } from '../packages/shared/src/content.ts';
export async function compileContent(sourceText: string, publicRoot: URL, sourceLabel = 'região') {
  function parseJson(text: string, filename: string) {
    try { return JSON.parse(text); }
    catch (error) { throw new Error(`${filename} :: JSON: ${error instanceof Error ? error.message : String(error)}`); }
  }
  const content = parseRegionContent(parseJson(sourceText, sourceLabel), sourceLabel, path => {
    const file = new URL(path, publicRoot); return existsSync(file) && statSync(file).isFile();
  });
  // Recursos internos de glTF/GLB também permanecem locais; não depender de CDNs implícitas.
  for (const asset of content.assets) {
    const url = new URL(asset.path, publicRoot), bytes = await readFile(url);
    let gltf;
    if (asset.path.endsWith('.glb')) {
      if (bytes.length < 20 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length || bytes.readUInt32LE(16) !== 0x4e4f534a || bytes.readUInt32LE(12) > bytes.length - 20) throw new Error(`${asset.path} :: GLB: cabeçalho glTF 2 inválido`);
      gltf = parseJson(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'), asset.path);
    } else gltf = parseJson(bytes.toString('utf8'), asset.path);
    if (gltf.asset?.version !== '2.0') throw new Error(`${asset.path} :: asset.version: glTF 2.0 esperado`);
    if (gltf.extensionsUsed?.length || gltf.extensionsRequired?.length || gltf.cameras?.length || gltf.animations?.length || gltf.skins?.length) throw new Error(`${asset.path} :: conteúdo: esta etapa aceita geometria/material glTF 2 sem extensões, câmeras, animação ou skin`);
    for (const item of [...(gltf.buffers ?? []), ...(gltf.images ?? [])]) if (item.uri && !item.uri.startsWith('data:')) {
      if (!/^[a-zA-Z0-9_./-]+$/.test(item.uri) || item.uri.split('/').includes('..')) throw new Error(`${asset.path} :: uri: somente recurso local sem traversal`);
      const resource = new URL(item.uri, url); if (!resource.href.startsWith(publicRoot.href) || !existsSync(resource) || !statSync(resource).isFile()) throw new Error(`${asset.path} :: uri: arquivo inexistente ${item.uri}`);
    }
  }
  const rulesHash = createHash('sha256').update(JSON.stringify(regionRules(content))).digest('hex');
  const compiled: CompiledContent = { formatVersion: 1, rulesHash, content };
  return JSON.stringify(compiled, null, 2) + '\n';
}
