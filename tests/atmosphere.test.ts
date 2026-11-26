import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTINENT_WAYPOINTS } from '@isekai/shared';
import {
  BIOME_ATMOSPHERES,
  atmosphereForPosition,
  blendedAtmosphereForPosition,
  hexToRgb,
  lerpAtmosphereState,
  presetToState,
} from '../apps/client/src/atmosphere.ts';

test('atmosfera do continente: presets validos para todos os 8 setores e interpolacao suave', () => {
  const seen = new Set<string>();
  for (const wp of CONTINENT_WAYPOINTS) {
    const preset = atmosphereForPosition(wp.x, wp.z);
    seen.add(preset.sector);
    assert(preset.fogStart > 0 && preset.fogEnd > preset.fogStart, `${preset.sector}: fog valido`);
    assert(preset.sunIntensity > 0 && preset.hemiIntensity > 0, `${preset.sector}: luzes validas`);
    for (const color of [preset.zenith, preset.horizon, preset.groundTint, preset.fogColor, preset.sunColor, preset.hemiSky, preset.hemiGround]) {
      const rgb = hexToRgb(color);
      assert.equal(rgb.length, 3);
      for (const ch of rgb) assert(Number.isFinite(ch) && ch >= 0 && ch <= 1);
    }
  }
  assert.equal(seen.size, 8, 'todos os 8 setores regionais possuem atmosfera propria');

  const a = presetToState(BIOME_ATMOSPHERES['Planalto da Alvorada']!);
  const b = presetToState(BIOME_ATMOSPHERES['Bosques Micóticos de Umbria']!);
  const mid = lerpAtmosphereState(a, b, 0.5);
  assert(Math.abs(mid.fogStart - (a.fogStart + b.fogStart) * 0.5) < 1e-6);
  assert(Math.abs(mid.sunIntensity - (a.sunIntensity + b.sunIntensity) * 0.5) < 1e-6);
  assert(Math.abs(mid.zenith[0] - (a.zenith[0] + b.zenith[0]) * 0.5) < 1e-6);

  const blendedBorder = blendedAtmosphereForPosition(4000, 3300);
  assert(Number.isFinite(blendedBorder.fogStart) && blendedBorder.fogEnd > blendedBorder.fogStart);
  assert(blendedBorder.sunIntensity > 1.0 && blendedBorder.hemiIntensity > 0.25 && blendedBorder.hemiIntensity <= 0.45);
});
