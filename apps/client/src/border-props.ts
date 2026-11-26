import type { Scene } from '@babylonjs/core/scene.js';
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { sampleBiomeWeights, terrainNoise2d } from './terrain-biomes.js';

export type BorderPropKind = 'portalPillar' | 'portalCrystal' | 'iceSaltShard' | 'basaltSpike' | 'umbraCluster';

export interface BorderPassage {
  id: string;
  x: number;
  z: number;
  dx: number;
  dz: number;
}

export interface BorderPlacement {
  kind: BorderPropKind;
  x: number;
  z: number;
  yOffset: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
}

export const BORDER_PASSAGES: readonly BorderPassage[] = [
  // 6 Gargantas de Convergenia
  { id: 'conv-planalto', x: 1900, z: 1350, dx: 1400, dz: 350 },
  { id: 'conv-geleira', x: 900, z: 2100, dx: 600, dz: 1400 },
  { id: 'conv-mata', x: -1150, z: 1650, dx: -950, dz: 550 },
  { id: 'conv-umbria', x: -2100, z: 650, dx: -1900, dz: 500 },
  { id: 'conv-salina', x: -2100, z: -700, dx: -1100, dz: -400 },
  { id: 'conv-bastilha', x: 1600, z: -950, dx: 1900, dz: -600 },
  // 9 Passagens inter-regionais
  { id: 'planalto-geleira', x: 3800, z: 3200, dx: 200, dz: 800 },
  { id: 'planalto-bastilha', x: 4950, z: -800, dx: -100, dz: -1100 },
  { id: 'geleira-mata', x: 850, z: 3950, dx: -1000, dz: 100 },
  { id: 'mata-umbria-n', x: -4850, z: 3270, dx: -1050, dz: 50 },
  { id: 'mata-umbria-s', x: -4000, z: 1150, dx: -1350, dz: 400 },
  { id: 'umbria-salina', x: -6440, z: -150, dx: -120, dz: -630 },
  { id: 'salina-bastilha', x: -2200, z: -2250, dx: 650, dz: -250 },
  { id: 'bastilha-cicatriz', x: 5550, z: -3300, dx: 600, dz: -500 },
  { id: 'cicatriz-brecha', x: 6800, z: -3950, dx: 650, dz: -250 },
] as const;

const PROTECTED_SPAWNS: readonly [number, number][] = [
  [0, 0],
  [4400, 1600],
  [-3200, 3150],
  [5200, -2050],
];

export function generateBorderPlacements(): BorderPlacement[] {
  const out: BorderPlacement[] = [];

  // Ideia 2: Marcos e portais de convergencia nas gargantas e passagens entre regioes
  for (const p of BORDER_PASSAGES) {
    const len = Math.hypot(p.dx, p.dz) || 1;
    const fx = p.dx / len;
    const fz = p.dz / len;
    const rx = -fz;
    const rz = fx;
    const rotY = Math.atan2(fx, fz);

    for (const side of [-1, 1] as const) {
      out.push({
        kind: 'portalPillar',
        x: p.x + rx * side * 11,
        z: p.z + rz * side * 11,
        yOffset: 0,
        sx: 3.2,
        sy: 22,
        sz: 3.2,
        rotY,
        tiltX: 0,
        tiltZ: side * 0.14,
      });
    }
    out.push({
      kind: 'portalCrystal',
      x: p.x,
      z: p.z,
      yOffset: 23,
      sx: 2.8,
      sy: 6.5,
      sz: 2.8,
      rotY,
      tiltX: 0.25,
      tiltZ: 0.18,
    });
  }

  // Ideia 3: Detritos contrastantes e fragmentos geologicos exatamente sobre as linhas de sutura
  const step = 480;
  for (let gx = -10500; gx <= 10500; gx += step) {
    for (let gz = -6200; gz <= 6000; gz += step) {
      const jx = (terrainNoise2d(gx * 0.013 + 5.2, gz * 0.013 - 2.9) - 0.5) * step * 0.72;
      const jz = (terrainNoise2d(gx * 0.013 - 8.1, gz * 0.013 + 6.7) - 0.5) * step * 0.72;
      const px = gx + jx;
      const pz = gz + jz;

      if (Math.hypot(px, pz) < 1850) continue;
      if (PROTECTED_SPAWNS.some(([sx, sz]) => Math.hypot(px - sx, pz - sz) < 140)) continue;
      if (BORDER_PASSAGES.some(bp => Math.hypot(px - bp.x, pz - bp.z) < 42)) continue;

      const { weights, seam } = sampleBiomeWeights(px, pz, 850);
      if (seam <= 0.32) continue;

      const wSalina = weights[1]!;
      const wUmbria = weights[2]!;
      const wGeleira = weights[3]!;
      const wCicatriz = weights[4]!;
      const wMata = weights[6]!;
      const wBastilha = weights[7]!;

      let kind: BorderPropKind = 'basaltSpike';
      if (wGeleira > 0.22 || wSalina > 0.22) kind = 'iceSaltShard';
      else if (wBastilha > 0.22 || wCicatriz > 0.22) kind = 'basaltSpike';
      else if (wUmbria > 0.22 || wMata > 0.22) kind = 'umbraCluster';

      const subCount = seam > 0.62 ? 2 : 1;
      for (let k = 0; k < subCount; k++) {
        const seedA = terrainNoise2d(px * 0.037 + k * 19.3, pz * 0.037 - 4.1);
        const seedB = terrainNoise2d(px * 0.053 - 7.8, pz * 0.053 + k * 23.7);
        const ox = k === 0 ? 0 : (seedA - 0.5) * 28;
        const oz = k === 0 ? 0 : (seedB - 0.5) * 28;
        const scaleH = 8 + seedA * 14;
        const scaleW = 2.4 + seedB * 3.4;
        out.push({
          kind,
          x: px + ox,
          z: pz + oz,
          yOffset: 0,
          sx: scaleW,
          sy: scaleH,
          sz: scaleW * (0.75 + seedA * 0.4),
          rotY: seedA * Math.PI * 2,
          tiltX: (seedB - 0.5) * 0.65,
          tiltZ: (seedA - 0.5) * 0.65,
        });
      }
    }
  }

  return out;
}

const MASTER_SPECS: Record<
  BorderPropKind,
  { diffuse: string; emissive?: string; diameterTop: number; diameterBottom: number; tessellation: number }
> = {
  portalPillar: { diffuse: '#c2bca8', diameterTop: 0.45, diameterBottom: 1.0, tessellation: 6 },
  portalCrystal: { diffuse: '#7de6d2', emissive: '#2e8a7d', diameterTop: 0.05, diameterBottom: 1.0, tessellation: 4 },
  iceSaltShard: { diffuse: '#cce6f2', emissive: '#1d3642', diameterTop: 0.12, diameterBottom: 1.0, tessellation: 5 },
  basaltSpike: { diffuse: '#403634', diameterTop: 0.18, diameterBottom: 1.0, tessellation: 5 },
  umbraCluster: { diffuse: '#3c4b52', emissive: '#241b36', diameterTop: 0.62, diameterBottom: 1.0, tessellation: 5 },
};

export function createContinentBorderProps(scene: Scene) {
  const pending = generateBorderPlacements();
  const masters = new Map<BorderPropKind, Mesh>();
  const materials: StandardMaterial[] = [];
  const buffers = new Map<BorderPropKind, number[]>();

  for (const kind of Object.keys(MASTER_SPECS) as BorderPropKind[]) {
    const spec = MASTER_SPECS[kind];
    const mat = new StandardMaterial(`border-${kind}-mat`, scene);
    mat.diffuseColor = Color3.FromHexString(spec.diffuse);
    mat.specularColor = Color3.Black();
    if (spec.emissive) mat.emissiveColor = Color3.FromHexString(spec.emissive);
    mat.freeze();
    materials.push(mat);

    const mesh = CreateCylinder(
      `border-${kind}`,
      { height: 1, diameterTop: spec.diameterTop, diameterBottom: spec.diameterBottom, tessellation: spec.tessellation },
      scene,
    );
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.setEnabled(false);
    masters.set(kind, mesh);
    buffers.set(kind, []);
  }

  function update(heightAt: (x: number, z: number) => number | null): void {
    if (!pending.length) return;
    const dirty = new Set<BorderPropKind>();

    for (let i = pending.length - 1; i >= 0; i--) {
      const item = pending[i]!;
      const y = heightAt(item.x, item.z);
      if (y === null) continue;

      pending.splice(i, 1);
      if (y <= -58) continue;

      const centerY = item.kind === 'portalCrystal' ? y + item.yOffset : y + item.sy * 0.5 - 2.5;
      const mat = Matrix.Compose(
        new Vector3(item.sx, item.sy, item.sz),
        Quaternion.RotationYawPitchRoll(item.rotY, item.tiltX, item.tiltZ),
        new Vector3(item.x, centerY, item.z),
      );
      const target = buffers.get(item.kind)!;
      target.push(...mat.m);
      dirty.add(item.kind);
    }

    for (const kind of dirty) {
      const mesh = masters.get(kind)!;
      const raw = buffers.get(kind)!;
      if (!raw.length) continue;
      mesh.setEnabled(true);
      mesh.thinInstanceSetBuffer('matrix', new Float32Array(raw), 16, true);
    }
  }

  return {
    shadowMeshes: [...masters.values()],
    update,
    dispose() {
      pending.length = 0;
      for (const mesh of masters.values()) mesh.dispose();
      masters.clear();
      for (const mat of materials) mat.dispose();
      materials.length = 0;
    },
  };
}
