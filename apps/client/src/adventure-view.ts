import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { continentSectorName, type RegionDefinition, type RegionState, type Visitor } from '@isekai/shared';
export function adventureView(scene: Scene, region: RegionDefinition) {
  const a=region.adventure, isContinent=region.id==='echoes-continent';
  const hud=document.getElementById('adventure-hud')!, objective=document.getElementById('objective')!, interaction=document.getElementById('interaction')!, bars=document.getElementById('ability-status')!,warning=document.getElementById('attack-warning')!;
  hud.hidden=!a;
  const mat=new StandardMaterial('danger',scene);mat.diffuseColor=Color3.FromHexString('#ed714c');mat.emissiveColor=new Color3(.45,.08,.02);mat.alpha=.4;mat.disableLighting=true;
  const mark=MeshBuilder.CreateDisc('telegraph',{radius:a?.tuning.attackRadius??1,tessellation:40},scene);mark.rotation.x=Math.PI/2;mark.material=mat;mark.setEnabled(false);
  const glow=new StandardMaterial('pulse',scene);glow.emissiveColor=Color3.FromHexString('#71f3df');glow.disableLighting=true;
  const pulse=MeshBuilder.CreateTorus('power-feedback',{diameter:1,thickness:.07,tessellation:28},scene);pulse.material=glow;pulse.setEnabled(false);
  let visitor:Visitor|undefined,serverTime=0,at=0;
  function sync(state:RegionState,id:string){visitor=state.visitors.get(id);serverTime=state.serverTime;at=performance.now();}
  return { sync, tick() {
    if(!a)return;
    const v=visitor,now=serverTime+Math.min(250,performance.now()-at);
    if(!v){objective.textContent=isContinent?'Entre no Continente dos Ecos para iniciar sua jornada até Convergenia.':'Entre para iniciar sua expedição ao Jardim do Eco.';interaction.textContent=isContinent?'Setor inicial da raça → Relicário da Alvorada → Guardiã → Farol de Convergenia':'Trilha de pedra → relicário → sentinela → farol do átrio';bars.textContent='WASD · arrastar câmera · roda para zoom';warning.textContent='';mark.setEnabled(false);pulse.setEnabled(false);return;}
    const sector=isContinent?`[${continentSectorName(v.x,v.z)}] `:'';
    const objectives=isContinent?['Explore seu setor inicial e toque o Relicário da Alvorada no caminho para Convergenia.','Eco desperto! Aproxime-se da Guardiã ao norte de Convergenia e use F.','Supere a Guardiã de Convergenia com o Pulso do Eco. Escape das marcas com Espaço.','Entrada liberada! Siga ao centro de Convergenia (0, 0) e toque o Farol (E).','Você alcançou Convergenia! O Continente dos Ecos permanece aberto para explorar.']:['Siga a trilha de pedra até o relicário turquesa e descubra o Eco.','Eco descoberto! Procure a sentinela à esquerda do relicário. Mire com a câmera e use F.','Supere a sentinela com o Pulso do Eco. Escape das marcas usando Espaço.','Sentinela superada. Volte ao farol do átrio e pressione E.','Expedição concluída! O Eco permanece com você até encerrar esta sessão.'];
    objective.textContent=`${sector}${objectives[v.quest]??objectives[0]!}`;
    const nearRelic=Math.hypot(v.x-a.discovery.x,v.z-a.discovery.z)<=3,nearHub=Math.hypot(v.x-a.hub.x,v.z-a.hub.z)<=3;
    interaction.textContent=isContinent?(nearRelic&&v.quest===0?'E · Despertar o Relicário da Alvorada':nearHub&&v.quest===3?'E · Consagrar sua chegada em Convergenia':nearHub&&v.quest===4?(v.saved?'Convergenia alcançada · progresso salvo na conta':'Convergenia alcançada nesta sessão'):v.quest>=3?'Farol Central de Convergenia: centro do continente (0, 0)':v.quest===0?`Relicário da Alvorada: ${Math.round(Math.hypot(v.x-a.discovery.x,v.z-a.discovery.z))} m`:'F · Pulso na direção da câmera | Espaço · escapar da marca laranja'):(nearRelic&&v.quest===0?'E · Tocar o relicário':nearHub&&v.quest===3?'E · Concluir a expedição':nearHub&&v.quest===4?(v.saved?'Expedição concluída · progresso salvo neste computador':'Expedição concluída nesta sessão'):v.quest>=3?'Farol do átrio: sudoeste (estandarte azul)':v.quest===0?`Relicário: ${Math.round(Math.hypot(v.x-a.discovery.x,v.z-a.discovery.z))} m · nordeste`:'F · Pulso na direção da câmera | Espaço · escapar da marca laranja');
    bars.textContent=`Vida ${v.hp}/${a.tuning.maxHP} · Espaço: ${v.dashReadyAt>now?((v.dashReadyAt-now)/1000).toFixed(1)+'s':'dash pronto'} · F: ${v.quest===0?'poder desconhecido':v.powerReadyAt>now?((v.powerReadyAt-now)/1000).toFixed(1)+'s':'Eco pronto'}${v.quest>0&&v.quest<3?' · Sentinela '+v.enemyHP+'/'+a.tuning.enemyHP:''}${v.returns?' · Retornos seguros: '+v.returns:''}`;
    mark.setEnabled(v.connected&&v.telegraphAt>0);mark.position.set(v.dangerX,.05,v.dangerZ);
    warning.textContent=v.telegraphAt>now?`MARCA LARANJA · impacto em ${((v.telegraphAt-now)/1000).toFixed(1)} s — saia do círculo!`:'';
    if(v.telegraphAt>0){const progress=1-Math.max(0,v.telegraphAt-now)/a.tuning.windupMs;mat.alpha=.2+progress*.45;}
    const age=now-v.pulseAt;pulse.setEnabled(v.pulseAt>0&&age>=0&&age<450);pulse.position.set(v.x,.13,v.z);pulse.scaling.setAll(1+Math.max(0,age)/100);
    hud.classList.toggle('hurt',now-v.hurtAt<400);
  }, nearby(v:{x:number;z:number}) {if(!a)return undefined;return Math.hypot(v.x-a.discovery.x,v.z-a.discovery.z)<=3?a.discovery.id:a.hub.id;}, clear(){visitor=undefined;mark.setEnabled(false);pulse.setEnabled(false);}, own:()=>visitor };
}
