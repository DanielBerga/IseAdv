import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOVEMENT, movePosition } from '@isekai/shared';
import { LocalPrediction } from '../apps/client/src/prediction.ts';
import { region } from '../apps/server/src/region.ts';

test('previsão: ACK parcial repete somente comandos pendentes e converge na colisão', () => {
  const prediction = new LocalPrediction(region);
  let canonical = { x: -8, z: 3 };
  prediction.reconcile(canonical, -1);
  const commands = Array.from({ length: 24 }, (_, seq) => ({ seq, x: 0, z: 1 }));
  for (const command of commands) prediction.push(command);
  const predicted = { ...prediction.position! };
  for (const command of commands.slice(0, 8)) canonical = movePosition(canonical, command, MOVEMENT.stepMs / 1000, region);
  prediction.reconcile(canonical, 7);
  assert.equal(prediction.pendingCount, 16);
  assert.deepEqual(prediction.position, predicted);
  for (const command of commands.slice(8)) canonical = movePosition(canonical, command, MOVEMENT.stepMs / 1000, region);
  prediction.reconcile(canonical, 23);
  assert.equal(prediction.pendingCount, 0); assert.deepEqual(prediction.position, canonical);
  assert(canonical.z <= 5 - MOVEMENT.radius, 'mesmo bloco no servidor e previsão');
  prediction.push({ seq: 24, x: 1, z: 0 });
  prediction.reset(); prediction.reconcile(canonical, 23);
  assert.deepEqual(prediction.position, canonical, 'reconexão não repete história anterior');
});

test('previsão: buffer limitado abandona extrapolação até ACK recuperar a história', () => {
  const prediction = new LocalPrediction(region);
  prediction.reconcile({ x: 0, z: 0 }, -1);
  for (let seq = 0; seq < 100; seq++) prediction.push({ seq, x: 1, z: 0 });
  assert(prediction.pendingCount <= 64); assert.deepEqual(prediction.position, { x: 0, z: 0 });
  prediction.reconcile({ x: 2, z: 0 }, 99);
  prediction.push({ seq: 100, x: -1, z: 0 });
  assert.equal(prediction.position?.x, 1.75);
});
