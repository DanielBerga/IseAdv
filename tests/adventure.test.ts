import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from '@colyseus/sdk';
import { Visitor, ADVENTURE_ROOM_NAME, ROOM_NAME, movementStep, regionRules, parseRegionContent, lineClear, type RegionState } from '@isekai/shared';
import { AdventureSession } from '../apps/server/src/AdventureSession.ts';
import { createGameServer } from '../apps/server/src/server.ts';
import { LocalPrediction } from '../apps/client/src/prediction.ts';
import { startLatencyRelay } from '../scripts/lab/latency-relay.ts';

const source=()=>JSON.parse(readFileSync(new URL('../content/regions/adventure.json',import.meta.url),'utf8'));
const region=regionRules(parseRegionContent(source(),'adventure')),a=region.adventure!;
function visitor(){return new Visitor({nickname: 'Teste',slot:0,x:a.discovery.x,z:a.discovery.z,hp:a.tuning.maxHP,enemyHP:a.tuning.enemyHP,connected:true});}
function action(seq:number,kind='interact',objectId=a.discovery.id,x=-1,z=0){return {seq,kind,objectId,x,z};}
test('aventura v2: migração explícita e referências/tuning validados, técnica v1 preservada',()=>{
  assert(region.adventure);for(const mutate of [(d:ReturnType<typeof source>)=>d.formatVersion=1,(d:ReturnType<typeof source>)=>d.prototype.discoveryId='missing',(d:ReturnType<typeof source>)=>d.prototype.tuning.dashDistance=-1,(d:ReturnType<typeof source>)=>d.prototype.tuning.windupMs=1]){const d=source();mutate(d);assert.throws(()=>parseRegionContent(d,'adventure'));}
  const technical=parseRegionContent(JSON.parse(readFileSync(new URL('../content/regions/technical.json',import.meta.url),'utf8')),'technical');assert.equal(technical.formatVersion,1);assert.equal(regionRules(technical).adventure,undefined);
});
test('descoberta/poder: distância, IDs, repetição, desbloqueio, direção, recarga, LOS e progresso individual',()=>{
  const v=visitor(),s=new AdventureSession(v,region),other=visitor(),b=new AdventureSession(other,region);
  assert.match(s.action(action(0,'power'),1000),/relicário/);assert.equal(v.enemyHP,a.tuning.enemyHP);
  v.x=0;v.z=0;assert.match(s.action(action(1),2200),/Aproxime/);assert.equal(v.quest,0);
  v.x=a.discovery.x;v.z=a.discovery.z;s.action(action(2),3400);assert.equal(v.quest,1);assert.equal(other.quest,0);
  s.action(action(2,'power'),4600);assert.equal(v.pulseAt,0,'replay de seq não usa poder');
  v.x=a.sentinel.x;v.z=a.sentinel.z-6;
  s.action(action(3,'power',undefined,0,1),5800);assert.equal(v.enemyHP,a.tuning.enemyHP-a.tuning.powerDamage);
  s.action(action(4,'power',undefined,0,1),5900);assert.equal(v.enemyHP,a.tuning.enemyHP-a.tuning.powerDamage);
  s.action(action(5,'power',undefined,0,-1),9000);assert.equal(v.enemyHP,a.tuning.enemyHP-a.tuning.powerDamage,'mirar para outro lado erra');
  let now=13000;for(let i=6;v.enemyHP>0;i++,now+=a.tuning.powerCooldownMs+1)s.action(action(i,'power',undefined,0,1),now);
  assert.equal(v.quest,3);assert.equal(other.quest,0);assert.equal(v.telegraphAt,0);
  v.x=a.hub.x;v.z=a.hub.z;s.action(action(30,'interact',a.hub.id),now+4000);assert.equal(v.quest,4);assert.equal(other.quest,0);
  b.action(action(0),now+4000);assert.equal(other.quest,1,'não existe disputa pelo primeiro desbloqueio');
  assert.equal(lineClear({x:0,z:0},{x:4,z:0},{...region,obstacles:[{x:2,z:0,width:1,depth:3,height:2}]}),false);
});
test('ataque anunciado, esquiva espacial, dano/retorno seguro e cancelamento de ameaça na queda',()=>{
  const v=visitor(),s=new AdventureSession(v,region);s.action(action(0),1000);v.x=a.sentinel.x;v.z=a.sentinel.z-5;
  s.tick(2000);assert.equal(v.hp,100);assert(v.telegraphAt>2000);
  v.x+=a.tuning.attackRadius+1;s.tick(v.telegraphAt);assert.equal(v.hp,100,'escapar antes do impacto evita dano sem invulnerabilidade');
  let time=10000;for(let i=0;i<3;i++){v.x=a.sentinel.x;v.z=a.sentinel.z-5;s.tick(time);const impact=v.telegraphAt;assert(impact>time);s.tick(impact);time=impact+a.tuning.attackIntervalMs+1;}
  assert.equal(v.returns,1);assert.equal(v.hp,100);assert.equal(v.quest,1);assert.equal(v.x,a.hub.x);assert.equal(v.enemyHP,a.tuning.enemyHP);
  v.x=a.sentinel.x;v.z=a.sentinel.z-5;s.tick(time);assert(v.telegraphAt>0);s.suspend();assert.equal(v.telegraphAt,0);
});
test('dash varrido respeita parede, previsão/ACK não duplica ação e mantém buffer limitado',()=>{
  const wall={...region,obstacles:[{x:1,z:0,width:.2,depth:8,height:3}]},start={x:0,z:0},input={seq:0,x:1,z:0,dash:true};
  const blocked=movementStep(start,input,wall);assert(blocked.x<.6,'não atravessa parede fina');
  const p=new LocalPrediction(region);p.reconcile(start,-1);p.push(input);const expected=movementStep(start,input,region);assert.deepEqual(p.position,expected);
  for(let i=0;i<5;i++)p.reconcile(expected,0);assert.deepEqual(p.position,expected);assert.equal(p.pendingCount,0);
});
test('salas reais: regiões permitidas separadas, mapa do join ignorado, dash repetido não compra distância', {timeout:12000},async()=>{
  const server=createGameServer();await server.listen(0,'127.0.0.1');const address=server.transport.server!.address();assert(address&&typeof address!=='string');const c=new Client(`http://127.0.0.1:${address.port}`);
  const ar=await c.create<RegionState>(ADVENTURE_ROOM_NAME,{nickname:'Aventura',region:{width:99999},regionKey:'technical'}),tr=await c.create<RegionState>(ROOM_NAME,{nickname:'Tecnica',regionKey:'adventure'});
  ar.reconnection.enabled=tr.reconnection.enabled=false;
  try{await delay(150);assert.equal(ar.state.regionId,region.id);assert.equal(tr.state.regionId,'technical-region-m01');const v=ar.state.visitors.get(ar.sessionId)!,before=v.x;
    ar.send('move',{seq:0,x:1,z:0,dash:true});await delay(150);const after=v.x;assert(Math.abs(after-before-a.tuning.dashDistance)<.01);
    ar.send('move',{seq:0,x:1,z:0,dash:true});await delay(150);assert.equal(v.x,after);
    ar.send('move',{seq:1,x:1,z:0,dash:true});await delay(150);assert(v.x-after<=.251,'durante recarga apenas passo normal, sem novo dash');
    ar.send('action',action(0));await delay(100);assert.equal(v.quest,0,'interação remota não desbloqueia');
  }finally{await ar.leave();await tr.leave();await server.gracefullyShutdown(false);}
});
test('atraso TCP 150 ms: movimento/dash convergem e ações continuam autoritativas', {timeout:15000},async()=>{
  const server=createGameServer();await server.listen(0,'127.0.0.1');const address=server.transport.server!.address();assert(address&&typeof address!=='string');const relay=await startLatencyRelay(address.port,{addedRttMs:150,jitterPerDirectionMs:0,seed:6006});
  let room;try{room=await new Client(`http://127.0.0.1:${relay.port}`).create<RegionState>(ADVENTURE_ROOM_NAME,{nickname:'Atraso150'});room.reconnection.enabled=false;await delay(400);const v=room.state.visitors.get(room.sessionId)!,p=new LocalPrediction(region),start={x:v.x,z:v.z};p.reconcile(start,-1);
    room.onStateChange(()=>p.reconcile(v,v.lastSeq));for(let seq=0;seq<12;seq++){const input={seq,x:1,z:0,...(seq===0?{dash:true}:{})};p.push(input);room.send('move',input);await delay(50);}await delay(700);assert.equal(v.lastSeq,11);assert.deepEqual(p.position,{x:v.x,z:v.z});assert.equal(p.pendingCount,0);
    room.send('action',action(0,'power'));await delay(400);assert.equal(v.quest,0);assert.equal(v.enemyHP,a.tuning.enemyHP);assert(relay.stats.bytesUp>0&&relay.stats.bytesDown>0);
  }finally{await room?.leave();await relay.close();await server.gracefullyShutdown(false);}
});
