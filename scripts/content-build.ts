import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { compileContent } from './content-compiler.ts';
for (const name of ['technical','adventure','continent']) {
  const source = new URL('../content/regions/'+name+'.json', import.meta.url);
  const serialized = await compileContent(await readFile(source, 'utf8'), new URL('../apps/client/public/', import.meta.url));
  const compiled = JSON.parse(serialized), content = compiled.content;
  const target = new URL('../content/generated/'+name+'.json', import.meta.url);
  await mkdir(new URL('./',target),{recursive:true});
  if (await readFile(target,'utf8').catch(()=>null) !== serialized) await writeFile(target,serialized);
  console.info('Conteúdo validado: '+content.id+'; '+content.presentation.objects.length+' objetos; regras '+compiled.rulesHash.slice(0,12));
}
