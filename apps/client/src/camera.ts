import type { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';

/** Translada a órbita junto com o alvo, preservando o zoom e o giro do jogador. */
export function followCharacter(camera: ArcRotateCamera, x: number, z: number, y = 0): void {
  camera.setTarget(new Vector3(x, y + 0.8, z), false, true, true);
}
