import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js';
import '@babylonjs/loaders/glTF/index.js';
import { heroFactory } from '../apps/client/src/hero.ts';

const stats=JSON.parse(readFileSync(new URL('../docs/metrics/night/generated-assets.json',import.meta.url),'utf8')) as {assets:{name:string}[]};
test('GLBs originais: winding glTF corresponde às normais e arquivos reais carregam sem recursos externos',async()=>{
  const engine=new NullEngine(),scene=new Scene(engine);
  try{for(const asset of stats.assets){
    const bytes=readFileSync(new URL(`../apps/client/public/assets/night/${asset.name}.glb`,import.meta.url)),length=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.subarray(20,20+length).toString()),binary=28+length;
    assert(!gltf.extensionsUsed);assert(!gltf.animations);assert(!gltf.cameras);assert(gltf.buffers.every((b:{uri?:string})=>!b.uri));
    const get=(i:number)=>{const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],offset=binary+(v.byteOffset??0)+(a.byteOffset??0);return {a,offset};};
    for(const mesh of gltf.meshes)for(const p of mesh.primitives){const pos=get(p.attributes.POSITION),normal=get(p.attributes.NORMAL),ind=get(p.indices);
      for(let t=0;t<ind.a.count;t+=3){const ix=[0,1,2].map(k=>bytes.readUInt32LE(ind.offset+(t+k)*4));const vertices=ix.map(i=>[0,1,2].map(k=>bytes.readFloatLE(pos.offset+(i*3+k)*4)));const u=vertices[1]!.map((v,k)=>v-vertices[0]![k]!),v=vertices[2]!.map((v,k)=>v-vertices[0]![k]!);const cross=[u[1]!*v[2]!-u[2]!*v[1]!,u[2]!*v[0]!-u[0]!*v[2]!,u[0]!*v[1]!-u[1]!*v[0]!];
        if(Math.hypot(...cross)<1e-7)continue;const n=[0,1,2].map(k=>bytes.readFloatLE(normal.offset+(ix[0]!*3+k)*4));assert(cross.reduce((sum,x,k)=>sum+x*n[k]!,0)>=-1e-5,asset.name+': face orientada para fora');
      }
    }
    const container=await LoadAssetContainerAsync(new Uint8Array(bytes),scene,{pluginExtension:'.glb'});assert(container.meshes.some(m=>m.getTotalVertices()>0));assert.equal(container.cameras.length,0);container.dispose();
  }}finally{scene.dispose();engine.dispose();}
});
test('herói original: hierarquia animada simples libera meshes/geometrias e reutiliza materiais',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),create=heroFactory(scene);
  try{for(let i=0;i<10;i++){const a=create('a',true),b=create('b',false);a.root.position.x=2;a.animate(50);assert(a.root.getChildMeshes().length>=12);a.root.dispose();b.root.dispose();assert.equal(scene.meshes.length,0);assert.equal(scene.geometries.length,0);assert.equal(scene.materials.length,7);}}finally{scene.dispose();engine.dispose();}
});
