import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder.js';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import type { PlayableRaceId } from '@isekai/shared';

export type HeroAnimationState = {
  dash?: boolean;
  pulse?: boolean;
  airborne?: boolean;
  flying?: boolean;
  facingYaw?: number;
};

const PALETTE = ['#346c8c', '#e9b966', '#d86e4e', '#343a52', '#ce926e', '#f5e2b7', '#47736b'] as const;
const PART_NAMES = [
  'torso', 'belt', 'emblem', 'collar', 'cape', 'head', 'hair', 'eyes',
  'ponytail', 'arm_l', 'arm_r', 'blade_l', 'blade_r', 'leg_l', 'leg_r',
] as const;
type PartName = (typeof PART_NAMES)[number];

export interface RaceVisualSpec {
  rootScale: [number, number, number];
  torsoScale?: [number, number, number];
  headScale?: [number, number, number];
  bladeScale?: [number, number, number];
  matOverrides?: Partial<Record<PartName, number>>;
}

export const RACE_VISUALS: Record<PlayableRaceId, RaceVisualSpec> = {
  humano: { rootScale: [1, 1, 1] },
  celestino: {
    rootScale: [0.96, 1.07, 0.96],
    bladeScale: [1, 1.15, 1.15],
    matOverrides: { torso: 5, cape: 1, collar: 1, hair: 5, ponytail: 5, emblem: 0 },
  },
  bestial: {
    rootScale: [1.03, 0.98, 1.05],
    headScale: [1.08, 1.06, 1.08],
    matOverrides: { torso: 6, cape: 2, collar: 4, hair: 2, ponytail: 2, emblem: 1 },
  },
  ogro: {
    rootScale: [1.22, 1.14, 1.20],
    torsoScale: [1.14, 1.05, 1.14],
    bladeScale: [1.35, 1.25, 1.10],
    matOverrides: { torso: 3, cape: 3, collar: 1, hair: 3, ponytail: 3, blade_l: 2, blade_r: 2 },
  },
  anao: {
    rootScale: [1.14, 0.78, 1.14],
    torsoScale: [1.10, 1.0, 1.12],
    headScale: [1.08, 1.12, 1.08],
    matOverrides: { torso: 1, cape: 2, collar: 3, hair: 2, ponytail: 2, blade_l: 1, blade_r: 1 },
  },
  draconiano: {
    rootScale: [1.08, 1.10, 1.08],
    bladeScale: [1.20, 1.20, 1.22],
    matOverrides: { torso: 2, cape: 3, collar: 1, hair: 1, ponytail: 1, emblem: 1, blade_l: 1, blade_r: 1 },
  },
};

interface HeroPrimitive { positions: Float32Array; normals: Float32Array; indices: Uint32Array; materialIndex: number }
interface HeroPartData { name: PartName; pivot: [number, number, number]; primitives: HeroPrimitive[] }

// Fallback mínimo caso um visitante apareça nos primeiros milissegundos antes do fetch de hero.glb concluir.
const FALLBACK_PARTS: Record<PartName, { pivot: [number, number, number]; size: [number, number, number]; mat: number }> = {
  torso: { pivot: [0, 0.05, 0], size: [0.36, 0.55, 0.26], mat: 0 },
  belt: { pivot: [0, -0.18, 0], size: [0.34, 0.09, 0.25], mat: 1 },
  emblem: { pivot: [0, 0.18, 0], size: [0.24, 0.22, 0.08], mat: 5 },
  collar: { pivot: [0, 0.46, 0], size: [0.32, 0.13, 0.26], mat: 2 },
  cape: { pivot: [0, 0.44, -0.14], size: [0.36, 0.65, 0.08], mat: 2 },
  head: { pivot: [0, 0.56, 0], size: [0.28, 0.32, 0.28], mat: 4 },
  hair: { pivot: [0, 0.68, 0], size: [0.31, 0.28, 0.31], mat: 3 },
  eyes: { pivot: [0, 0.64, 0.22], size: [0.16, 0.06, 0.03], mat: 3 },
  ponytail: { pivot: [0, 0.76, -0.20], size: [0.16, 0.42, 0.16], mat: 3 },
  arm_l: { pivot: [-0.28, 0.34, 0], size: [0.13, 0.40, 0.13], mat: 4 },
  arm_r: { pivot: [0.28, 0.34, 0], size: [0.13, 0.40, 0.13], mat: 4 },
  blade_l: { pivot: [-0.28, 0.34, 0], size: [0.05, 0.08, 0.65], mat: 5 },
  blade_r: { pivot: [0.28, 0.34, 0], size: [0.05, 0.08, 0.65], mat: 5 },
  leg_l: { pivot: [-0.14, -0.18, 0], size: [0.14, 0.70, 0.16], mat: 3 },
  leg_r: { pivot: [0.14, -0.18, 0], size: [0.14, 0.70, 0.16], mat: 3 },
};

interface GltfJson {
  nodes?: { name?: string; mesh?: number; translation?: number[] }[];
  meshes?: { primitives?: { attributes?: { POSITION?: number; NORMAL?: number }; indices?: number; material?: number }[] }[];
  materials?: { name?: string }[];
  accessors?: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[];
  bufferViews?: { byteOffset?: number; byteLength: number }[];
}

let cachedParts: HeroPartData[] | undefined;

function parseHeroGlb(bytes: Uint8Array): HeroPartData[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 28 || view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) {
    throw new Error('hero.glb inválido');
  }
  const jsonLen = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen))) as GltfJson;
  const binStart = 28 + jsonLen;

  function readVec3(accessorIdx: number): Float32Array {
    const acc = gltf.accessors![accessorIdx]!;
    const bv = gltf.bufferViews![acc.bufferView]!;
    const off = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const out = new Float32Array(acc.count * 3);
    for (let i = 0; i < acc.count; i++) {
      const base = off + i * 12;
      out[i * 3] = view.getFloat32(base, true);
      out[i * 3 + 1] = view.getFloat32(base + 4, true);
      out[i * 3 + 2] = -view.getFloat32(base + 8, true); // glTF RH -> Babylon LH (-Z à frente)
    }
    return out;
  }

  function readIndices(accessorIdx: number): Uint32Array {
    const acc = gltf.accessors![accessorIdx]!;
    const bv = gltf.bufferViews![acc.bufferView]!;
    const off = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const u16 = acc.componentType === 5123;
    const out = new Uint32Array(acc.count);
    for (let i = 0; i < acc.count; i++) {
      out[i] = u16 ? view.getUint16(off + i * 2, true) : view.getUint32(off + i * 4, true);
    }
    return out;
  }

  const byName = new Map((gltf.nodes ?? []).map(n => [n.name ?? '', n]));
  return PART_NAMES.map(name => {
    const node = byName.get(name);
    if (!node || node.mesh === undefined) throw new Error(`hero.glb sem parte obrigatória: ${name}`);
    const t = node.translation ?? [0, 0, 0];
    const primitives = (gltf.meshes![node.mesh]!.primitives ?? []).map(prim => {
      const matName = gltf.materials?.[prim.material ?? 0]?.name ?? 'hero-0';
      const parsed = Number.parseInt(matName.replace('hero-', ''), 10);
      return {
        positions: readVec3(prim.attributes!.POSITION!),
        normals: readVec3(prim.attributes!.NORMAL!),
        indices: readIndices(prim.indices!),
        materialIndex: Number.isInteger(parsed) && parsed >= 0 && parsed < PALETTE.length ? parsed : 0,
      };
    });
    return { name, pivot: [t[0] ?? 0, t[1] ?? 0, -(t[2] ?? 0)], primitives };
  });
}

function tryLoadSync(): HeroPartData[] | undefined {
  if (cachedParts) return cachedParts;
  const fs = (globalThis as { process?: { getBuiltinModule?: (id: string) => { readFileSync(url: URL): Uint8Array } | undefined } })
    .process?.getBuiltinModule?.('node:fs');
  if (!fs) return undefined;
  cachedParts = parseHeroGlb(fs.readFileSync(new URL('../public/assets/night/hero.glb', import.meta.url)));
  return cachedParts;
}

const lerp = (current: number, target: number, alpha: number) => current + (target - current) * alpha;

/** Personagem estilizado da Direção D (hero.glb) com animações de idle, corrida, dash e pulso. */
export function heroFactory(scene: Scene, onMeshesChanged?: (root: Mesh) => void) {
  const palette = PALETTE.map((hex, i) => {
    const m = new StandardMaterial(`hero-${i}`, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = i === 1 || i === 5 ? new Color3(0.38, 0.36, 0.30) : new Color3(0.08, 0.08, 0.08);
    m.specularPower = 36;
    m.freeze();
    return m;
  });

  const liveUpgrades: Array<() => void> = [];
  if (!tryLoadSync() && typeof fetch === 'function') {
    const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
    void fetch(`${base}assets/night/hero.glb`)
      .then(res => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(buf => {
        cachedParts = parseHeroGlb(new Uint8Array(buf));
        for (const upgrade of liveUpgrades.splice(0)) upgrade();
      })
      .catch(() => {});
  }

  return (name: string, self: boolean, initialRace: PlayableRaceId = 'humano') => {
    const root = new Mesh(name, scene);
    const pivots = {} as Record<PartName, Mesh>;
    for (const part of PART_NAMES) {
      const pivotNode = new Mesh(`${name}-${part}`, scene);
      pivotNode.parent = root;
      pivots[part] = pivotNode;
    }

    let currentRace: PlayableRaceId = initialRace in RACE_VISUALS ? initialRace : 'humano';
    const partMeshes: Array<{ part: PartName; mesh: Mesh; defaultMat: number }> = [];

    const materialFor = (part: PartName, idx: number, spec: RaceVisualSpec) => {
      if (!spec.matOverrides) return palette[!self && (part === 'collar' || part === 'cape') && idx === 2 ? 6 : idx]!;
      if (!self && part === 'cape') return palette[spec.matOverrides.cape === 6 ? 3 : 6]!;
      return palette[spec.matOverrides[part] ?? idx]!;
    };

    function applyVisuals(race: PlayableRaceId) {
      const resolved: PlayableRaceId = race in RACE_VISUALS ? race : 'humano';
      currentRace = resolved;
      const spec = RACE_VISUALS[resolved];
      root.scaling.set(...spec.rootScale);
      pivots.torso.scaling.set(...(spec.torsoScale ?? [1, 1, 1]));
      pivots.head.scaling.set(...(spec.headScale ?? [1, 1, 1]));
      pivots.blade_l.scaling.set(...(spec.bladeScale ?? [1, 1, 1]));
      pivots.blade_r.scaling.set(...(spec.bladeScale ?? [1, 1, 1]));
      for (const entry of partMeshes) entry.mesh.material = materialFor(entry.part, entry.defaultMat, spec);
    }

    function populateFromGlb(partsData: HeroPartData[]) {
      partMeshes.length = 0;
      const spec = RACE_VISUALS[currentRace];
      for (const data of partsData) {
        const pivot = pivots[data.name];
        for (const old of pivot.getChildMeshes()) old.dispose();
        pivot.position.set(data.pivot[0], data.pivot[1], data.pivot[2]);
        for (const [pi, prim] of data.primitives.entries()) {
          const child = new Mesh(`${name}-${data.name}-${pi}`, scene);
          child.parent = pivot;
          const vd = new VertexData();
          vd.positions = prim.positions;
          vd.normals = prim.normals;
          vd.indices = prim.indices;
          vd.applyToMesh(child);
          child.receiveShadows = true;
          child.material = materialFor(data.name, prim.materialIndex, spec);
          partMeshes.push({ part: data.name, mesh: child, defaultMat: prim.materialIndex });
        }
      }
      applyVisuals(currentRace);
      onMeshesChanged?.(root);
    }

    function populateFallback() {
      partMeshes.length = 0;
      const raceSpec = RACE_VISUALS[currentRace];
      for (const part of PART_NAMES) {
        const spec = FALLBACK_PARTS[part];
        const pivot = pivots[part];
        pivot.position.set(spec.pivot[0], spec.pivot[1], -spec.pivot[2]);
        const box = MeshBuilder.CreateBox(`${name}-${part}-fb`, { width: spec.size[0], height: spec.size[1], depth: spec.size[2] }, scene);
        box.parent = pivot;
        box.receiveShadows = true;
        box.material = materialFor(part, spec.mat, raceSpec);
        partMeshes.push({ part, mesh: box, defaultMat: spec.mat });
      }
      applyVisuals(currentRace);
    }

    const initial = tryLoadSync();
    if (initial) populateFromGlb(initial);
    else {
      populateFallback();
      liveUpgrades.push(() => { if (!root.isDisposed() && cachedParts) populateFromGlb(cachedParts); });
    }

    const torsoBaseY = pivots.torso.position.y;
    let runPhase = 0, idleTime = 0, previousX = 0, previousZ = 0;

    return {
      root,
      setRace(race: PlayableRaceId) {
        if (race !== currentRace) applyVisuals(race);
      },
      animate(dt: number, state?: HeroAnimationState) {
        const dx = root.position.x - previousX, dz = root.position.z - previousZ;
        const dist = Math.hypot(dx, dz), moving = dist > 0.002;
        const airborne = Boolean(state?.airborne);
        const flying = Boolean(state?.flying);
        const dashing = Boolean(state?.dash) || (!airborne && dt > 0 && dist / Math.max(dt, 1) > 0.015);
        const pulsing = Boolean(state?.pulse);
        if (state?.facingYaw !== undefined) {
          root.rotation.y = state.facingYaw;
        } else if (moving) {
          root.rotation.y = Math.atan2(-dx, -dz);
        }
        if (moving && !airborne) {
          runPhase += dt * (dashing ? 0.022 : 0.014);
        }
        idleTime += dt * 0.004;
        const k = dt > 0 ? 1 - Math.exp(-dt / 75) : 1;

        const targetRootX = flying ? -0.34 : airborne ? -0.10 : dashing ? -0.24 : moving ? -0.07 : 0;
        const targetHeadX = flying ? 0.22 : dashing ? 0.18 : moving ? 0.05 : Math.sin(idleTime) * 0.03;
        const targetLegL = flying ? 0.35 : airborne ? 0.45 : dashing ? 0.45 : moving ? Math.sin(runPhase) * 0.60 : 0;
        const targetLegR = flying ? 0.22 : airborne ? -0.25 : dashing ? -0.55 : moving ? -Math.sin(runPhase) * 0.60 : 0;
        const targetArmLX = pulsing ? 1.25 : flying ? -0.35 : airborne ? -0.55 : dashing ? -0.95 : moving ? -Math.sin(runPhase) * 0.42 : 0.08 + Math.sin(idleTime) * 0.03;
        const targetArmRX = pulsing ? 1.25 : flying ? -0.35 : airborne ? -0.55 : dashing ? -0.95 : moving ? Math.sin(runPhase) * 0.42 : 0.08 + Math.sin(idleTime) * 0.03;
        const targetArmZ = pulsing ? 0.28 : flying ? 0.56 : airborne ? 0.38 : dashing ? 0.18 : 0.08;
        const targetCapeX = pulsing ? -0.42 : flying ? -0.68 + Math.sin(idleTime * 5) * 0.08 : airborne ? -0.52 : dashing ? -0.55 + Math.sin(idleTime * 4) * 0.06 : moving ? -0.28 + Math.sin(runPhase * 2) * 0.08 : -0.06 + Math.sin(idleTime * 1.1) * 0.04;
        const targetPonytailX = pulsing ? -0.32 : flying ? -0.56 + Math.cos(idleTime * 5) * 0.08 : dashing ? -0.45 + Math.cos(idleTime * 4) * 0.06 : moving ? -0.24 + Math.cos(runPhase * 2) * 0.09 : -0.04 + Math.sin(idleTime * 1.1 - 0.6) * 0.05;

        root.rotation.x = lerp(root.rotation.x, targetRootX, k);
        pivots.torso.position.y = torsoBaseY + (moving ? Math.abs(Math.sin(runPhase)) * 0.025 : Math.sin(idleTime) * 0.012);
        pivots.head.rotation.x = lerp(pivots.head.rotation.x, targetHeadX, k);
        pivots.leg_l.rotation.x = lerp(pivots.leg_l.rotation.x, targetLegL, k);
        pivots.leg_r.rotation.x = lerp(pivots.leg_r.rotation.x, targetLegR, k);
        pivots.arm_l.rotation.x = lerp(pivots.arm_l.rotation.x, targetArmLX, k);
        pivots.arm_r.rotation.x = lerp(pivots.arm_r.rotation.x, targetArmRX, k);
        pivots.arm_l.rotation.z = lerp(pivots.arm_l.rotation.z, -targetArmZ, k);
        pivots.arm_r.rotation.z = lerp(pivots.arm_r.rotation.z, targetArmZ, k);
        pivots.blade_l.rotation.copyFrom(pivots.arm_l.rotation);
        pivots.blade_r.rotation.copyFrom(pivots.arm_r.rotation);
        pivots.cape.rotation.x = lerp(pivots.cape.rotation.x, targetCapeX, k);
        pivots.ponytail.rotation.x = lerp(pivots.ponytail.rotation.x, targetPonytailX, k);

        previousX = root.position.x;
        previousZ = root.position.z;
      },
    };
  };
}
