import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BORDER_PASSAGES, generateBorderPlacements, type BorderPropKind } from '../apps/client/src/border-props.ts';

test('elementos de convergencia e detritos de fronteira: passagens, diversidade e limites', () => {
  assert(BORDER_PASSAGES.length >= 15);
  const items = generateBorderPlacements();
  assert(items.length >= 150 && items.length <= 700, `quantidade inesperada de elementos: ${items.length}`);

  const counts = new Map<BorderPropKind, number>();
  for (const item of items) {
    counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
    assert(Number.isFinite(item.x) && Math.abs(item.x) <= 14000);
    assert(Number.isFinite(item.z) && Math.abs(item.z) <= 8000);
    assert(item.sx > 0 && item.sy > 0 && item.sz > 0);
    if (item.kind !== 'portalPillar' && item.kind !== 'portalCrystal') {
      assert(Math.hypot(item.x, item.z) >= 1800, 'detritos de sutura nao devem invadir Convergenia');
    }
  }

  assert.equal(counts.get('portalPillar'), BORDER_PASSAGES.length * 2);
  assert.equal(counts.get('portalCrystal'), BORDER_PASSAGES.length);
  assert((counts.get('iceSaltShard') ?? 0) > 10, 'esperados fragmentos glaciais/salinos');
  assert((counts.get('basaltSpike') ?? 0) > 10, 'esperadas estacas basalticas/vulcanicas');
  assert((counts.get('umbraCluster') ?? 0) > 10, 'esperados esporos/cepos de Umbria/Mata');
});
