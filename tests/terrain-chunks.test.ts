import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildChunkGeometry,
  decodeHeight,
  sampleChunkHeight,
  selectChunkLod,
  type ChunkManifest,
} from '../apps/client/src/terrain-chunks.ts';

const chunksDir = join(
  dirname(fileURLToPath(import.meta.url)),
  '../apps/client/public/assets/continent/chunks',
);

function loadManifest(): ChunkManifest {
  return JSON.parse(readFileSync(join(chunksDir, 'manifest.json'), 'utf8')) as ChunkManifest;
}

function loadChunkHeights(file: string): Uint16Array {
  const buf = readFileSync(join(chunksDir, file));
  return new Uint16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
}

test('chunks do continente: manifesto, binarios, cotas e emenda exata nas bordas', () => {
  const manifest = loadManifest();
  assert.equal(manifest.version, 1);
  assert.equal(manifest.chunkSize, 2000);
  assert.equal(manifest.gridVerts, 129);
  assert.equal(manifest.lods.length, 4);
  assert(manifest.chunks.length >= 60, `esperado >= 60 chunks, recebido ${manifest.chunks.length}`);

  const expectedBytes = manifest.gridVerts * manifest.gridVerts * 2;
  for (const entry of manifest.chunks) {
    const filePath = join(chunksDir, entry.file);
    assert(existsSync(filePath), `arquivo ausente: ${entry.file}`);
    assert.equal(statSync(filePath).size, expectedBytes, `tamanho inesperado em ${entry.file}`);
  }

  const heightAt = (wx: number, wz: number) => {
    const cx = Math.floor(wx / manifest.chunkSize);
    const cz = Math.floor(wz / manifest.chunkSize);
    const entry = manifest.chunks.find(c => c.cx === cx && c.cz === cz);
    assert(entry, `chunk inexistente para (${wx}, ${wz})`);
    return sampleChunkHeight(
      loadChunkHeights(entry.file),
      manifest.gridVerts,
      manifest.minY,
      manifest.maxY,
      manifest.chunkSize,
      wx - cx * manifest.chunkSize,
      wz - cz * manifest.chunkSize,
    );
  };

  assert(Math.abs(heightAt(0, 0)) < 0.1, `Convergenia deve ser ~0 m (foi ${heightAt(0, 0)})`);
  assert(Math.abs(heightAt(4400, 1600) - 151.3) < 1.5, `Planalto ~151.3 m`);
  assert(Math.abs(heightAt(-3200, 3150) - 155.2) < 1.5, `Mata ~155.2 m`);
  assert(Math.abs(heightAt(5200, -2050) - 169.7) < 1.5, `Bastilha ~169.7 m`);
  assert(heightAt(-6000, -1800) < -35, `Salina Lagoa submersa abaixo de -35 m`);

  // Emenda exata entre c_0_0 (borda direita) e c_1_0 (borda esquerda)
  const c00 = loadChunkHeights('c_0_0.bin');
  const c10 = loadChunkHeights('c_1_0.bin');
  const n = manifest.gridVerts;
  for (let iz = 0; iz < n; iz++) {
    const right = decodeHeight(c00[iz * n + (n - 1)]!, manifest.minY, manifest.maxY);
    const left = decodeHeight(c10[iz * n]!, manifest.minY, manifest.maxY);
    assert(Math.abs(right - left) < 1e-6, `fresta na borda iz=${iz}: ${right} vs ${left}`);
  }
});

test('chunks LOD: histerese e construcao geometrica valida nos 4 niveis', () => {
  const manifest = loadManifest();
  assert.equal(selectChunkLod(1200, undefined, manifest.lods), 0);
  assert.equal(selectChunkLod(2750, 0, manifest.lods, 250), 0, 'histerese segura LOD0 ate 2850 m');
  assert.equal(selectChunkLod(2900, 0, manifest.lods, 250), 1);
  assert.equal(selectChunkLod(20000, undefined, manifest.lods), 3);

  const c00 = loadChunkHeights('c_0_0.bin');
  let prevTriangles = Infinity;
  for (const lod of manifest.lods) {
    const geom = buildChunkGeometry(c00, manifest, 0, 0, lod.stride);
    assert(geom.triangles > 0 && geom.triangles < prevTriangles, `stride ${lod.stride} deve reduzir triangulos`);
    prevTriangles = geom.triangles;
    const maxVertex = geom.positions.length / 3 - 1;
    assert.equal(geom.colors.length, (geom.positions.length / 3) * 4, 'vertex colors completos por vertice');
    for (let i = 0; i < geom.colors.length; i++) {
      assert(Number.isFinite(geom.colors[i]!) && geom.colors[i]! >= 0 && geom.colors[i]! <= 1);
    }
    for (let i = 0; i < geom.indices.length; i++) {
      assert(geom.indices[i]! <= maxVertex, 'indice fora dos limites');
    }
    for (let i = 1; i < geom.normals.length; i += 3) {
      assert(Number.isFinite(geom.normals[i]!) && geom.normals[i]! > 0, 'normal deve apontar para cima');
    }
  }
});
