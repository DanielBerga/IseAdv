import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BASTILHA_VIADUCTS,
  buildViaductParts,
  viaductDeckY,
} from '../apps/client/src/bastilha-viaducts.ts';

test('viadutos da Bastilha: alinhamento, tabuleiro caminhavel, rampas e ancoragem sem partes flutuantes', () => {
  assert.equal(BASTILHA_VIADUCTS.length, 2);

  // Centro do Viaduto Norte (1800,-2800 -> 3700,-3300) em Y=185.5
  assert.equal(viaductDeckY(2750, -3050), 185.5);
  // Centro do Viaduto Sul (550,-4250 -> 3650,-4600) em Y=157.5
  assert.equal(viaductDeckY(2100, -4425), 157.5);
  // Fora da pista lateralmente retorna null
  assert.equal(viaductDeckY(2750, -2950), null);

  // Rampa de entrada do Viaduto Norte conecta suavemente ao plato (~183.75m -> 185.5m)
  const north = BASTILHA_VIADUCTS[0]!;
  const lenN = Math.hypot(north.endX - north.startX, north.endZ - north.startZ);
  const fxN = (north.endX - north.startX) / lenN;
  const fzN = (north.endZ - north.startZ) / lenN;
  const rampMidY = viaductDeckY(north.startX - fxN * 27.5, north.startZ - fzN * 27.5);
  assert(rampMidY !== null && rampMidY > 182.5 && rampMidY < 185.5, `rampa esperada ~184m (foi ${rampMidY})`);

  const parts = buildViaductParts();
  assert(parts.length >= 250, `esperadas >= 250 pecas estruturais (geradas ${parts.length})`);

  const materials = new Set(parts.map(p => p.material));
  for (const mat of ['stone', 'road', 'iron', 'brass', 'ember'] as const) {
    assert(materials.has(mat), `material ausente: ${mat}`);
  }

  let deepestBottom = Infinity;
  for (const p of parts) {
    assert(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
    assert(p.sx > 0 && p.sy > 0 && p.sz > 0);
    deepestBottom = Math.min(deepestBottom, p.y - p.sy * 0.5);
  }
  assert(deepestBottom <= -105, `pilares devem descer abaixo do fiorde -96.25m (min=${deepestBottom})`);
});
