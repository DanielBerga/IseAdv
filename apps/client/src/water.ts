import { Scene } from '@babylonjs/core/scene.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';

function buildRiverRibbonGeometry(points: readonly [number, number][], y: number, halfWidth: number) {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)]!;
    const next = points[Math.min(points.length - 1, i + 1)]!;
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len;
    const rz = dx / len;
    const [px, pz] = points[i]!;
    positions.push(px - rx * halfWidth, y, pz - rz * halfWidth);
    positions.push(px + rx * halfWidth, y, pz + rz * halfWidth);
    normals.push(0, 1, 0, 0, 1, 0);

    if (i < points.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint32Array(indices) };
}

export function createContinentWater(scene: Scene, oceanGround: Mesh) {
  const oceanMat = new StandardMaterial('continent-ocean-mat', scene);
  oceanMat.diffuseColor = Color3.FromHexString('#24526b');
  oceanMat.specularColor = Color3.FromHexString('#7eb0c9');
  oceanMat.specularPower = 48;
  oceanMat.backFaceCulling = false;
  oceanGround.material = oceanMat;
  oceanGround.isPickable = false;

  // Lagoa Espelhada da Salina (fundo liso em ~-41,3 m; margem rasa ~-28,7 m)
  const lagoonMat = new StandardMaterial('salina-lagoon-mat', scene);
  lagoonMat.diffuseColor = Color3.FromHexString('#7bc4d1');
  lagoonMat.specularColor = Color3.FromHexString('#d9f4fa');
  lagoonMat.specularPower = 96;
  lagoonMat.alpha = 0.72;
  lagoonMat.backFaceCulling = false;

  const lagoon = CreateDisc('salina-lagoon-water', { radius: 1, tessellation: 48 }, scene);
  lagoon.rotation.x = Math.PI / 2;
  lagoon.scaling.set(2050, 880, 1);
  lagoon.position.set(-6700, -31.5, -1650);
  lagoon.material = lagoonMat;
  lagoon.isPickable = false;
  lagoon.freezeWorldMatrix();

  // Rio Principal da Mata das Feras (canal em ~+29,75 m; margens aluviais em ~+64,75 m; vau em +53,9 m)
  const riverMat = new StandardMaterial('mata-river-mat', scene);
  riverMat.diffuseColor = Color3.FromHexString('#3f8a85');
  riverMat.specularColor = Color3.FromHexString('#a6dcd8');
  riverMat.specularPower = 64;
  riverMat.alpha = 0.74;
  riverMat.backFaceCulling = false;

  const riverMesh = new Mesh('mata-river-water', scene);
  const riverGeom = buildRiverRibbonGeometry(
    [
      [-2250, 5300],
      [-2050, 4780],
      [-1850, 4250],
      [-1700, 3780],
      [-1550, 3300],
      [-1350, 2900],
      [-1150, 2500],
      [-970, 2220],
      [-800, 1950],
    ],
    36.0,
    185,
  );
  const vdata = new VertexData();
  vdata.positions = riverGeom.positions;
  vdata.normals = riverGeom.normals;
  vdata.indices = riverGeom.indices;
  vdata.applyToMesh(riverMesh, false);
  riverMesh.material = riverMat;
  riverMesh.isPickable = false;
  riverMesh.freezeWorldMatrix();

  return {
    dispose() {
      lagoon.dispose();
      lagoonMat.dispose();
      riverMesh.dispose();
      riverMat.dispose();
      oceanMat.dispose();
    },
  };
}
