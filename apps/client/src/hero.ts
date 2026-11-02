import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
/** Escultura original de protótipo. Sem rig/skin: pequenos movimentos por hierarquia. */
export function heroFactory(scene: Scene) {
  const palette = ['#346c8c','#e9b966','#d86e4e','#343a52','#ce926e','#f5e2b7','#47736b'].map((hex,i)=>{const m=new StandardMaterial(`hero-${i}`,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=Color3.Black();m.freeze();return m;});
  return (name: string, self: boolean) => {
    const root = new Mesh(name, scene);
    const part=(kind:'Sphere'|'Box'|'Capsule',p:number[],s:number[],color:number)=>{const m=kind==='Sphere'?MeshBuilder.CreateSphere(name,{diameter:1,segments:8},scene):kind==='Capsule'?MeshBuilder.CreateCapsule(name,{height:1,radius:.25,tessellation:8,subdivisions:1,capSubdivisions:2},scene):MeshBuilder.CreateBox(name,{size:1},scene);m.parent=root;m.position.set(p[0]!,p[1]!-.9,p[2]!);m.scaling.set(s[0]!,s[1]!,s[2]!);m.material=palette[color]!;return m;};
    part('Capsule',[0,1.02,0],[1.15,.75,.8],0);part('Box',[0,.67,0],[.59,.16,.37],1);
    const left=part('Capsule',[-.18,.36,0],[.6,.65,.6],3),right=part('Capsule',[.18,.36,0],[.6,.65,.6],3);
    part('Box',[-.18,.1,-.07],[.27,.22,.42],3);part('Box',[.18,.1,-.07],[.27,.22,.42],3);
    part('Sphere',[0,1.68,0],[.53,.62,.52],4);part('Sphere',[0,1.9,.04],[.65,.4,.61],3);
    part('Sphere',[-.24,1.72,.05],[.23,.38,.5],3);part('Sphere',[.24,1.72,.05],[.23,.38,.5],3);
    part('Box',[-.1,1.72,-.25],[.055,.075,.04],3);part('Box',[.1,1.72,-.25],[.055,.075,.04],3);
    part('Box',[0,1.38,0],[.68,.17,.5],self?2:6);
    const cape=part('Box',[0,1.03,.29],[.67,.86,.08],self?2:6);cape.rotation.x=-.12;
    for(const x of [-.39,.39]){part('Sphere',[x,1.25,0],[.32,.32,.42],1);part('Capsule',[x,.96,0],[.48,.58,.5],0);part('Sphere',[x,.7,-.03],[.2,.22,.23],4);}
    part('Box',[0,1.12,-.22],[.16,.26,.05],5);
    let phase=0,previousX=0,previousZ=0;
    return { root, animate(dt:number) { const dx=root.position.x-previousX,dz=root.position.z-previousZ,moving=Math.hypot(dx,dz)>.002; if(moving){root.rotation.y=Math.atan2(-dx,-dz);phase+=dt*.012;}left.rotation.x=moving?Math.sin(phase)*.35:0;right.rotation.x=-left.rotation.x;cape.rotation.x=-.12+(moving?Math.sin(phase)*.07:0);previousX=root.position.x;previousZ=root.position.z; } };
  };
}
