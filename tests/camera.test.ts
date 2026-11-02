import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { followCharacter } from '../apps/client/src/camera.ts';

test('câmera acompanha por translação sem alterar raio, alpha ou beta', () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const camera = new ArcRotateCamera('regression', -1.2, 0.9, 18, new Vector3(0, 0.8, 0), scene);
  camera.getViewMatrix(true);
  const original = camera.position.clone();
  try {
    followCharacter(camera, 7, -4);
    camera.getViewMatrix(true);
    assert.equal(camera.radius, 18);
    assert.equal(camera.alpha, -1.2); assert.equal(camera.beta, 0.9);
    assert(Math.abs(Vector3.Distance(camera.position, camera.target) - 18) < 1e-6);
    assert(Math.abs(camera.position.x - original.x - 7) < 1e-6);
    assert(Math.abs(camera.position.z - original.z + 4) < 1e-6);
    camera.radius = 10; // representa zoom solicitado pelo usuário
    followCharacter(camera, -3, 8); camera.getViewMatrix(true);
    assert.equal(camera.radius, 10);
    assert(Math.abs(Vector3.Distance(camera.position, camera.target) - 10) < 1e-6);
  } finally { scene.dispose(); engine.dispose(); }
});
