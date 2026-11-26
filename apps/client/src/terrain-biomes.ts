export interface BiomeTerrainPalette {
  flat: string;
  accent: string;
  slope: string;
  low: string;
}

type Rgb = [number, number, number];

interface ParsedPalette {
  flat: Rgb;
  accent: Rgb;
  slope: Rgb;
  low: Rgb;
}

export const BIOME_SECTOR_ORDER = [
  'Convergenia (Cidade Central)',
  'Salina dos Espelhos e Miragens',
  'Bosques Micóticos de Umbria',
  'Geleira do Relógio Parado',
  'Cicatriz da Colisão',
  'Planalto da Alvorada',
  'Mata das Feras e Espíritos',
  'Bastilha da Forja e Cânions',
] as const;

export const BIOME_TERRAIN_PALETTES: Record<string, BiomeTerrainPalette> = {
  'Convergenia (Cidade Central)': { flat: '#9ead82', accent: '#c2bca8', slope: '#78766f', low: '#8b8978' },
  'Salina dos Espelhos e Miragens': { flat: '#e4e3db', accent: '#d4cdc0', slope: '#a69e90', low: '#8baab2' },
  'Bosques Micóticos de Umbria': { flat: '#3d5c57', accent: '#5c5275', slope: '#424852', low: '#304044' },
  'Geleira do Relógio Parado': { flat: '#dbe7f2', accent: '#a6c9e0', slope: '#596b7d', low: '#83a4bf' },
  'Cicatriz da Colisão': { flat: '#4e474b', accent: '#7a4b41', slope: '#332d34', low: '#66433b' },
  'Planalto da Alvorada': { flat: '#8ca15b', accent: '#b8a963', slope: '#8a7055', low: '#6e7a4a' },
  'Mata das Feras e Espíritos': { flat: '#497347', accent: '#64854d', slope: '#575e52', low: '#696450' },
  'Bastilha da Forja e Cânions': { flat: '#6b5b52', accent: '#8c6249', slope: '#574036', low: '#453f3c' },
  'Estradas de Convergenia': { flat: '#8d9674', accent: '#a89f83', slope: '#6e6a61', low: '#737664' },
};

function parseHex(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const ORDERED_PALETTES: ParsedPalette[] = BIOME_SECTOR_ORDER.map(name => {
  const p = BIOME_TERRAIN_PALETTES[name]!;
  return { flat: parseHex(p.flat), accent: parseHex(p.accent), slope: parseHex(p.slope), low: parseHex(p.low) };
});

const SEABED_RGB: Rgb = parseHex('#384752');
const SEAM_MINERAL_RGB: Rgb = parseHex('#6c665d');
const PLAZA_STONE_RGB: Rgb = parseHex('#c7c2b4');

function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function terrainNoise2d(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  const x0 = a + (b - a) * ux;
  const x1 = c + (d - c) * ux;
  return x0 + (x1 - x0) * uz;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function sstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Avalia pesos contínuos das 8 regiões alinhados às suturas tectônicas reais
 * com distorção orgânica (domain warping) para eliminar divisas retas.
 */
export function sampleBiomeWeights(wx: number, wz: number, blendMeters = 850): { weights: readonly number[]; seam: number } {
  const x = wx / 100;
  const y = wz / 100;

  // Domain warp em 2 frequências (±420 m macro + ±140 m micro) respeitando os núcleos regionais.
  const warpX = (terrainNoise2d(x / 18 + 3.1, y / 18 - 7.4) - 0.5) * 7.6 + (terrainNoise2d(x / 5.5 - 11.2, y / 5.5 + 4.8) - 0.5) * 2.4;
  const warpY = (terrainNoise2d(x / 18 - 9.7, y / 18 + 2.6) - 0.5) * 7.6 + (terrainNoise2d(x / 5.5 + 6.3, y / 5.5 - 1.9) - 0.5) * 2.4;
  const sx = x + warpX;
  const sy = y + warpY;

  const fw = Math.max(0.5, blendMeters / 100);

  // 1. Sutura Central de Convergenia (anel octogonal em torno de r ~ 21)
  const angC = Math.atan2(sy, sx);
  const octR = Math.hypot(sx, sy) / (0.96 + 0.04 * Math.cos(8 * angC));
  const wConv = sstep(21.0 + fw * 0.75, 21.0 - fw * 0.75, octR);

  // 2. Sutura Salina (SW)
  const salinaNLine = 3.8 + 0.07 * (sx + 45);
  const salinaELine = -17.5 + 0.16 * sy;
  const wSalina = sstep(salinaNLine + fw, salinaNLine - fw, sy) * sstep(salinaELine + fw, salinaELine - fw, sx);

  // 3. Sutura Bosques Micóticos de Umbria (NW)
  const bosquesELine = -45.5 - 0.26 * (sy - 12);
  const wBosques = sstep(bosquesELine + fw, bosquesELine - fw, sx) * sstep(salinaNLine - fw, salinaNLine + fw, sy);

  // 4. Sutura Geleira do Relógio Parado (N/NE)
  const geleiraWLine = 1.5 + 0.34 * Math.max(0, sy - 33);
  const geleiraSLine = 33.2 - 0.11 * Math.max(0, sx - 35);
  const wGeleira = sstep(geleiraWLine - fw, geleiraWLine + fw, sx) * sstep(geleiraSLine - fw, geleiraSLine + fw, sy);

  // 5. Sutura Cicatriz da Colisão (SE)
  const cicatrizNLine = -34.5 + 0.37 * (sx - 48) - 0.13 * Math.max(0, sx - 80);
  const wCicatriz = sstep(33.0 - fw, 33.0 + fw, sx) * sstep(cicatrizNLine + fw, cicatrizNLine - fw, sy);

  // 6. Sutura Planalto da Alvorada (E)
  const alvoradaWLine = 16.5 - 0.08 * sy;
  const alvoradaSLine = -7.8 + 0.07 * (sx - 25);
  const wAlvorada =
    sstep(alvoradaWLine - fw, alvoradaWLine + fw, sx) *
    sstep(alvoradaSLine - fw, alvoradaSLine + fw, sy) *
    (1 - wGeleira) *
    (1 - wCicatriz);

  // 7. Mata das Feras e Espíritos (N/NW central)
  const mataSLine = 11.5 - 0.12 * Math.min(0, sx + 15);
  const wMata =
    sstep(mataSLine - fw, mataSLine + fw, sy) *
    (1 - wBosques) *
    (1 - wGeleira) *
    (1 - wAlvorada) *
    (1 - wSalina);

  // 8. Bastilha da Forja e Cânions (S/SE central)
  const outerSum = wSalina + wBosques + wGeleira + wCicatriz + wAlvorada + wMata;
  const wBastilhaRaw = Math.max(0, 1 - (wConv + outerSum));

  const outScale = (1 - wConv) / Math.max(1e-8, outerSum + wBastilhaRaw);
  const weights = [
    wConv,
    outScale * wSalina,
    outScale * wBosques,
    outScale * wGeleira,
    outScale * wCicatriz,
    outScale * wAlvorada,
    outScale * wMata,
    outScale * wBastilhaRaw,
  ];

  let total = 0;
  let maxW = 0;
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i]!;
    total += w;
    if (w > maxW) maxW = w;
  }
  if (total > 0 && Math.abs(total - 1) > 1e-6) {
    for (let i = 0; i < weights.length; i++) weights[i] = weights[i]! / total;
    maxW /= total;
  }

  const seam = clamp01((0.88 - maxW) / 0.42);
  return { weights, seam };
}

export function sampleTerrainColor(
  wx: number,
  wy: number,
  wz: number,
  ny: number,
  seaLevel = -63,
): Rgb {
  const { weights, seam } = sampleBiomeWeights(wx, wz, 850);

  let fr = 0, fg = 0, fb = 0;
  let ar = 0, ag = 0, ab = 0;
  let sr = 0, sg = 0, sb = 0;
  let lr = 0, lg = 0, lb = 0;

  for (let i = 0; i < weights.length; i++) {
    const w = weights[i]!;
    if (w <= 1e-4) continue;
    const p = ORDERED_PALETTES[i]!;
    fr += p.flat[0] * w; fg += p.flat[1] * w; fb += p.flat[2] * w;
    ar += p.accent[0] * w; ag += p.accent[1] * w; ab += p.accent[2] * w;
    sr += p.slope[0] * w; sg += p.slope[1] * w; sb += p.slope[2] * w;
    lr += p.low[0] * w; lg += p.low[1] * w; lb += p.low[2] * w;
  }

  const macro = terrainNoise2d(wx / 420 + 13.7, wz / 420 - 8.3);
  const detail = terrainNoise2d(wx / 140 - 4.1, wz / 140 + 19.2);
  const accentMix = clamp01(0.65 * macro + 0.35 * detail);

  let r = fr + (ar - fr) * accentMix;
  let g = fg + (ag - fg) * accentMix;
  let b = fb + (ab - fb) * accentMix;

  const lowMix = clamp01((seaLevel + 25 - wy) / 30);
  if (lowMix > 0) {
    r += (lr - r) * lowMix;
    g += (lg - g) * lowMix;
    b += (lb - b) * lowMix;
  }

  const slopeMix = clamp01((1 - ny - 0.06 + seam * 0.025) / 0.24);
  if (slopeMix > 0) {
    r += (sr - r) * slopeMix;
    g += (sg - g) * slopeMix;
    b += (sb - b) * slopeMix;
  }

  // Costura geológica nas divisas entre biomas (faixa mineral/cascalho ancorada no relevo)
  if (seam > 0) {
    const seamNoise = 0.72 + 0.28 * detail;
    const seamMix = clamp01(seam * seamNoise * (0.28 + 0.42 * slopeMix));
    r += (SEAM_MINERAL_RGB[0] - r) * seamMix;
    g += (SEAM_MINERAL_RGB[1] - g) * seamMix;
    b += (SEAM_MINERAL_RGB[2] - b) * seamMix;
  }

  const centerDist = Math.hypot(wx, wz);
  if (centerDist < 160) {
    const plazaMix = (1 - centerDist / 160) * 0.65;
    r += (PLAZA_STONE_RGB[0] - r) * plazaMix;
    g += (PLAZA_STONE_RGB[1] - g) * plazaMix;
    b += (PLAZA_STONE_RGB[2] - b) * plazaMix;
  }

  const seaMix = clamp01((seaLevel + 1 - wy) / 14);
  if (seaMix > 0) {
    r += (SEABED_RGB[0] - r) * seaMix;
    g += (SEABED_RGB[1] - g) * seaMix;
    b += (SEABED_RGB[2] - b) * seaMix;
  }

  return [clamp01(r), clamp01(g), clamp01(b)];
}
