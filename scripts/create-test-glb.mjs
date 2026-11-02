// Cubo geométrico trivial, 1 m de altura, pivô no centro da base. Sem arte/recursos externos.
import { mkdir, writeFile } from 'node:fs/promises';
const faces = [
  [[1, 0, 0], [[.5, 0, -.5], [.5, 1, -.5], [.5, 1, .5], [.5, 0, .5]]],
  [[-1, 0, 0], [[-.5, 0, .5], [-.5, 1, .5], [-.5, 1, -.5], [-.5, 0, -.5]]],
  [[0, 1, 0], [[-.5, 1, -.5], [-.5, 1, .5], [.5, 1, .5], [.5, 1, -.5]]],
  [[0, -1, 0], [[-.5, 0, .5], [-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5]]],
  [[0, 0, 1], [[-.5, 0, .5], [.5, 0, .5], [.5, 1, .5], [-.5, 1, .5]]],
  [[0, 0, -1], [[.5, 0, -.5], [-.5, 0, -.5], [-.5, 1, -.5], [.5, 1, -.5]]],
];
const positions = [], normals = [], indices = [];
const flat = process.argv.includes('--flat');
for (const [normal, vertices] of faces) {
  const start = positions.length / 3;
  for (const vertex of vertices) { positions.push(vertex[0], vertex[1] * (flat ? .5 : 1), vertex[2]); normals.push(...normal); }
  indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
}
const bin = Buffer.concat([Buffer.from(new Float32Array(positions).buffer), Buffer.from(new Float32Array(normals).buffer), Buffer.from(new Uint16Array(indices).buffer)]);
const gltf = {
  asset: { version: '2.0', generator: 'ISEKAI create-test-glb.mjs — geometric test only' }, scene: 0,
  scenes: [{ nodes: [0] }], nodes: [{ name: 'test-cube-base-pivot', mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
  materials: [{ name: flat ? 'test-cyan' : 'test-gold', pbrMetallicRoughness: { baseColorFactor: flat ? [.2, .75, .9, 1] : [.95, .62, .2, 1], metallicFactor: 0, roughnessFactor: 1 } }],
  buffers: [{ byteLength: bin.length }],
  bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 288, target: 34962 }, { buffer: 0, byteOffset: 288, byteLength: 288, target: 34962 }, { buffer: 0, byteOffset: 576, byteLength: 72, target: 34963 }],
  accessors: [{ bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-.5, 0, -.5], max: [.5, flat ? .5 : 1, .5] }, { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' }, { bufferView: 2, componentType: 5123, count: 36, type: 'SCALAR' }],
};
const raw = Buffer.from(JSON.stringify(gltf)), json = Buffer.alloc(Math.ceil(raw.length / 4) * 4, 32); raw.copy(json);
const header = Buffer.alloc(20); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + bin.length, 8); header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
const binHeader = Buffer.alloc(8); binHeader.writeUInt32LE(bin.length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
const output = new URL(`../apps/client/public/assets/${flat ? 'test-marker-flat' : 'test-marker'}.glb`, import.meta.url);
await mkdir(new URL('./', output), { recursive: true });
await writeFile(output, Buffer.concat([header, json, binHeader, bin]), { flag: process.argv.includes('--force') ? 'w' : 'wx' });
console.info('GLB geométrico criado; só --force permite substituir um arquivo existente.');
