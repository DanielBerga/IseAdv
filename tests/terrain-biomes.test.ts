import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTINENT_WAYPOINTS } from '@isekai/shared';
import { BIOME_TERRAIN_PALETTES, sampleBiomeWeights, sampleTerrainColor } from '../apps/client/src/terrain-biomes.ts';

test('splatting de terreno: paletas validas nos 8 setores, escarpa e leito submarino', () => {
  assert(Object.keys(BIOME_TERRAIN_PALETTES).length >= 9);

  for (const wp of CONTINENT_WAYPOINTS) {
    const rgb = sampleTerrainColor(wp.x, 120, wp.z, 1);
    assert.equal(rgb.length, 3);
    for (const c of rgb) assert(Number.isFinite(c) && c >= 0 && c <= 1);
  }

  // Salina e Geleira mais claras que Umbria e Cicatriz
  const [sr, sg, sb] = sampleTerrainColor(-6000, -10, -1800, 1);
  const [ur, ug, ub] = sampleTerrainColor(-8350, 110, 2250, 1);
  assert((sr + sg + sb) > (ur + ug + ub), 'Salina deve ter luminancia maior que Umbria');

  const [gr, gg, gb] = sampleTerrainColor(4250, 220, 4800, 1);
  const [cr, cg, cb] = sampleTerrainColor(7800, 80, -4450, 1);
  assert((gr + gg + gb) > (cr + cg + cb), 'Geleira deve ter luminancia maior que Cicatriz');

  // Escarpa ingreme (ny baixo) desloca a cor em direcao ao tom rochoso de slope
  const flatColor = sampleTerrainColor(4400, 151, 1600, 1.0);
  const cliffColor = sampleTerrainColor(4400, 151, 1600, 0.45);
  const diff = Math.hypot(flatColor[0] - cliffColor[0], flatColor[1] - cliffColor[1], flatColor[2] - cliffColor[2]);
  assert(diff > 0.04, `escarpa deve alterar tonalidade (diff=${diff})`);

  // Submerso abaixo de -63m converge para leito submarino azulado escuro
  const seabed = sampleTerrainColor(4400, -90, 1600, 1.0);
  assert(seabed[2] > seabed[0] && seabed[1] < 0.35, 'leito submarino deve ser escuro/azulado');
});

test('fronteiras organicas: suturas dominantes nos centros, mistura suave e costura mineral nas divisas', () => {
  const centers: [number, number, number][] = [
    [0, 0, 0],           // Convergenia
    [-6000, -1800, 1],   // Salina
    [-8350, 2250, 2],    // Umbria
    [4250, 4800, 3],     // Geleira
    [7800, -4450, 4],    // Cicatriz
    [4400, 1600, 5],     // Planalto
    [-3200, 3150, 6],    // Mata
    [1800, -2800, 7],    // Bastilha
  ];

  for (const [x, z, expectedIdx] of centers) {
    const { weights, seam } = sampleBiomeWeights(x, z);
    const sum = weights.reduce((acc, w) => acc + w, 0);
    assert(Math.abs(sum - 1) < 1e-6, `soma dos pesos deve ser 1 (${sum})`);
    assert(weights[expectedIdx]! > 0.85, `bioma ${expectedIdx} deve dominar seu centro (${weights[expectedIdx]})`);
    assert(seam < 0.1, `costura deve ser minima no centro (foi ${seam})`);
  }

  // Divisas reais entre Planalto/Geleira e Bastilha/Cicatriz geram seam alto e transicao continua
  const borderPG = sampleBiomeWeights(4000, 3300);
  assert(borderPG.seam > 0.25, `fronteira Planalto/Geleira deve ativar seam (foi ${borderPG.seam})`);
  const borderBC = sampleBiomeWeights(6000, -3000);
  assert(borderBC.seam > 0.25, `fronteira Bastilha/Cicatriz deve ativar seam (foi ${borderBC.seam})`);

  const cA = sampleTerrainColor(4000, 190, 3275, 1.0);
  const cB = sampleTerrainColor(4000, 190, 3325, 1.0);
  const stepJump = Math.hypot(cA[0] - cB[0], cA[1] - cB[1], cA[2] - cB[2]);
  assert(stepJump < 0.08, `transicao de 50m na fronteira deve ser suave (salto=${stepJump})`);
});
