import { createInterface } from 'node:readline';
import { spawn, fork } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdirSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { preview } from 'vite';
const root=process.cwd(),url='http://127.0.0.1:5190',out=path.join(root,'artifacts/operator/client');
mkdirSync(path.dirname(out),{recursive:true});
let child,client,busy=false,closing=false,current=Promise.resolve(),online=false;
const emit=(type,message,extra={})=>process.stdout.write(JSON.stringify({type,message,busy,online,url,...extra})+'\n');
function log(text){const line=String(text).trim();if(!line)return;appendFileSync(path.join(root,'artifacts/operator/operation.log'),new Date().toISOString()+' '+line+'\n');emit('log',line.slice(-2200));}
async function run(args,env={}) {return new Promise((resolve,reject)=>{const p=spawn(process.execPath,args,{cwd:root,env:{...process.env,...env},windowsHide:true,stdio:['ignore','pipe','pipe']});p.stdout.on('data',log);p.stderr.on('data',log);p.once('error',reject);p.once('exit',code=>code===0?resolve():reject(Error('Operação falhou. Veja o log acima (código '+code+').')));});}
async function free(port){await new Promise((res,rej)=>{const s=createServer();s.once('error',()=>rej(Error('Porta '+port+' ocupada. A instância preexistente foi preservada; feche-a no terminal correspondente ou use o jogo já aberto.')));s.listen(port,'127.0.0.1',()=>s.close(res));});}
async function stop(){online=false;emit('status','Encerrando somente o jogo deste painel…');if(client){const c=client;client=undefined;await new Promise(res=>c.httpServer.close(res));}if(child){const c=child;child=undefined;if(c.exitCode===null){await new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('Servidor próprio ainda encerrando; não foi encerrado à força.')),12000);c.once('exit',()=>{clearTimeout(t);res()});if(c.connected)c.send({type:'m06-stop'});else res();});}}emit('status','Jogo parado. Nenhum processo preexistente foi encerrado.');}
async function start(){if(online){emit('status','Jogo já está pronto.');return;}await free(2577);await free(5190);emit('status','Validando conteúdo e preparando o jogo…');
  await run(['node_modules/typescript/bin/tsc','-p','packages/shared/tsconfig.json']);
  await run(['--import','tsx','scripts/content-build.ts']);
  await run(['node_modules/typescript/bin/tsc','-p','apps/server/tsconfig.json']);
  await run(['node_modules/vite/bin/vite.js','build','apps/client','--config','apps/client/vite.config.ts','--outDir',out],{VITE_SERVER_URL:'http://127.0.0.1:2577'});
  if(closing)return;
  child=fork(path.join(root,'apps/server/dist/index.js'),[],{cwd:root,env:{...process.env,HOST:'127.0.0.1',PORT:'2577',ALLOWED_ORIGINS:url,RESTRICTED_MODE:'false',ACCESS_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe','ipc']});
  child.stdout.on('data',log);child.stderr.on('data',log);child.on('exit',()=>{online=false;emit('status','Servidor próprio encerrado.');});
  await new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('Servidor não confirmou início em 10 segundos.')),10000);child.once('error',rej);child.once('exit',()=>{clearTimeout(t);rej(Error('Servidor encerrou durante início.'))});child.on('message',m=>{if(m?.type==='m06-ready'){clearTimeout(t);res()}});});
  try{client=await preview({root:path.join(root,'apps/client'),configFile:path.join(root,'apps/client/vite.config.ts'),build:{outDir:out},preview:{host:'127.0.0.1',port:5190,strictPort:true}});
    const page=await fetch(url),server=await fetch('http://127.0.0.1:2577');if(!page.ok||server.status>=500)throw Error('Healthcheck local falhou.');
    online=true;emit('status','Jogo pronto em '+url+' · Abra e escolha seu destino.');
  }catch(e){await stop();throw e;}
}
async function action(name){if(name==='quit'){closing=true;await current.catch(()=>{});await stop();emit('closed','Painel e processos próprios encerrados.');process.exit(0);}
  if(busy){emit('error','Outra operação está em andamento. Aguarde o resultado.');return;}
  busy=true;emit('status','Executando: '+name);
  current=(async()=>{let failure;try{
    if(name==='start')await start();else if(name==='restart'){await stop();await start();}else if(name==='stop')await stop();
    else if(name==='open'){if(!online)throw Error('Inicie o jogo primeiro.');if(!(await fetch(url)).ok)throw Error('Jogo não respondeu ao healthcheck.');emit('open',url);}
    else if(['edit','apply','preview'].includes(name)){await run(['--import','tsx','scripts/world-cli.ts',name]);emit('status',name==='apply'?'Alterações aplicadas. Reinicie o jogo deste painel para atualizar.':'Operação concluída; veja o resumo no log.');}
    else throw Error('Ação desconhecida.');
  }catch(e){failure=e.message;if((name==='start'||name==='restart')&&(child||client))await stop().catch(error=>log(error.message));emit('error',e.message);log(e.stack??e.message);}finally{busy=false;emit(failure?'error':'state',failure??(online?'Jogo pronto · '+url:'Jogo parado'));}})();await current;
}
const input=createInterface({input:process.stdin});input.on('line',line=>{try{const value=JSON.parse(line);void action(value.action);}catch{emit('error','Comando do painel inválido.');}});input.on('close',()=>{if(!closing)void action('quit')});
process.once('SIGINT',()=>void action('quit'));process.once('SIGTERM',()=>void action('quit'));
emit('status','Pronto. Este painel usa somente 127.0.0.1; fechar para o jogo deste painel.');
