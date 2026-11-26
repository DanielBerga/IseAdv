import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js';
import { Ray } from '@babylonjs/core/Culling/ray.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import '@babylonjs/loaders/glTF/index.js';
import { PLAYABLE_RACES } from '@isekai/shared';
import { heroFactory } from '../apps/client/src/hero.ts';
import { RegionAssets } from '../apps/client/src/assets.ts';

const stats=JSON.parse(readFileSync(new URL('../docs/metrics/night/generated-assets.json',import.meta.url),'utf8')) as {assets:{name:string}[]};
const HERO_PARTS=['torso','belt','emblem','collar','cape','head','hair','eyes','ponytail','arm_l','arm_r','blade_l','blade_r','leg_l','leg_r'];

test('GLBs originais: winding glTF corresponde às normais e arquivos reais carregam sem recursos externos',async()=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  try{for(const name of [...stats.assets.map(a=>a.name),'hero']){
    const bytes=readFileSync(new URL(`../apps/client/public/assets/night/${name}.glb`,import.meta.url)),length=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.subarray(20,20+length).toString()),binary=28+length;
    assert(!gltf.extensionsUsed);assert(!gltf.animations);assert(!gltf.cameras);assert(gltf.buffers.every((b:{uri?:string})=>!b.uri));
    if(name==='hero'){
      const nodeNames=new Set((gltf.nodes as {name?:string}[]).map(n=>n.name));
      for(const part of HERO_PARTS)assert(nodeNames.has(part),`hero.glb sem nó ${part}`);
    }
    const get=(i:number)=>{const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],offset=binary+(v.byteOffset??0)+(a.byteOffset??0);return {a,offset};};
    for(const mesh of gltf.meshes)for(const p of mesh.primitives){const pos=get(p.attributes.POSITION),normal=get(p.attributes.NORMAL),ind=get(p.indices);
      const readIdx=(k:number)=>ind.a.componentType===5123?bytes.readUInt16LE(ind.offset+k*2):bytes.readUInt32LE(ind.offset+k*4);
      for(let t=0;t<ind.a.count;t+=3){const ix=[0,1,2].map(k=>readIdx(t+k));const vertices=ix.map(i=>[0,1,2].map(k=>bytes.readFloatLE(pos.offset+(i*3+k)*4)));const u=vertices[1]!.map((v,k)=>v-vertices[0]![k]!),v=vertices[2]!.map((v,k)=>v-vertices[0]![k]!);const cross=[u[1]!*v[2]!-u[2]!*v[1]!,u[2]!*v[0]!-u[0]!*v[2]!,u[0]!*v[1]!-u[1]!*v[0]!];
        if(Math.hypot(...cross)<1e-7)continue;const n=[0,1,2].map(k=>bytes.readFloatLE(normal.offset+(ix[0]!*3+k)*4));assert(cross.reduce((sum,x,k)=>sum+x*n[k]!,0)>=-1e-5,name+': face orientada para fora');
      }
    }
    const container=await LoadAssetContainerAsync(new Uint8Array(bytes),scene,{pluginExtension:'.glb'});assert(container.meshes.some(m=>m.getTotalVertices()>0));assert.equal(container.cameras.length,0);container.dispose();
  }}finally{scene.dispose();engine.dispose();}
});

test('herói original (hero.glb): idle/corrida/dash/pulso, hierarquia libera meshes/geometrias e reutiliza materiais',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),create=heroFactory(scene);
  try{for(let i=0;i<10;i++){
    const a=create('a',true),b=create('b',false);
    assert(a.root.getChildMeshes().length>=12);
    assert.equal(a.root.getChildMeshes().find(m=>m.name==='a-cape-0')?.material?.name,'hero-2');
    assert.equal(b.root.getChildMeshes().find(m=>m.name==='b-cape-0')?.material?.name,'hero-6');
    a.animate(50);
    a.root.position.x=0.3;a.animate(50);
    a.animate(50,{dash:true});
    assert(a.root.rotation.x<0,'dash inclina tronco à frente');
    assert(a.root.getChildMeshes().find(m=>m.name==='a-arm_l')!.rotation.x<0,'dash projeta lâminas para trás');
    a.animate(50,{pulse:true});
    assert(a.root.getChildMeshes().find(m=>m.name==='a-arm_l')!.rotation.x>0,'pulso ergue lâminas à frente');
    a.root.dispose();b.root.dispose();
    assert.equal(scene.meshes.length,0);assert.equal(scene.geometries.length,0);assert.equal(scene.materials.length,7);
  }}finally{scene.dispose();engine.dispose();}
});

test('WB-2 raças 3D: silhueta e paleta distinta por raça preserva humano e os 7 materiais compartilhados',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),create=heroFactory(scene);
  try{
    const h=create('h',true,'humano'),o=create('o',false,'ogro');
    assert.equal(h.root.scaling.x,1);assert.equal(h.root.scaling.y,1);
    assert.equal(h.root.getChildMeshes().find(m=>m.name==='h-cape-0')?.material?.name,'hero-2');
    assert(o.root.scaling.y>1.1,'ogro mais alto que humano');
    assert.equal(o.root.getChildMeshes().find(m=>m.name==='o-cape-0')?.material?.name,'hero-6');
    o.setRace('anao');
    assert(o.root.scaling.y<0.85,'anão mais baixo que humano');
    for(const race of PLAYABLE_RACES){o.setRace(race);assert(o.root.getChildMeshes().length>=12);}
    h.root.dispose();o.root.dispose();
    assert.equal(scene.meshes.length,0);assert.equal(scene.geometries.length,0);assert.equal(scene.materials.length,7);
  }finally{scene.dispose();engine.dispose();}
});

test('modelo base do Continente dos Ecos (continent-base.glb): GLB válido, normais consistentes e elevação orientada', async () => {
  const bytes = readFileSync(new URL('../apps/client/public/assets/continent/continent-base.glb', import.meta.url));
  const length = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + length).toString()), binary = 28 + length;
  assert(!gltf.extensionsUsed); assert(!gltf.animations); assert(!gltf.cameras); assert(!gltf.skins);
  assert(gltf.buffers.every((b: { uri?: string }) => !b.uri));
  assert.equal(gltf.materials.length, 2);
  const get = (i: number) => { const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView], offset = binary + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return { a, offset }; };
  for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
    const pos = get(p.attributes.POSITION), normal = get(p.attributes.NORMAL), ind = get(p.indices);
    const readIdx = (k: number) => ind.a.componentType === 5121 ? bytes.readUInt8(ind.offset + k) : ind.a.componentType === 5123 ? bytes.readUInt16LE(ind.offset + k * 2) : bytes.readUInt32LE(ind.offset + k * 4);
    for (let t = 0; t < ind.a.count; t += 3) {
      const ix = [0, 1, 2].map(k => readIdx(t + k));
      const vertices = ix.map(i => [0, 1, 2].map(k => bytes.readFloatLE(pos.offset + (i * 3 + k) * 4)));
      const u = vertices[1]!.map((v, k) => v - vertices[0]![k]!), v = vertices[2]!.map((v, k) => v - vertices[0]![k]!);
      const cross = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      if (Math.hypot(...cross) < 1e-7) continue;
      const n = [0, 1, 2].map(k => bytes.readFloatLE(normal.offset + (ix[0]! * 3 + k) * 4));
      assert(cross.reduce((sum, x, k) => sum + x * n[k]!, 0) >= -1e-5, 'face do continente orientada para fora');
    }
  }
  const engine = new NullEngine(), scene = new Scene(engine);
  const pool = new RegionAssets(scene, () => LoadAssetContainerAsync(new Uint8Array(bytes), scene, { pluginExtension: '.glb' }));
  try {
    const lease = await pool.acquire('assets/continent/continent-base.glb', 'continent-base', { position: { x: 0, y: 0, z: 0 }, rotationY: Math.PI, scale: { x: 1, y: 1, z: 1 } });
    const meshes = lease.root.getChildMeshes();
    for (const m of meshes) m.computeWorldMatrix(true);
    const sampleY = (x: number, z: number) => new Ray(new Vector3(x, 40, z), new Vector3(0, -1, 0), 60).intersectsMeshes(meshes)[0]?.pickedPoint?.y;
    assert(Math.abs((sampleY(0, 0) ?? 99)) < 0.05, 'Convergenia em (0, 0) deve estar nivelada em Y = 0');
    assert((sampleY(52, 19) ?? 0) > 4, 'Planalto da Alvorada elevado a Leste');
    assert((sampleY(-60, -18) ?? 99) < 0, 'Salina das Miragens rebaixada a Sudoeste');
    assert((sampleY(40, 48) ?? 0) > 5, 'Geleira do Relógio Parado elevada a Nordeste');
    lease.dispose();
  } finally { pool.dispose(); scene.dispose(); engine.dispose(); }
});
