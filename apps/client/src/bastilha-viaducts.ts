import type { Scene } from '@babylonjs/core/scene.js';
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js';

export type ViaductMaterialKind = 'stone' | 'road' | 'iron' | 'brass' | 'ember';

export interface ViaductSpec {
  id: 'norte' | 'sul';
  name: string;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  deckY: number;
  foundationY: number;
  spans: number;
  rampLength: number;
  deckWidth: number;
}

export interface ViaductBoxPart {
  material: ViaductMaterialKind;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
}

export const BASTILHA_VIADUCTS: readonly ViaductSpec[] = [
  {
    id: 'norte',
    name: 'Viaduto da Alta Forja (Norte)',
    startX: 1800,
    startZ: -2800,
    endX: 3700,
    endZ: -3300,
    deckY: 185.5,
    foundationY: -112,
    spans: 7,
    rampLength: 55,
    deckWidth: 26,
  },
  {
    id: 'sul',
    name: 'Viaduto do Fiorde (Sul)',
    startX: 550,
    startZ: -4250,
    endX: 3650,
    endZ: -4600,
    deckY: 157.5,
    foundationY: -112,
    spans: 11,
    rampLength: 55,
    deckWidth: 26,
  },
] as const;

interface Frame {
  spec: ViaductSpec;
  length: number;
  fx: number;
  fz: number;
  rx: number;
  rz: number;
  rotY: number;
}

function viaductFrame(spec: ViaductSpec): Frame {
  const dx = spec.endX - spec.startX;
  const dz = spec.endZ - spec.startZ;
  const length = Math.hypot(dx, dz);
  const fx = dx / length;
  const fz = dz / length;
  return { spec, length, fx, fz, rx: -fz, rz: fx, rotY: Math.atan2(fx, fz) };
}

const VIADUCT_FRAMES = BASTILHA_VIADUCTS.map(viaductFrame);

/** Retorna a cota caminhavel do tabuleiro ou rampa do viaduto em (x, z), ou null se estiver fora. */
export function viaductDeckY(x: number, z: number): number | null {
  for (const frame of VIADUCT_FRAMES) {
    const { spec, length, fx, fz, rx, rz } = frame;
    const dx = x - spec.startX;
    const dz = z - spec.startZ;
    const along = dx * fx + dz * fz;
    const across = Math.abs(dx * rx + dz * rz);
    if (across > spec.deckWidth * 0.5 + 1.5) continue;
    if (along >= 0 && along <= length) return spec.deckY;
    if (along >= -spec.rampLength && along < 0) {
      const t = (along + spec.rampLength) / spec.rampLength;
      return spec.deckY - 3.0 * (1 - t);
    }
    if (along > length && along <= length + spec.rampLength) {
      const t = 1 - (along - length) / spec.rampLength;
      return spec.deckY - 3.0 * (1 - t);
    }
  }
  return null;
}

export function buildViaductParts(): ViaductBoxPart[] {
  const parts: ViaductBoxPart[] = [];

  for (const frame of VIADUCT_FRAMES) {
    const { spec, length, fx, fz, rx, rz, rotY } = frame;
    const deckY = spec.deckY;
    const roadY = deckY - 0.5;
    const girderTop = deckY - 1.0;
    const girderBottom = deckY - 7.5;
    const abutmentBottom = deckY - 45.0;
    const spanLen = length / spec.spans;
    const halfW = spec.deckWidth * 0.5;

    const pushLocal = (
      material: ViaductMaterialKind,
      along: number,
      across: number,
      yCenter: number,
      sx: number,
      sy: number,
      sz: number,
      tiltX = 0,
      tiltZ = 0,
    ) => {
      parts.push({
        material,
        x: spec.startX + fx * along + rx * across,
        y: yCenter,
        z: spec.startZ + fz * along + rz * across,
        sx,
        sy,
        sz,
        rotY,
        tiltX,
        tiltZ,
      });
    };

    const addVertical = (
      material: ViaductMaterialKind,
      along: number,
      across: number,
      yMin: number,
      yMax: number,
      sx: number,
      sz: number,
    ) => {
      const sy = yMax - yMin;
      if (sy <= 0.1) return;
      pushLocal(material, along, across, (yMin + yMax) * 0.5, sx, sy, sz);
    };

    // 1. Cabeceiras fortificadas, rampas de acesso e porticos de entrada (t=0 e t=length)
    for (const isEnd of [false, true]) {
      const a0 = isEnd ? length : 0;
      const outDir = isEnd ? 1 : -1;

      // Bastiao de cabeceira profundamente cravado no plato rochoso
      addVertical('stone', a0 + outDir * 14, 0, abutmentBottom, deckY - 0.8, 38, 44);
      addVertical('iron', a0 + outDir * 14, 0, deckY - 10, deckY - 7.5, 40, 46);

      // Rampa inclinada conectando o chao do plato (deckY - 3m) ao tabuleiro sem degrau
      const rampCenter = a0 + outDir * (spec.rampLength * 0.5);
      const rampTilt = outDir * Math.atan2(3.0, spec.rampLength); // down toward outer end when outDir=+1 (+pitch tilts +Z down)
      pushLocal('road', rampCenter, 0, deckY - 1.9, spec.deckWidth - 2, 1.0, spec.rampLength + 4, rampTilt, 0);
      pushLocal('stone', rampCenter, 0, deckY - 6.0, spec.deckWidth + 4, 8.0, spec.rampLength + 6, rampTilt, 0);
      for (const side of [-1, 1] as const) {
        pushLocal('stone', rampCenter, side * halfW, deckY - 0.3, 2.2, 2.4, spec.rampLength + 4, rampTilt, 0);
      }

      // Portico monumental de ferro, basalto, bronze e braseiros na entrada
      const gateAlong = a0 - outDir * 6;
      for (const side of [-1, 1] as const) {
        const gAcross = side * (halfW + 1.8);
        addVertical('stone', gateAlong, gAcross, deckY - 4, deckY + 26, 7.2, 8.5);
        addVertical('brass', gateAlong, gAcross, deckY + 14, deckY + 16.2, 8.0, 9.2);
        addVertical('iron', gateAlong, gAcross, deckY + 26, deckY + 30.5, 6.0, 6.8);
        addVertical('ember', gateAlong, gAcross, deckY + 30.5, deckY + 33.0, 3.6, 3.6);
      }
      addVertical('iron', gateAlong, 0, deckY + 19, deckY + 24.5, spec.deckWidth + 6, 4.4);
      addVertical('brass', gateAlong, 0, deckY + 20.8, deckY + 22.8, spec.deckWidth + 7, 5.0);
    }

    // 2. Tabuleiro contínuo, viga-caixao, parapeitos e postes ao longo dos vaos
    const segStep = length / (spec.spans * 2);
    for (let s = 0; s < spec.spans * 2; s++) {
      const aMid = (s + 0.5) * segStep;
      addVertical('road', aMid, 0, deckY - 1.0, deckY, spec.deckWidth - 2.2, segStep + 0.8);
      addVertical('stone', aMid, 0, girderBottom, girderTop, spec.deckWidth + 2.4, segStep + 0.8);
      for (const side of [-1, 1] as const) {
        addVertical('iron', aMid, side * (halfW + 1.5), girderBottom + 0.8, girderTop - 0.6, 1.4, segStep + 0.8);
        addVertical('stone', aMid, side * halfW, deckY - 0.5, deckY + 2.2, 2.0, segStep + 0.8);
        addVertical('brass', aMid, side * halfW, deckY + 2.2, deckY + 2.9, 2.3, segStep + 0.8);
      }
    }

    // 3. Pilares monumentais escalonados ate foundationY = -112m (sem partes flutuantes)
    const sapataTop = -25.0;
    const capitelBottom = deckY - 50.0;
    for (let p = 1; p < spec.spans; p++) {
      const pa = p * spanLen;
      addVertical('stone', pa, 0, spec.foundationY, sapataTop, 36, 24);
      addVertical('stone', pa, 0, sapataTop, capitelBottom, 31, 15);
      addVertical('stone', pa, 0, capitelBottom, girderBottom + 0.5, 34, 21);
      addVertical('brass', pa, 0, capitelBottom - 1.5, capitelBottom + 2.0, 35.5, 22.5);
      addVertical('iron', pa, 0, girderBottom - 4.0, girderBottom + 0.5, 35, 22);

      // Contrafortes laterais em ferro + nichos de braseiro acima da pista
      for (const side of [-1, 1] as const) {
        addVertical('iron', pa, side * 16.5, sapataTop, deckY + 6.5, 4.2, 9.0);
        addVertical('stone', pa, side * (halfW + 1.2), deckY + 2.0, deckY + 8.5, 3.8, 5.2);
        addVertical('brass', pa, side * (halfW + 1.2), deckY + 8.5, deckY + 9.8, 4.4, 5.8);
        addVertical('ember', pa, side * (halfW + 1.2), deckY + 9.8, deckY + 12.2, 2.6, 2.6);
      }
    }

    // 4. Arcos parabolicos segmentados + montantes verticais fechando cada vao estruturalmente
    const archSamples = 8;
    const springY = deckY - 46.0;
    const crownY = deckY - 8.5;
    const archY = (u: number) => crownY - (crownY - springY) * Math.pow(2 * u - 1, 2);

    for (let s = 0; s < spec.spans; s++) {
      const spanStart = s * spanLen;
      for (let k = 0; k < archSamples; k++) {
        const u0 = k / archSamples;
        const u1 = (k + 1) / archSamples;
        const a0 = spanStart + u0 * spanLen;
        const a1 = spanStart + u1 * spanLen;
        const y0 = archY(u0);
        const y1 = archY(u1);
        const da = a1 - a0;
        const dy = y1 - y0;
        const segLen = Math.hypot(da, dy);
        // Em Babylon LH, pitch negativo inclina +Z local para +Y
        const pitch = -Math.atan2(dy, da);

        pushLocal('stone', (a0 + a1) * 0.5, 0, (y0 + y1) * 0.5, spec.deckWidth + 0.5, 5.8, segLen + 3.0, pitch, 0);
        for (const side of [-1, 1] as const) {
          pushLocal('iron', (a0 + a1) * 0.5, side * (halfW + 0.9), (y0 + y1) * 0.5 - 0.8, 1.8, 3.2, segLen + 3.0, pitch, 0);
        }

        // Montantes verticais ligando o arco a viga-caixao do tabuleiro
        if (k > 0 && k < archSamples) {
          const spandrelA = a0;
          const spandrelBaseY = y0 + 1.2;
          if (girderBottom - spandrelBaseY > 1.5) {
            for (const side of [-1, 1] as const) {
              addVertical('stone', spandrelA, side * (halfW - 2.2), spandrelBaseY, girderBottom + 0.8, 3.4, 4.2);
              addVertical('brass', spandrelA, side * (halfW - 2.2), girderBottom - 1.2, girderBottom + 0.2, 4.0, 4.8);
            }
          }
        }
      }
      // Chave central de bronze no topo de cada arco
      pushLocal('brass', spanStart + spanLen * 0.5, 0, crownY + 0.4, spec.deckWidth + 2.6, 4.4, 8.0);
    }

    // Evitar unused warning de roadY enquanto documenta referencia vertical
    void roadY;
  }

  return parts;
}

const MATERIAL_SPECS: Record<
  ViaductMaterialKind,
  { diffuse: string; specular?: string; emissive?: string }
> = {
  stone: { diffuse: '#5c524d' },
  road: { diffuse: '#7e766b' },
  iron: { diffuse: '#2c2f34', specular: '#4b5058' },
  brass: { diffuse: '#b88b4a', specular: '#e0ba78', emissive: '#33200a' },
  ember: { diffuse: '#ff9442', emissive: '#e86418' },
};

export function createBastilhaViaducts(scene: Scene) {
  const parts = buildViaductParts();
  const grouped = new Map<ViaductMaterialKind, number[]>();
  for (const kind of Object.keys(MATERIAL_SPECS) as ViaductMaterialKind[]) grouped.set(kind, []);

  for (const part of parts) {
    const mat = Matrix.Compose(
      new Vector3(part.sx, part.sy, part.sz),
      Quaternion.RotationYawPitchRoll(part.rotY, part.tiltX, part.tiltZ),
      new Vector3(part.x, part.y, part.z),
    );
    grouped.get(part.material)!.push(...mat.m);
  }

  const meshes: Mesh[] = [];
  const materials: StandardMaterial[] = [];

  for (const kind of Object.keys(MATERIAL_SPECS) as ViaductMaterialKind[]) {
    const raw = grouped.get(kind)!;
    if (!raw.length) continue;
    const spec = MATERIAL_SPECS[kind];
    const mat = new StandardMaterial(`viaduct-${kind}-mat`, scene);
    mat.diffuseColor = Color3.FromHexString(spec.diffuse);
    mat.specularColor = spec.specular ? Color3.FromHexString(spec.specular) : Color3.Black();
    if (spec.emissive) mat.emissiveColor = Color3.FromHexString(spec.emissive);
    mat.freeze();
    materials.push(mat);

    const mesh = CreateBox(`bastilha-viaduct-${kind}`, { size: 1 }, scene);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.receiveShadows = kind !== 'ember';
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.thinInstanceSetBuffer('matrix', new Float32Array(raw), 16, true);
    meshes.push(mesh);
  }

  return {
    shadowMeshes: meshes as readonly Mesh[],
    dispose() {
      for (const mesh of meshes) mesh.dispose();
      for (const mat of materials) mat.dispose();
    },
  };
}
