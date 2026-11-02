// Fontes originais paramétricas do protótipo. Sem downloads/arte de terceiros.
import fs from 'node:fs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder.js';
const assetsOnly=process.argv.includes('--assets-only');
if(fs.existsSync('content/regions/adventure.json')&&!process.argv.includes('--force')&&!assetsOnly)throw Error('Fonte adventure já existe; geração exige --force ou --assets-only explícito');
const engine = new NullEngine(), scene = new Scene(engine);
const colors = { stone:'#e8d5ac', trim:'#c5a575', roof:'#d96f43', blue:'#326d98', teal:'#3daea4', leaf:'#729d58', leafLight:'#9fbd6d', bark:'#78644d', dark:'#425e6c', gold:'#e9ba65', glow:'#72dfd2' };
let parts=[]; const stats=[];
function part(kind, options, xyz, scale, color, rotation=[0,0,0]) {
  const mesh=MeshBuilder[`Create${kind}`]('part',options,scene); mesh.position.set(...xyz);mesh.scaling.set(...scale);mesh.rotation.set(...rotation);mesh.bakeCurrentTransformIntoVertices();parts.push({mesh,color});
}
const box=(p,s,c,r)=>part('Box',{size:1},p,s,c,r);
const ball=(p,s,c)=>part('Sphere',{diameter:1,segments:6},p,s,c);
const cylinder=(p,s,c,top=1)=>part('Cylinder',{height:1,diameter:1,diameterTop:top,tessellation:10},p,s,c);
function save(name) {
  const gltf={asset:{version:'2.0',generator:'ISEKAI original parametric night prototypes'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]};const buffers=[];let offset=0,triangles=0;
  function buffer(data,target){const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength);const idx=gltf.bufferViews.length;gltf.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});buffers.push(bytes);offset+=bytes.length;if(offset%4){buffers.push(Buffer.alloc(4-offset%4));offset+=4-offset%4;}return idx;}
  function accessor(data,type,componentType,target,min,max){const index=gltf.accessors.length;gltf.accessors.push({bufferView:buffer(data,target),componentType,count:data.length/(type==='VEC3'?3:1),type,...(min?{min,max}:{})});return index;}
  for(const color of [...new Set(parts.map(p=>p.color))]) {
    const positions=[],normals=[],indices=[];
    for(const p of parts.filter(p=>p.color===color)){const v=p.mesh.getVerticesData('position'),n=p.mesh.getVerticesData('normal'),ix=p.mesh.getIndices(),base=positions.length/3;for(let i=0;i<v.length;i+=3){positions.push(v[i],v[i+1],-v[i+2]);normals.push(n[i],n[i+1],-n[i+2]);}for(let i=0;i<ix.length;i+=3)indices.push(base+ix[i],base+ix[i+1],base+ix[i+2]);}
    const min=[0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k))),max=[0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k)));
    const c=colors[color].slice(1),rgb=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)/255);gltf.materials.push({name:color,pbrMetallicRoughness:{baseColorFactor:[...rgb,1],metallicFactor:0,roughnessFactor:.95}});
    gltf.meshes.push({name:`${name}-${color}`,primitives:[{attributes:{POSITION:accessor(new Float32Array(positions),'VEC3',5126,34962,min,max),NORMAL:accessor(new Float32Array(normals),'VEC3',5126,34962)},indices:accessor(new Uint32Array(indices),'SCALAR',5125,34963),material:gltf.materials.length-1}]});
    gltf.nodes.push({mesh:gltf.meshes.length-1});gltf.scenes[0].nodes.push(gltf.nodes.length-1);triangles+=indices.length/3;
  }
  gltf.buffers[0].byteLength=offset;let json=Buffer.from(JSON.stringify(gltf));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const binary=Buffer.concat(buffers),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+binary.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const binHeader=Buffer.alloc(8);binHeader.writeUInt32LE(binary.length);binHeader.writeUInt32LE(0x004e4942,4);
  const file=`apps/client/public/assets/night/${name}.glb`;fs.mkdirSync('apps/client/public/assets/night',{recursive:true});fs.writeFileSync(file,Buffer.concat([header,json,binHeader,binary]));stats.push({name,triangles,materials:gltf.materials.length,bytes:fs.statSync(file).size});for(const p of parts)p.mesh.dispose();parts=[];
}
// Casa estreita, arcada vazada, árvore em massas e rochas de poucos polígonos.
box([0,2.3,0],[6,4.6,5],'stone');box([0,4.7,0],[6.7,.35,5.7],'trim');
part('Cylinder',{height:2,diameter:8,tessellation:4},[0,5.6,0],[1,.65,.85],'roof',[0,Math.PI/4,0]);
box([0,1.2,-2.53],[1.3,2.4,.15],'dark');for(const x of [-1.8,1.8]){box([x,2.8,-2.55],[.9,1.2,.14],'blue');box([x,2.1,-2.7],[1.2,.15,.4],'trim');}save('house');
for(const x of [-5,5]){box([x,4,0],[2,8,2.2],'stone');box([x,7.9,0],[2.5,.4,2.7],'trim');}
for(let i=0;i<9;i++){const a=i*Math.PI/8;box([Math.cos(a)*4.5,7.5+Math.sin(a)*3.4,0],[1.7,1.6,2.2],'stone',[0,0,a-Math.PI/2]);}box([0,11.7,0],[12,.6,2.7],'trim');save('arch');
cylinder([0,2,0],[.65,4,.65],'bark');ball([0,4.9,0],[4.5,4.8,4.2],'leaf');ball([-1.3,4,.4],[3.1,3.4,3.2],'leafLight');ball([1.2,5,1],[3.3,3.8,3.4],'leafLight');save('tree');
part('Sphere',{segments:3,diameter:1},[0,.8,0],[3,2,2.5],'trim');save('rock');
cylinder([0,.2,0],[4,.4,4],'stone');cylinder([0,.55,0],[2.9,.35,2.9],'gold');
for(const x of [-1.5,1.5])cylinder([x,2,0],[.35,3,.35],'trim');ball([0,2.2,0],[1,1.8,1],'glow');part('Torus',{diameter:2.2,thickness:.13,tessellation:20},[0,2.1,0],[1,1,1],'gold',[Math.PI/2,0,0]);save('relic');
cylinder([0,.2,0],[5,.4,5],'stone');cylinder([0,.5,0],[3,.3,3],'teal');cylinder([0,1.4,0],[.5,2,.5],'gold');ball([0,2.6,0],[1.3,1.3,1.3],'glow');save('beacon');
box([0,1.25,0],[1.7,2,1],'stone');ball([0,2.6,0],[1.25,1.2,1.1],'dark');box([0,2.65,-.58],[.7,.15,.1],'glow');
for(const x of [-1,1]){ball([x,1.9,0],[.7,.9,.8],'gold');box([x,1.1,0],[.45,1.3,.5],'trim');box([x*.5,.3,0],[.65,.6,1.1],'dark');}save('sentinel');
cylinder([0,2.5,0],[.12,5,.12],'gold');box([.75,3.9,0],[1.4,2,.06],'blue');box([.75,3.8,-.04],[.2,1.2,.06],'gold');save('banner');
box([0,-.04,0],[3.5,.08,2.7],'stone');box([0,.01,0],[.12,.025,2.5],'trim');save('paving');
const objects=[],colliders=[],assets=stats.map(s=>({id:`night-${s.name}`,path:`assets/night/${s.name}.glb`}));
function add(id,asset,x,z,y=0,s=1,yaw=0,linkedColliders){objects.push({id,kind:'asset',assetId:`night-${asset}`,transform:{position:{x,y,z},rotationY:yaw,scale:typeof s==='number'?{x:s,y:s,z:s}:s},...(linkedColliders?{colliders:linkedColliders}:{})});}
function solid(id,x,z,width,depth,height){colliders.push({id,x,z,width,depth,height});objects.push({id:`visual-${id}`,kind:'collider',colliderId:id});}
add('hub','beacon',-18,-26);add('discovery','relic',19,28);add('sentinel','sentinel',-4,27);
for(const [i,x,z,yaw] of [[0,-29,-24,0],[1,-29,-12,0],[2,0,-35,0],[3,12,-35,0]]){add(`house-${i}`,'house',x,z,0,1,yaw,[`house-body-${i}`]);solid(`house-body-${i}`,x,z,5.7,4.6,4.5);}
for(let i=0;i<6;i++)add(`walk-plaza-${i}`,'paving',-18+(i%3-1)*4,-26+Math.floor(i/3)*4);
const path=[[-18,-18],[-15,-12],[-11,-6],[-7,0],[-2,5],[4,10],[10,16],[15,22]];
for(const [i,[x,z]]of path.entries()){add(`path-${i}`,'paving',x,z,0,.85,.6);if(i%2===0)add(`flag-${i}`,'banner',x+3,z,0,.65);}
for(const [i,[x,z,s]] of [[-32,-3,1.3],[-27,10,1.1],[-20,18,1.5],[31,19,1.2],[31,34,1.5],[14,40,1.1],[3,-22,1.15],[26,1,1.3],[-33,35,1.3],[-1,40,1.2]].entries())add(`tree-${i}`,'tree',x,z,0,s);
for(let i=0;i<8;i++)add(`rock-${i}`,'rock',-32+i*9,45,0,1.5+(i%3)*.35);
add('trail-arch','arch',-5,2,0,.9,0,['arch-left','arch-right']); // colunas laterais sem fechar o caminho
solid('arch-left',-9.5,2,1.8,2,7.2);solid('arch-right',-.5,2,1.8,2,7.2);
for(let i=0;i<5;i++)add(`monument-${i}`,'arch',-32+i*18,65,0,1.65);
add('banner-hub','banner',-23,-26);add('banner-relic','banner',24,28);
const spawns=Array.from({length:30},(_,i)=>({id:`spawn-${String(i+1).padStart(2,'0')}`,x:-18+(i%6-2.5)*1.4,z:-29-Math.floor(i/6)*1.3}));
const content={formatVersion:2,id:'garden-echo-prototype',bounds:{width:88,depth:104},spawns,colliders,assets,presentation:{background:'#92c5df',ground:'#a8b98b',colliderColor:'#dfcba7',light:{direction:{x:-.4,y:1,z:-.6},intensity:1.1},objects},prototype:{hubId:'hub',discoveryId:'discovery',sentinelId:'sentinel',tuning:{dashDistance:3.5,dashCooldownMs:2200,powerRange:11,powerCooldownMs:2800,maxHP:100,enemyHP:180,powerDamage:30,attackDamage:35,windupMs:1200,attackRadius:2.5,attackIntervalMs:3200}}};
if(!assetsOnly)fs.writeFileSync('content/regions/adventure.json',JSON.stringify(content,null,2)+'\n');fs.mkdirSync('docs/metrics/night',{recursive:true});fs.writeFileSync('docs/metrics/night/generated-assets.json',JSON.stringify({original:true,source:'scripts/create-night-content.mjs',reference:'content/reference/direction-d.png (fornecida pelo usuário)',assets:stats,objects:objects.length},null,2)+'\n');
console.log(stats);scene.dispose();engine.dispose();
