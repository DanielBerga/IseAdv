import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ResolutionController, summarize, withinSampleWindow } from '../apps/client/src/metrics.ts';

test('resolução: histerese, cooldown e limites conservadores', () => {
  const controller = new ResolutionController();
  assert.equal(controller.observe(30, 1000), false);
  assert.equal(controller.observe(30, 2000), true);
  assert.equal(controller.scale, 0.85);
  for (let i = 3; i < 7; i++) assert.equal(controller.observe(30, i * 1000), false);
  assert.equal(controller.observe(30, 7000), true);
  assert.equal(controller.scale, 0.7);
  for (let i = 0; i < 30; i++) controller.observe(100, 12000 + i * 5000);
  assert.equal(controller.scale, 0.5);
  for (let i = 0; i < 80; i++) controller.observe(10, 200000 + i * 10000);
  assert.equal(controller.scale, 1);
});

test('métricas calculam percentis e FPS por intervalo, sem supor 60', () => {
  const result = summarize([10, 20, 30, 100]);
  assert.equal(result.meanMs, 40); assert.equal(result.fps, 25);
  assert.equal(result.p95Ms, 100); assert.equal(result.over50Ms, 1);
  assert.equal(withinSampleWindow(1005, 16, 1000), false, 'não inclui intervalo anterior ao início');
  assert.equal(withinSampleWindow(1020, 16, 1000), true);
  assert.equal(withinSampleWindow(31001, 16, 1000), false, 'não inclui intervalo depois do prazo');
});
