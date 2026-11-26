import { Scene } from '@babylonjs/core/scene.js';
import type { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js';
import { CascadedShadowGenerator } from '@babylonjs/core/Lights/Shadows/cascadedShadowGenerator.js';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js';
import { Effect } from '@babylonjs/core/Materials/effect.js';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial.js';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh.js';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { continentSectorName } from '@isekai/shared';
import { BIOME_SECTOR_ORDER, sampleBiomeWeights } from './terrain-biomes.js';

export type Rgb = readonly [number, number, number];

export interface AtmospherePreset {
  sector: string;
  zenith: string;
  horizon: string;
  groundTint: string;
  fogColor: string;
  fogStart: number;
  fogEnd: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
}

export interface AtmosphereState {
  zenith: Rgb;
  horizon: Rgb;
  groundTint: Rgb;
  fogColor: Rgb;
  fogStart: number;
  fogEnd: number;
  sunColor: Rgb;
  sunIntensity: number;
  hemiSky: Rgb;
  hemiGround: Rgb;
  hemiIntensity: number;
}

export const BIOME_ATMOSPHERES: Record<string, AtmospherePreset> = {
  'Convergenia (Cidade Central)': {
    sector: 'Convergenia (Cidade Central)',
    zenith: '#3c7fb2',
    horizon: '#a4d3ea',
    groundTint: '#3b4a56',
    fogColor: '#98c7df',
    fogStart: 3200,
    fogEnd: 17500,
    sunColor: '#fff1d6',
    sunIntensity: 1.24,
    hemiSky: '#dceeff',
    hemiGround: '#2c353d',
    hemiIntensity: 0.36,
  },
  'Planalto da Alvorada': {
    sector: 'Planalto da Alvorada',
    zenith: '#4083bd',
    horizon: '#dfcfad',
    groundTint: '#595043',
    fogColor: '#d7cab0',
    fogStart: 3600,
    fogEnd: 19500,
    sunColor: '#ffe0a8',
    sunIntensity: 1.38,
    hemiSky: '#fff0d4',
    hemiGround: '#3d3428',
    hemiIntensity: 0.34,
  },
  'Geleira do Relógio Parado': {
    sector: 'Geleira do Relógio Parado',
    zenith: '#305c8c',
    horizon: '#c5e2f5',
    groundTint: '#4f6478',
    fogColor: '#bfdcf0',
    fogStart: 2200,
    fogEnd: 13500,
    sunColor: '#e9f6ff',
    sunIntensity: 1.26,
    hemiSky: '#e4f3ff',
    hemiGround: '#36495c',
    hemiIntensity: 0.40,
  },
  'Mata das Feras e Espíritos': {
    sector: 'Mata das Feras e Espíritos',
    zenith: '#366f7a',
    horizon: '#9cc4b4',
    groundTint: '#364a3e',
    fogColor: '#8db8a8',
    fogStart: 2400,
    fogEnd: 14000,
    sunColor: '#f5ecc9',
    sunIntensity: 1.18,
    hemiSky: '#d2eadf',
    hemiGround: '#243129',
    hemiIntensity: 0.38,
  },
  'Bosques Micóticos de Umbria': {
    sector: 'Bosques Micóticos de Umbria',
    zenith: '#2c3d59',
    horizon: '#6d8b8c',
    groundTint: '#2b333d',
    fogColor: '#668186',
    fogStart: 1600,
    fogEnd: 11200,
    sunColor: '#c9e2db',
    sunIntensity: 1.02,
    hemiSky: '#9fb8c4',
    hemiGround: '#1e222e',
    hemiIntensity: 0.36,
  },
  'Salina dos Espelhos e Miragens': {
    sector: 'Salina dos Espelhos e Miragens',
    zenith: '#4c90c9',
    horizon: '#eaf0eb',
    groundTint: '#7a7e7b',
    fogColor: '#e2e9e6',
    fogStart: 4000,
    fogEnd: 21000,
    sunColor: '#fff9ea',
    sunIntensity: 1.40,
    hemiSky: '#ffffff',
    hemiGround: '#4c5250',
    hemiIntensity: 0.38,
  },
  'Bastilha da Forja e Cânions': {
    sector: 'Bastilha da Forja e Cânions',
    zenith: '#4d5d73',
    horizon: '#c99c74',
    groundTint: '#4d3b32',
    fogColor: '#be9572',
    fogStart: 2500,
    fogEnd: 15000,
    sunColor: '#ffbe82',
    sunIntensity: 1.38,
    hemiSky: '#f2d4b8',
    hemiGround: '#33241d',
    hemiIntensity: 0.32,
  },
  'Cicatriz da Colisão': {
    sector: 'Cicatriz da Colisão',
    zenith: '#383042',
    horizon: '#8f6c68',
    groundTint: '#362b2c',
    fogColor: '#866563',
    fogStart: 1700,
    fogEnd: 11500,
    sunColor: '#ffad85',
    sunIntensity: 1.15,
    hemiSky: '#c7a9a5',
    hemiGround: '#241a1c',
    hemiIntensity: 0.32,
  },
  'Estradas de Convergenia': {
    sector: 'Estradas de Convergenia',
    zenith: '#3f7fb2',
    horizon: '#b8d7e6',
    groundTint: '#47525c',
    fogColor: '#adcdda',
    fogStart: 3200,
    fogEnd: 17500,
    sunColor: '#ffeed1',
    sunIntensity: 1.24,
    hemiSky: '#e0efff',
    hemiGround: '#323a40',
    hemiIntensity: 0.36,
  },
};

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function presetToState(preset: AtmospherePreset): AtmosphereState {
  return {
    zenith: hexToRgb(preset.zenith),
    horizon: hexToRgb(preset.horizon),
    groundTint: hexToRgb(preset.groundTint),
    fogColor: hexToRgb(preset.fogColor),
    fogStart: preset.fogStart,
    fogEnd: preset.fogEnd,
    sunColor: hexToRgb(preset.sunColor),
    sunIntensity: preset.sunIntensity,
    hemiSky: hexToRgb(preset.hemiSky),
    hemiGround: hexToRgb(preset.hemiGround),
    hemiIntensity: preset.hemiIntensity,
  };
}

export function atmosphereForPosition(x: number, z: number): AtmospherePreset {
  const sector = continentSectorName(x, z);
  return BIOME_ATMOSPHERES[sector] ?? BIOME_ATMOSPHERES['Convergenia (Cidade Central)']!;
}

const ORDERED_ATMOSPHERE_STATES: readonly AtmosphereState[] = BIOME_SECTOR_ORDER.map(
  name => presetToState(BIOME_ATMOSPHERES[name]!),
);

export function blendedAtmosphereForPosition(x: number, z: number): AtmosphereState {
  const { weights } = sampleBiomeWeights(x, z, 1400);
  let zr = 0, zg = 0, zb = 0;
  let hr = 0, hg = 0, hb = 0;
  let gr = 0, gg = 0, gb = 0;
  let fr = 0, fg = 0, fb = 0;
  let sr = 0, sg = 0, sb = 0;
  let hsr = 0, hsg = 0, hsb = 0;
  let hgr = 0, hgg = 0, hgb = 0;
  let fogStart = 0, fogEnd = 0, sunIntensity = 0, hemiIntensity = 0;

  for (let i = 0; i < weights.length; i++) {
    const w = weights[i]!;
    if (w <= 1e-4) continue;
    const s = ORDERED_ATMOSPHERE_STATES[i]!;
    zr += s.zenith[0] * w; zg += s.zenith[1] * w; zb += s.zenith[2] * w;
    hr += s.horizon[0] * w; hg += s.horizon[1] * w; hb += s.horizon[2] * w;
    gr += s.groundTint[0] * w; gg += s.groundTint[1] * w; gb += s.groundTint[2] * w;
    fr += s.fogColor[0] * w; fg += s.fogColor[1] * w; fb += s.fogColor[2] * w;
    sr += s.sunColor[0] * w; sg += s.sunColor[1] * w; sb += s.sunColor[2] * w;
    hsr += s.hemiSky[0] * w; hsg += s.hemiSky[1] * w; hsb += s.hemiSky[2] * w;
    hgr += s.hemiGround[0] * w; hgg += s.hemiGround[1] * w; hgb += s.hemiGround[2] * w;
    fogStart += s.fogStart * w;
    fogEnd += s.fogEnd * w;
    sunIntensity += s.sunIntensity * w;
    hemiIntensity += s.hemiIntensity * w;
  }

  return {
    zenith: [zr, zg, zb],
    horizon: [hr, hg, hb],
    groundTint: [gr, gg, gb],
    fogColor: [fr, fg, fb],
    fogStart,
    fogEnd,
    sunColor: [sr, sg, sb],
    sunIntensity,
    hemiSky: [hsr, hsg, hsb],
    hemiGround: [hgr, hgg, hgb],
    hemiIntensity,
  };
}

function lerpRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function lerpAtmosphereState(current: AtmosphereState, target: AtmosphereState, t: number): AtmosphereState {
  const k = Math.max(0, Math.min(1, t));
  return {
    zenith: lerpRgb(current.zenith, target.zenith, k),
    horizon: lerpRgb(current.horizon, target.horizon, k),
    groundTint: lerpRgb(current.groundTint, target.groundTint, k),
    fogColor: lerpRgb(current.fogColor, target.fogColor, k),
    fogStart: current.fogStart + (target.fogStart - current.fogStart) * k,
    fogEnd: current.fogEnd + (target.fogEnd - current.fogEnd) * k,
    sunColor: lerpRgb(current.sunColor, target.sunColor, k),
    sunIntensity: current.sunIntensity + (target.sunIntensity - current.sunIntensity) * k,
    hemiSky: lerpRgb(current.hemiSky, target.hemiSky, k),
    hemiGround: lerpRgb(current.hemiGround, target.hemiGround, k),
    hemiIntensity: current.hemiIntensity + (target.hemiIntensity - current.hemiIntensity) * k,
  };
}

function ensureSkyShaders(): void {
  if (Effect.ShadersStore['continentSkyVertexShader']) return;
  Effect.ShadersStore['continentSkyVertexShader'] = `
    precision highp float;
    attribute vec3 position;
    uniform mat4 worldViewProjection;
    varying vec3 vDir;
    void main(void) {
      vDir = normalize(position);
      gl_Position = worldViewProjection * vec4(position, 1.0);
    }
  `;
  Effect.ShadersStore['continentSkyFragmentShader'] = `
    precision highp float;
    varying vec3 vDir;
    uniform vec3 uZenithColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uGroundColor;
    uniform vec3 uSunColor;
    uniform vec3 uSunDir;
    void main(void) {
      vec3 dir = normalize(vDir);
      float up = dir.y;
      vec3 sky = up >= 0.0
        ? mix(uHorizonColor, uZenithColor, pow(clamp(up, 0.0, 1.0), 0.52))
        : mix(uHorizonColor, uGroundColor, smoothstep(0.0, 0.35, -up));
      float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
      float halo = pow(sunCos, 16.0) * 0.28 + smoothstep(0.9965, 0.9994, sunCos) * 0.85;
      vec3 finalColor = mix(sky, uSunColor, clamp(halo, 0.0, 1.0));
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;
}

export function createContinentAtmosphere(scene: Scene, hemiLight: HemisphericLight) {
  ensureSkyShaders();

  // Sol rasante voltado para SW + contra-luz oposta + CascadedShadowGenerator de 3 cascatas.
  const sunLightDirection = new Vector3(-0.72, -0.44, -0.53).normalize();
  const sunSkyDir = sunLightDirection.scale(-1);
  const sunLight = new DirectionalLight('continent-sun', sunLightDirection, scene);
  sunLight.specular = new Color3(0.42, 0.39, 0.34);

  const rimLight = new DirectionalLight('continent-rim', new Vector3(0.58, -0.32, 0.74).normalize(), scene);
  rimLight.specular = Color3.Black();
  rimLight.intensity = 0.24;

  const shadowGenerator = new CascadedShadowGenerator(1024, sunLight);
  shadowGenerator.numCascades = 3;
  shadowGenerator.shadowMaxZ = 260;
  shadowGenerator.lambda = 0.78;
  shadowGenerator.stabilizeCascades = true;
  shadowGenerator.autoCalcDepthBounds = false;
  shadowGenerator.usePercentageCloserFiltering = true;
  shadowGenerator.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  shadowGenerator.bias = 0.0006;
  shadowGenerator.normalBias = 0.01;
  shadowGenerator.cascadeBlendPercentage = 0.08;
  shadowGenerator.setDarkness(0.12);
  let shadowsEnabled = true;

  const skyMat = new ShaderMaterial(
    'continent-sky-mat',
    scene,
    { vertex: 'continentSky', fragment: 'continentSky' },
    {
      attributes: ['position'],
      uniforms: ['worldViewProjection', 'uZenithColor', 'uHorizonColor', 'uGroundColor', 'uSunColor', 'uSunDir'],
      needAlphaBlending: false,
    },
  );
  skyMat.backFaceCulling = false;
  skyMat.disableDepthWrite = true;
  skyMat.setVector3('uSunDir', sunSkyDir);

  const skyDome = CreateSphere('continent-skydome', { diameter: 36000, segments: 16, sideOrientation: Mesh.BACKSIDE }, scene);
  skyDome.material = skyMat;
  skyDome.infiniteDistance = true;
  skyDome.isPickable = false;
  skyDome.applyFog = false;
  skyDome.renderingGroupId = 0;

  let current: AtmosphereState | undefined;

  function applyState(state: AtmosphereState, fogEnabled: boolean) {
    skyMat.setColor3('uZenithColor', new Color3(...state.zenith));
    skyMat.setColor3('uHorizonColor', new Color3(...state.horizon));
    skyMat.setColor3('uGroundColor', new Color3(...state.groundTint));
    skyMat.setColor3('uSunColor', new Color3(...state.sunColor));

    scene.clearColor = new Color4(state.horizon[0], state.horizon[1], state.horizon[2], 1);

    hemiLight.diffuse.set(state.hemiSky[0], state.hemiSky[1], state.hemiSky[2]);
    hemiLight.groundColor.set(state.hemiGround[0], state.hemiGround[1], state.hemiGround[2]);
    hemiLight.intensity = state.hemiIntensity;

    sunLight.diffuse.set(state.sunColor[0], state.sunColor[1], state.sunColor[2]);
    sunLight.specular.set(state.sunColor[0] * 0.45, state.sunColor[1] * 0.45, state.sunColor[2] * 0.45);
    sunLight.intensity = state.sunIntensity;

    rimLight.diffuse.set(
      state.hemiSky[0] * 0.78 + state.horizon[0] * 0.22,
      state.hemiSky[1] * 0.78 + state.horizon[1] * 0.22,
      state.hemiSky[2] * 0.78 + state.horizon[2] * 0.22,
    );

    if (fogEnabled) {
      scene.fogMode = Scene.FOGMODE_LINEAR;
      scene.fogColor.set(state.fogColor[0], state.fogColor[1], state.fogColor[2]);
      scene.fogStart = state.fogStart;
      scene.fogEnd = state.fogEnd;
    } else {
      scene.fogMode = Scene.FOGMODE_NONE;
    }
  }

  return {
    update(focusX: number, _focusY: number, focusZ: number, dtSec: number, fogEnabled: boolean) {
      const target = blendedAtmosphereForPosition(focusX, focusZ);
      if (!current) {
        current = target;
      } else {
        const blend = 1 - Math.exp(-Math.max(0, Math.min(dtSec, 0.25)) * 1.8);
        current = lerpAtmosphereState(current, target, blend);
      }
      applyState(current, fogEnabled);
    },
    addShadowCaster(mesh: AbstractMesh) {
      shadowGenerator.addShadowCaster(mesh, true);
    },
    removeShadowCaster(mesh: AbstractMesh) {
      shadowGenerator.removeShadowCaster(mesh, true);
    },
    isShadowsEnabled: () => shadowsEnabled,
    setShadowsEnabled(enabled: boolean) {
      shadowsEnabled = enabled;
      scene.shadowsEnabled = enabled;
    },
    dispose() {
      shadowGenerator.dispose();
      skyDome.dispose();
      skyMat.dispose();
      rimLight.dispose();
      sunLight.dispose();
    },
  };
}
