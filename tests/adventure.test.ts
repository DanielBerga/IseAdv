import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { matchMaker } from '@colyseus/core';
import { Client, type Room } from '@colyseus/sdk';
import { CONTINENT_ROOM_NAME, INITIAL_RACES, INITIAL_REGION_BY_RACE, MAX_ACCOUNT_CHARACTERS, MOVEMENT, PLAYABLE_RACES, Visitor, ADVENTURE_ROOM_NAME, ROOM_NAME, continentSectorName, isContinentEvalCommand, isMoveInput, movementStep, parseCharacterId, parseEmail, parseLoginIdentifier, parsePassword, parseProfileToken, parseRace, regionRules, parseRegionContent, lineClear, type AuthAccountView, type RegionState } from '@isekai/shared';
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

test('M4B persistência local: visitante vincula conta em sessão ativa e restaura progresso após reiniciar servidor', { timeout: 15000 }, async () => {
  assert.equal(parseProfileToken(undefined), undefined);
  assert.equal(parseProfileToken(''), undefined);
  assert.throws(() => parseProfileToken('curto'), /Token/);
  const dir = mkdtempSync(join(tmpdir(), 'isekai-m4b-'));
  const profileStorePath = join(dir, 'profiles.json');
  const rawToken = 'A'.repeat(16) + 'b'.repeat(16);
  const server1 = createGameServer({ profileStorePath });
  let room1: Room<RegionState> | undefined;
  let server2: ReturnType<typeof createGameServer> | undefined;
  try {
    await server1.listen(0, '127.0.0.1');
    const addr1 = server1.transport.server!.address();
    assert(addr1 && typeof addr1 !== 'string');
    const client1 = new Client(`http://127.0.0.1:${addr1.port}`);
    const r1 = await client1.create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'Viajante' });
    room1 = r1;
    r1.reconnection.enabled = false;
    const notices: string[] = [];
    r1.onMessage('notice', (msg: string) => notices.push(msg));
    await delay(120);

    const v1 = r1.state.visitors.get(r1.sessionId)!;
    assert.equal(v1.saved, false);
    assert.equal(v1.quest, 0);
    assert.equal(existsSync(profileStorePath), false);

    // Visitante descobre o Eco na sessão ainda sem conta vinculada
    const srvRoom1 = matchMaker.getLocalRoomById(r1.roomId) as unknown as { state: RegionState };
    const srvV1 = srvRoom1.state.visitors.get(r1.sessionId)!;
    srvV1.x = a.discovery.x; srvV1.z = a.discovery.z;
    r1.send('action', action(0, 'interact', a.discovery.id));
    await delay(120);
    assert.equal(v1.quest, 1);
    assert.equal(existsSync(profileStorePath), false);

    // Token inválido no claim é recusado sem criar arquivo
    r1.send('claim', 'invalido');
    await delay(100);
    assert.equal(v1.saved, false);
    assert.equal(existsSync(profileStorePath), false);

    // Vincula conta local na sessão em andamento e conclui sentinela/hub
    r1.send('claim', rawToken);
    await delay(120);
    assert.equal(v1.saved, true);
    assert.equal(v1.quest, 1);
    assert.equal(existsSync(profileStorePath), true);
    const savedText = readFileSync(profileStorePath, 'utf8');
    assert.equal(savedText.toLowerCase().includes(rawToken.toLowerCase()), false, 'token bruto não deve ser gravado em disco');

    srvV1.x = a.sentinel.x; srvV1.z = a.sentinel.z - 5; srvV1.enemyHP = a.tuning.powerDamage;
    r1.send('action', action(1, 'power', undefined, 0, 1));
    await delay(120);
    assert.equal(v1.quest, 3);
    assert.equal(v1.enemyHP, 0);

    srvV1.x = a.hub.x; srvV1.z = a.hub.z;
    r1.send('action', action(2, 'interact', a.hub.id));
    await delay(120);
    assert.equal(v1.quest, 4);

    await r1.leave();
    room1 = undefined;
    await server1.gracefullyShutdown(false);

    // Novo servidor com mesmo arquivo em disco restaura progresso salvo
    server2 = createGameServer({ profileStorePath });
    await server2.listen(0, '127.0.0.1');
    const addr2 = server2.transport.server!.address();
    assert(addr2 && typeof addr2 !== 'string');
    const client2 = new Client(`http://127.0.0.1:${addr2.port}`);

    await assert.rejects(client2.create(ADVENTURE_ROOM_NAME, { nickname: 'Invalido', profileToken: 'nao-hex' }));

    const restored = await client2.create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'Viajante', profileToken: rawToken.toLowerCase() });
    const guest = await client2.create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'Visitante' });
    const techRoom = await client2.create<RegionState>(ROOM_NAME, { nickname: 'Viajante', profileToken: rawToken.toLowerCase() });
    restored.reconnection.enabled = guest.reconnection.enabled = techRoom.reconnection.enabled = false;
    await delay(150);

    const vRestored = restored.state.visitors.get(restored.sessionId)!;
    const vGuest = guest.state.visitors.get(guest.sessionId)!;
    const vTech = techRoom.state.visitors.get(techRoom.sessionId)!;
    assert.equal(vRestored.saved, true);
    assert.equal(vRestored.quest, 4);
    assert.equal(vRestored.enemyHP, 0);
    assert.equal(vGuest.saved, false);
    assert.equal(vGuest.quest, 0);
    assert.equal(vGuest.enemyHP, a.tuning.enemyHP);
    assert.equal(vTech.saved, true);
    assert.equal(vTech.quest, 0);

    // Conferir que entrar na área técnica não apagou o progresso salvo da aventura
    await restored.leave();
    await guest.leave();
    await techRoom.leave();
    const reopened = await client2.create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'Viajante', profileToken: rawToken.toLowerCase() });
    reopened.reconnection.enabled = false;
    await delay(120);
    assert.equal(reopened.state.visitors.get(reopened.sessionId)!.quest, 4);
    await reopened.leave();
    assert(notices.some(m => m.includes('Conta local vinculada')));
  } finally {
    await room1?.leave().catch(() => {});
    await server2?.gracefullyShutdown(false).catch(() => {});
    await server1.gracefullyShutdown(false).catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  }
});

test('M4D contas (e-mail e senha): cadastro, login, vínculo de visitante em sessão ativa e restauração após reiniciar servidor', { timeout: 15000 }, async () => {
  assert.equal(parseEmail(' Heroi@Exemplo.com '), 'heroi@exemplo.com');
  assert.throws(() => parseEmail('sem-arroba'), /e-mail/);
  assert.equal(parseLoginIdentifier('  Heroi@Exemplo.com  '), 'heroi@exemplo.com');
  assert.equal(parseLoginIdentifier('  HeroiEco  '), 'HeroiEco');
  assert.throws(() => parseLoginIdentifier(''), /e-mail ou nome de usuário/);
  assert.throws(() => parseLoginIdentifier('invalido!#'), /e-mail ou nome de usuário/);
  assert.throws(() => parseLoginIdentifier('invalido@'), /e-mail válido/);
  assert.throws(() => parsePassword('12345'), /senha/);
  assert.equal(parseRace(undefined), 'humano');
  assert.equal(parseRace('  CElestino '), 'celestino');
  for (const race of INITIAL_RACES) assert.equal(parseRace(race), race);
  for (const race of PLAYABLE_RACES) assert.equal(parseRace(race, { allowRare: true }), race);
  assert.throws(() => parseRace('locked-rare'), /Raça inválida/);
  assert.throws(() => parseRace('draconiano'), /etapa 4/);
  assert.equal(parseRace('DRACONIANO', { allowRare: true }), 'draconiano');
  assert.throws(() => parseRace('dragao'), /Raça inválida/);
  assert.equal(parsePassword('segredo123'), 'segredo123');

  const dir = mkdtempSync(join(tmpdir(), 'isekai-m4d-'));
  const profileStorePath = join(dir, 'profiles.json');
  const server1 = createGameServer({ profileStorePath });
  let room1: Room<RegionState> | undefined;
  let server2: ReturnType<typeof createGameServer> | undefined;
  try {
    await server1.listen(0, '127.0.0.1');
    const addr1 = server1.transport.server!.address();
    assert(addr1 && typeof addr1 !== 'string');
    const base1 = `http://127.0.0.1:${addr1.port}`;

    const r1 = await new Client(base1).create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'ViajanteTemp' });
    room1 = r1;
    r1.reconnection.enabled = false;
    await delay(120);

    const v1 = r1.state.visitors.get(r1.sessionId)!;
    assert.equal(v1.saved, false);
    assert.equal(v1.nickname, 'ViajanteTemp');

    const srvRoom1 = matchMaker.getLocalRoomById(r1.roomId) as unknown as { state: RegionState };
    const srvV1 = srvRoom1.state.visitors.get(r1.sessionId)!;
    srvV1.x = a.discovery.x; srvV1.z = a.discovery.z;
    r1.send('action', action(0, 'interact', a.discovery.id));
    await delay(120);
    assert.equal(v1.quest, 1);
    assert.equal(existsSync(profileStorePath), false);

    // Cadastro durante a sessão ativa de visitante e vínculo imediato
    const regRes = await fetch(`${base1}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'Heroi@Exemplo.com', password: 'segredo123', nickname: 'HeroiEco' }),
    });
    assert.equal(regRes.status, 200);
    const reg = await regRes.json() as AuthAccountView;
    assert.equal(reg.email, 'heroi@exemplo.com');
    assert.equal(reg.activeCharacter.nickname, 'HeroiEco');
    assert.equal(reg.characters.length, 1);
    assert.match(reg.profileToken, /^[a-f0-9]{64}$/);

    r1.send('claim', reg.profileToken);
    await delay(140);
    assert.equal(v1.saved, true);
    assert.equal(v1.nickname, 'HeroiEco');
    assert.equal(v1.quest, 1);

    const diskContent = readFileSync(profileStorePath, 'utf8');
    assert.equal(diskContent.includes('segredo123'), false, 'senha não deve ser salva em texto puro');
    assert.equal(diskContent.includes(reg.profileToken), false, 'token bruto não deve ser salvo em disco');

    // Duplicidade de e-mail e senha errada
    const dupRes = await fetch(`${base1}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'heroi@exemplo.com', password: 'segredo123', nickname: 'Outro' }),
    });
    assert.equal(dupRes.status, 409);

    const badLogin = await fetch(`${base1}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'heroi@exemplo.com', password: 'errada' }),
    });
    assert.equal(badLogin.status, 401);

    // Concluir sentinela e hub na sessão já vinculada à conta
    srvV1.x = a.sentinel.x; srvV1.z = a.sentinel.z - 5; srvV1.enemyHP = a.tuning.powerDamage;
    r1.send('action', action(1, 'power', undefined, 0, 1));
    await delay(120);
    assert.equal(v1.quest, 3);
    srvV1.x = a.hub.x; srvV1.z = a.hub.z;
    r1.send('action', action(2, 'interact', a.hub.id));
    await delay(120);
    assert.equal(v1.quest, 4);

    await r1.leave();
    room1 = undefined;
    await server1.gracefullyShutdown(false);

    // Reinicia servidor e valida login + /auth/me + entrada na sala
    server2 = createGameServer({ profileStorePath });
    await server2.listen(0, '127.0.0.1');
    const addr2 = server2.transport.server!.address();
    assert(addr2 && typeof addr2 !== 'string');
    const base2 = `http://127.0.0.1:${addr2.port}`;

    const badMe = await fetch(`${base2}/auth/me`, { headers: { Authorization: `Bearer ${'f'.repeat(64)}` } });
    assert.equal(badMe.status, 401);

    const loginRes = await fetch(`${base2}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'HeroiEco', password: 'segredo123' }),
    });
    assert.equal(loginRes.status, 200);
    const logged = await loginRes.json() as AuthAccountView;
    assert.equal(logged.activeCharacter.nickname, 'HeroiEco');
    assert.equal(logged.activeCharacter.quest, 4);

    const meRes = await fetch(`${base2}/auth/me`, {
      headers: { Authorization: `Bearer ${logged.profileToken}` },
    });
    assert.equal(meRes.status, 200);
    const me = await meRes.json() as AuthAccountView;
    assert.equal(me.activeCharacter.quest, 4);
    assert.equal(me.characters.length, 1);

    const restored = await new Client(base2).create<RegionState>(ADVENTURE_ROOM_NAME, {
      nickname: 'IgnoradoPorServidor',
      profileToken: logged.profileToken,
    });
    restored.reconnection.enabled = false;
    await delay(140);
    const vRestored = restored.state.visitors.get(restored.sessionId)!;
    assert.equal(vRestored.saved, true);
    assert.equal(vRestored.nickname, 'HeroiEco');
    assert.equal(vRestored.quest, 4);
    await restored.leave();
  } finally {
    await room1?.leave().catch(() => {});
    await server2?.gracefullyShutdown(false).catch(() => {});
    await server1.gracefullyShutdown(false).catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  }
});

test('M5A múltiplos personagens: criar, alternar, isolar progresso por personagem, excluir e respeitar limites', { timeout: 15000 }, async () => {
  assert.equal(parseCharacterId(' char-2 '), 'char-2');
  assert.throws(() => parseCharacterId('avatar-1'), /ID/);

  const dir = mkdtempSync(join(tmpdir(), 'isekai-m5a-'));
  const profileStorePath = join(dir, 'profiles.json');
  const server = createGameServer({ profileStorePath });
  let room: Room<RegionState> | undefined;
  try {
    await server.listen(0, '127.0.0.1');
    const addr = server.transport.server!.address();
    assert(addr && typeof addr !== 'string');
    const base = `http://127.0.0.1:${addr.port}`;

    const postJson = (path: string, body: Record<string, unknown>, token?: string) =>
      fetch(`${base}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      });

    const regRes = await postJson('/auth/register', { email: 'multi@exemplo.com', password: 'segredo123', nickname: 'HeroiUm' });
    assert.equal(regRes.status, 200);
    let acc = await regRes.json() as AuthAccountView;
    const token = acc.profileToken;
    assert.equal(acc.activeCharacter.id, 'char-1');
    assert.equal(acc.rareRaceUnlocked, false);
    assert.equal(acc.resonanceLevel, 0);

    // HeroiUm avança até quest 1 na sala
    room = await new Client(base).create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'HeroiUm', profileToken: token });
    room.reconnection.enabled = false;
    await delay(100);
    const srvRoom1 = matchMaker.getLocalRoomById(room.roomId) as unknown as { state: RegionState };
    const srvV1 = srvRoom1.state.visitors.get(room.sessionId)!;
    srvV1.x = a.discovery.x; srvV1.z = a.discovery.z;
    room.send('action', action(0, 'interact', a.discovery.id));
    await delay(100);
    assert.equal(room.state.visitors.get(room.sessionId)!.quest, 1);
    await room.leave();
    room = undefined;

    // Criar HeroiDois com raça específica e conferir bloqueio da raça rara + progresso isolado (quest 0)
    const dupRes = await postJson('/auth/characters', { nickname: 'heroiUM' }, token);
    assert.equal(dupRes.status, 409);

    const lockedRaceRes = await postJson('/auth/characters', { nickname: 'HeroiRaro', race: 'draconiano' }, token);
    assert.equal(lockedRaceRes.status, 400);

    const create2 = await postJson('/auth/characters', { nickname: 'HeroiDois', race: 'ogro' }, token);
    assert.equal(create2.status, 200);
    acc = await create2.json() as AuthAccountView;
    assert.equal(acc.characters.length, 2);
    assert.equal(acc.activeCharacter.nickname, 'HeroiDois');
    assert.equal(acc.activeCharacter.race, 'ogro');
    assert.equal(acc.characters[0]?.race, 'humano');
    assert.equal(acc.activeCharacter.quest, 0);
    assert.equal(acc.characters.find(c => c.id === 'char-1')!.quest, 1);

    room = await new Client(base).create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'HeroiDois', profileToken: token });
    room.reconnection.enabled = false;
    await delay(100);
    const v2 = room.state.visitors.get(room.sessionId)!;
    assert.equal(v2.nickname, 'HeroiDois');
    assert.equal(v2.race, 'ogro');
    assert.equal(v2.quest, 0);
    const srvRoom2 = matchMaker.getLocalRoomById(room.roomId) as unknown as { state: RegionState };
    const srvV2 = srvRoom2.state.visitors.get(room.sessionId)!;
    srvV2.x = a.discovery.x; srvV2.z = a.discovery.z;
    room.send('action', action(0, 'interact', a.discovery.id));
    await delay(100);
    srvV2.x = a.sentinel.x; srvV2.z = a.sentinel.z - 5; srvV2.enemyHP = a.tuning.powerDamage;
    room.send('action', action(1, 'power', undefined, 0, 1));
    await delay(100);
    assert.equal(v2.quest, 3);
    srvV2.x = a.hub.x; srvV2.z = a.hub.z;
    room.send('action', action(2, 'interact', a.hub.id));
    await delay(100);
    assert.equal(v2.quest, 4);
    await room.leave();
    room = undefined;

    // Completar limite MAX_ACCOUNT_CHARACTERS = 4 e validar desbloqueio de Draconiano após etapa 4
    const create3 = await postJson('/auth/characters', { nickname: 'HeroiTres', race: 'celestino' }, token);
    assert.equal(create3.status, 200);
    const acc3 = await create3.json() as AuthAccountView;
    assert.equal(acc3.activeCharacter.race, 'celestino');
    assert.equal(acc3.rareRaceUnlocked, true);
    assert.equal(acc3.resonanceLevel, 1);
    const create4 = await postJson('/auth/characters', { nickname: 'HeroiQuatro', race: 'draconiano' }, token);
    assert.equal(create4.status, 200);
    acc = await create4.json() as AuthAccountView;
    assert.equal(acc.activeCharacter.race, 'draconiano');
    assert.equal(acc.characters.length, MAX_ACCOUNT_CHARACTERS);
    const create5 = await postJson('/auth/characters', { nickname: 'HeroiCinco' }, token);
    assert.equal(create5.status, 400);

    room = await new Client(base).create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'Draco', profileToken: token });
    room.reconnection.enabled = false;
    await delay(100);
    assert.equal(room.state.visitors.get(room.sessionId)!.race, 'draconiano');
    await room.leave();
    room = undefined;

    // Selecionar HeroiUm e confirmar isolamento na sala e em /auth/me
    const selRes = await postJson('/auth/characters/select', { characterId: 'char-1' }, token);
    assert.equal(selRes.status, 200);
    acc = await selRes.json() as AuthAccountView;
    assert.equal(acc.activeCharacter.id, 'char-1');
    assert.equal(acc.activeCharacter.quest, 1);
    assert.equal(acc.characters.find(c => c.id === 'char-2')!.quest, 4);

    // Login pelo apelido de outro personagem da conta seleciona-o automaticamente
    const byNickRes = await postJson('/auth/login', { email: 'HeroiDois', password: 'segredo123' });
    assert.equal(byNickRes.status, 200);
    const byNick = await byNickRes.json() as AuthAccountView;
    assert.equal(byNick.activeCharacter.id, 'char-2');
    assert.equal(byNick.activeCharacter.quest, 4);
    assert.equal(byNick.rareRaceUnlocked, true);
    assert.equal(byNick.resonanceLevel, 1);
    const resetSelRes = await postJson('/auth/characters/select', { characterId: 'char-1' }, token);
    assert.equal(resetSelRes.status, 200);

    room = await new Client(base).create<RegionState>(ADVENTURE_ROOM_NAME, { nickname: 'Outro', profileToken: token });
    room.reconnection.enabled = false;
    await delay(100);
    assert.equal(room.state.visitors.get(room.sessionId)!.nickname, 'HeroiUm');
    assert.equal(room.state.visitors.get(room.sessionId)!.race, 'humano');
    assert.equal(room.state.visitors.get(room.sessionId)!.quest, 1);
    await room.leave();
    room = undefined;

    // Excluir até restar apenas 1 e verificar proteção do último personagem
    for (const id of ['char-4', 'char-3', 'char-1']) {
      const del = await postJson('/auth/characters/delete', { characterId: id }, token);
      assert.equal(del.status, 200);
      acc = await del.json() as AuthAccountView;
    }
    assert.equal(acc.characters.length, 1);
    assert.equal(acc.activeCharacter.id, 'char-2');
    assert.equal(acc.activeCharacter.quest, 4);
    assert.equal(acc.rareRaceUnlocked, true);
    assert.equal(acc.resonanceLevel, 1);

    const delLast = await postJson('/auth/characters/delete', { characterId: 'char-2' }, token);
    assert.equal(delLast.status, 400);
  } finally {
    await room?.leave().catch(() => {});
    await server.gracefullyShutdown(false).catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Continente dos Ecos (Convergenia): compilação, setores por raça e jornada até o Farol Central', { timeout: 15000 }, async () => {
  const continentSource = JSON.parse(readFileSync(new URL('../content/regions/continent.json', import.meta.url), 'utf8'));
  const continentRegion = regionRules(parseRegionContent(continentSource, 'continent'));
  const ca = continentRegion.adventure!;
  assert.equal(continentRegion.id, 'echoes-continent');
  assert.equal(continentRegion.width, 28000);
  assert.equal(continentRegion.depth, 16000);
  assert.equal(ca.hub.x, 0);
  assert.equal(ca.hub.z, 0);
  assert.equal(INITIAL_REGION_BY_RACE.humano, 'Planalto da Alvorada');
  assert.equal(continentSectorName(0, 0), 'Convergenia (Cidade Central)');
  assert.equal(continentSectorName(-6000, -1800), 'Salina dos Espelhos e Miragens');
  assert.equal(continentSectorName(-7600, 2000), 'Bosques Micóticos de Umbria');
  assert.equal(continentSectorName(4000, 4800), 'Geleira do Relógio Parado');
  assert.equal(continentSectorName(8400, -4500), 'Cicatriz da Colisão');

  const dir = mkdtempSync(join(tmpdir(), 'isekai-continent-'));
  const profileStorePath = join(dir, 'profiles.json');
  const server = createGameServer({ profileStorePath });
  const rooms: Room<RegionState>[] = [];
  try {
    await server.listen(0, '127.0.0.1');
    const addr = server.transport.server!.address();
    assert(addr && typeof addr !== 'string');
    const base = `http://127.0.0.1:${addr.port}`;
    const postJson = (path: string, body: Record<string, unknown>, token?: string) =>
      fetch(`${base}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      });

    const reg = await (await postJson('/auth/register', { email: 'cont@exemplo.com', password: 'segredo123', nickname: 'EcoHumano', race: 'humano' })).json() as AuthAccountView;
    const token = reg.profileToken;
    const rHuman = await new Client(base).create<RegionState>(CONTINENT_ROOM_NAME, { nickname: 'EcoHumano', profileToken: token });
    rooms.push(rHuman); rHuman.reconnection.enabled = false;
    await delay(100);
    const vh = rHuman.state.visitors.get(rHuman.sessionId)!;
    assert(vh.slot >= 0 && vh.slot <= 9);
    assert.equal(continentSectorName(vh.x, vh.z), 'Planalto da Alvorada');

    await postJson('/auth/characters', { nickname: 'EcoBestial', race: 'bestial' }, token);
    const rBestial = await new Client(base).joinOrCreate<RegionState>(CONTINENT_ROOM_NAME, { nickname: 'EcoBestial', profileToken: token });
    rooms.push(rBestial); rBestial.reconnection.enabled = false;
    await delay(100);
    const vb = rBestial.state.visitors.get(rBestial.sessionId)!;
    assert(vb.slot >= 10 && vb.slot <= 19);
    assert.equal(continentSectorName(vb.x, vb.z), 'Mata das Feras e Espíritos');

    await postJson('/auth/characters', { nickname: 'EcoOgro', race: 'ogro' }, token);
    const rOgro = await new Client(base).joinOrCreate<RegionState>(CONTINENT_ROOM_NAME, { nickname: 'EcoOgro', profileToken: token });
    rooms.push(rOgro); rOgro.reconnection.enabled = false;
    await delay(100);
    const vo = rOgro.state.visitors.get(rOgro.sessionId)!;
    assert(vo.slot >= 20 && vo.slot <= 29);
    assert.equal(continentSectorName(vo.x, vo.z), 'Bastilha da Forja e Cânions');

    // EcoOgro conclui a trilha e consagra em Convergenia (0, 0), desbloqueando Draconiano na conta
    const srvRoom = matchMaker.getLocalRoomById(rOgro.roomId) as unknown as { state: RegionState };
    const srvVo = srvRoom.state.visitors.get(rOgro.sessionId)!;
    srvVo.x = ca.discovery.x; srvVo.z = ca.discovery.z;
    rOgro.send('action', action(0, 'interact', ca.discovery.id));
    await delay(100);
    srvVo.x = ca.sentinel.x; srvVo.z = ca.sentinel.z - 5; srvVo.enemyHP = ca.tuning.powerDamage;
    rOgro.send('action', action(1, 'power', undefined, 0, 1));
    await delay(100);
    srvVo.x = ca.hub.x; srvVo.z = ca.hub.z;
    rOgro.send('action', action(2, 'interact', ca.hub.id));
    await delay(100);
    assert.equal(vo.quest, 4);
    assert.equal(continentSectorName(vo.x, vo.z), 'Convergenia (Cidade Central)');

    const me = await (await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })).json() as AuthAccountView;
    assert.equal(me.rareRaceUnlocked, true);
    assert.equal(me.resonanceLevel, 1);
  } finally {
    await Promise.allSettled(rooms.map(r => r.leave()));
    await server.gracefullyShutdown(false).catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Continente dos Ecos: locomoção veloz de avaliação e teleporte autoritativo restritos à sala continental', { timeout: 15000 }, async () => {
  assert.equal(isMoveInput({ seq: 0, x: 1, z: 0, speed: 80 }), true);
  assert.equal(isMoveInput({ seq: 0, x: 1, z: 0, speed: 999 }), false);
  assert.equal(isContinentEvalCommand({ kind: 'teleport', x: -6000, z: -1800 }), true);
  assert.equal(isContinentEvalCommand({ kind: 'teleport', x: NaN, z: 0 }), false);

  const server = createGameServer();
  const rooms: Room<RegionState>[] = [];
  try {
    await server.listen(0, '127.0.0.1');
    const addr = server.transport.server!.address();
    assert(addr && typeof addr !== 'string');
    const base = `http://127.0.0.1:${addr.port}`;

    const continentRoom = await new Client(base).create<RegionState>(CONTINENT_ROOM_NAME, { nickname: 'Avaliador' });
    const technicalRoom = await new Client(base).create<RegionState>(ROOM_NAME, { nickname: 'Tecnico' });
    rooms.push(continentRoom, technicalRoom);
    continentRoom.reconnection.enabled = false;
    technicalRoom.reconnection.enabled = false;
    await delay(120);

    const vc = () => continentRoom.state.visitors.get(continentRoom.sessionId)!;
    const vt = () => technicalRoom.state.visitors.get(technicalRoom.sessionId)!;
    const acks: { kind: string; x: number; z: number }[] = [];
    continentRoom.onMessage<{ kind: string; x: number; z: number }>('eval-ack', msg => acks.push(msg));

    // Teleporte autoritativo funciona no continente (com clamp seguro) e é ignorado na sala técnica
    const techStartX = vt().x;
    continentRoom.send('eval', { kind: 'teleport', x: -6000, z: -1800 });
    technicalRoom.send('eval', { kind: 'teleport', x: -6000, z: -1800 });
    await delay(120);
    assert.equal(vc().x, -6000);
    assert.equal(vc().z, -1800);
    assert.equal(acks.length, 1);
    assert.equal(vt().x, techStartX, 'sala técnica deve ignorar comandos eval');

    // Clamp aos limites do continente (28000 x 16000)
    continentRoom.send('eval', { kind: 'teleport', x: 99999, z: -99999 });
    await delay(100);
    assert.equal(vc().x, 14000 - MOVEMENT.radius);
    assert.equal(vc().z, -8000 + MOVEMENT.radius);

    // Locomoção em 25x acelera no continente, mas permanece estrita em 1x na sala técnica
    continentRoom.send('eval', { kind: 'teleport', x: 0, z: 200 });
    await delay(100);
    const startContX = vc().x;
    const startTechX = vt().x;
    for (let seq = 0; seq < 5; seq++) {
      continentRoom.send('move', { seq, x: 1, z: 0, speed: 25 });
      technicalRoom.send('move', { seq, x: 1, z: 0, speed: 25 });
    }
    await delay(350);
    const contDelta = vc().x - startContX;
    const techDelta = vt().x - startTechX;
    assert(contDelta > 20, `locomoção 25x no continente deve avançar > 20 m (foi ${contDelta})`);
    assert(techDelta <= MOVEMENT.speed * 0.35, `sala técnica deve ignorar speed extra (foi ${techDelta})`);
  } finally {
    await Promise.allSettled(rooms.map(r => r.leave()));
    await server.gracefullyShutdown(false).catch(() => {});
  }
});
