import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseRegionContent, regionRules, type CompiledContent } from '@isekai/shared';

// src/ e dist/ têm a mesma profundidade. Executável a partir de qualquer cwd.
export function loadRegion(key: 'technical' | 'adventure' | 'continent') {
const filename = new URL(`../../../content/generated/${key}.json`, import.meta.url);
const compiled: CompiledContent = JSON.parse(readFileSync(filename, 'utf8'));
if (compiled.formatVersion !== 1) throw new Error(`${filename.pathname} :: formatVersion: versão compilada não reconhecida; execute content:build`);
const content = parseRegionContent(compiled.content, filename.pathname);
const region = regionRules(content);
const regionRevision = createHash('sha256').update(JSON.stringify(region)).digest('hex');
if (regionRevision !== compiled.rulesHash) throw new Error(`${filename.pathname} :: rulesHash: artefato alterado; execute content:build`);
return { content, region, regionRevision };
}
export const { content, region, regionRevision } = loadRegion('technical');
