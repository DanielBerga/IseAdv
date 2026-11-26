import type { Scene } from '@babylonjs/core/scene.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { sampleTerrainColor } from './terrain-biomes.js';

export interface ChunkLodConfig {
  level: number;
  stride: number;
  maxDistance: number;
}

export interface ChunkEntry {
  cx: number;
  cz: number;
  file: string;
  minY: number;
  maxY: number;
}

export interface ChunkManifest {
  version: number;
  chunkSize: number;
  gridVerts: number;
  minY: number;
  maxY: number;
  seaLevel: number;
  lods: ChunkLodConfig[];
  chunks: ChunkEntry[];
}

export interface ChunkStats {
  enabled: boolean;
  ready: boolean;
  total: number;
  loadedData: number;
  activeMeshes: number;
  byLod: [number, number, number, number];
  triangles: number;
}

const SKIRT_DEPTH = 28;
const READY_RADIUS = 4500;
const MAX_CONCURRENT_FETCHES = 6;
const MAX_REBUILDS_PER_FRAME = 2;

export function decodeHeight(raw: number, minY: number, maxY: number): number {
  return minY + (raw / 65535) * (maxY - minY);
}

export function selectChunkLod(
  dist: number,
  currentLod: number | undefined,
  lods: readonly ChunkLodConfig[],
  hysteresis = 250,
): number {
  for (let i = 0; i < lods.length; i++) {
    const pad = currentLod !== undefined && currentLod <= i ? hysteresis : 0;
    if (dist <= lods[i]!.maxDistance + pad) return i;
  }
  return Math.max(0, lods.length - 1);
}

export function sampleChunkHeight(
  heights: Uint16Array,
  gridVerts: number,
  minY: number,
  maxY: number,
  chunkSize: number,
  localX: number,
  localZ: number,
): number {
  const cells = gridVerts - 1;
  const fx = Math.max(0, Math.min(cells, (localX / chunkSize) * cells));
  const fz = Math.max(0, Math.min(cells, (localZ / chunkSize) * cells));
  const ix0 = Math.min(cells - 1, Math.floor(fx));
  const iz0 = Math.min(cells - 1, Math.floor(fz));
  const tx = fx - ix0;
  const tz = fz - iz0;
  const h00 = decodeHeight(heights[iz0 * gridVerts + ix0]!, minY, maxY);
  const h10 = decodeHeight(heights[iz0 * gridVerts + ix0 + 1]!, minY, maxY);
  const h01 = decodeHeight(heights[(iz0 + 1) * gridVerts + ix0]!, minY, maxY);
  const h11 = decodeHeight(heights[(iz0 + 1) * gridVerts + ix0 + 1]!, minY, maxY);
  const hx0 = h00 + (h10 - h00) * tx;
  const hx1 = h01 + (h11 - h01) * tx;
  return hx0 + (hx1 - hx0) * tz;
}

export function buildChunkGeometry(
  heights: Uint16Array,
  manifest: ChunkManifest,
  cx: number,
  cz: number,
  stride: number,
) {
  const N = manifest.gridVerts;
  const cells = N - 1;
  const stepMeters = manifest.chunkSize / cells;
  const side = Math.floor(cells / stride) + 1;
  const originX = cx * manifest.chunkSize;
  const originZ = cz * manifest.chunkSize;
  const cutoffY = manifest.seaLevel - 15;

  const yAt = (ix: number, iz: number) => decodeHeight(heights[iz * N + ix]!, manifest.minY, manifest.maxY);

  const vertCount = side * side + side * 4;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 4);
  const indexList: number[] = [];

  const writeVertex = (dst: number, ix: number, iz: number, yOffset = 0) => {
    const wx = originX + ix * stepMeters;
    const wz = originZ + iz * stepMeters;
    const wy = yAt(ix, iz) + yOffset;
    positions[dst * 3] = wx;
    positions[dst * 3 + 1] = wy;
    positions[dst * 3 + 2] = wz;

    const ixL = Math.max(0, ix - 1);
    const ixR = Math.min(cells, ix + 1);
    const izD = Math.max(0, iz - 1);
    const izU = Math.min(cells, iz + 1);
    const dx = (yAt(ixR, iz) - yAt(ixL, iz)) / (Math.max(1, ixR - ixL) * stepMeters);
    const dz = (yAt(ix, izU) - yAt(ix, izD)) / (Math.max(1, izU - izD) * stepMeters);
    const nx = -dx;
    const ny = 1;
    const nz = -dz;
    const invLen = 1 / Math.hypot(nx, ny, nz);
    normals[dst * 3] = nx * invLen;
    normals[dst * 3 + 1] = ny * invLen;
    normals[dst * 3 + 2] = nz * invLen;

    const [cr, cg, cb] = sampleTerrainColor(wx, wy, wz, ny * invLen, manifest.seaLevel);
    const shade = yOffset < 0 ? 0.78 : 1;
    colors[dst * 4] = cr * shade;
    colors[dst * 4 + 1] = cg * shade;
    colors[dst * 4 + 2] = cb * shade;
    colors[dst * 4 + 3] = 1;
  };

  for (let rz = 0; rz < side; rz++) {
    const iz = rz * stride;
    for (let rx = 0; rx < side; rx++) {
      writeVertex(rz * side + rx, rx * stride, iz);
    }
  }

  for (let rz = 0; rz < side - 1; rz++) {
    for (let rx = 0; rx < side - 1; rx++) {
      const i00 = rz * side + rx;
      const i10 = i00 + 1;
      const i01 = i00 + side;
      const i11 = i01 + 1;
      const y00 = positions[i00 * 3 + 1]!;
      const y10 = positions[i10 * 3 + 1]!;
      const y01 = positions[i01 * 3 + 1]!;
      const y11 = positions[i11 * 3 + 1]!;
      if (y00 < cutoffY && y10 < cutoffY && y01 < cutoffY && y11 < cutoffY) continue;
      // Winding da grade Babylon (CreateTiledGroundVertexData) para front-face voltada para +Y.
      indexList.push(i10, i11, i01, i00, i10, i01);
    }
  }

  let skirtCursor = side * side;
  const addSkirt = (count: number, coordAt: (k: number) => { topIdx: number; ix: number; iz: number }, flipWinding: boolean) => {
    const base = skirtCursor;
    for (let k = 0; k < count; k++) {
      const { ix, iz } = coordAt(k);
      writeVertex(skirtCursor++, ix, iz, -SKIRT_DEPTH);
    }
    for (let k = 0; k < count - 1; k++) {
      const topA = coordAt(k).topIdx;
      const topB = coordAt(k + 1).topIdx;
      if (positions[topA * 3 + 1]! < cutoffY && positions[topB * 3 + 1]! < cutoffY) continue;
      const botA = base + k;
      const botB = base + k + 1;
      if (flipWinding) indexList.push(topB, botB, botA, topB, botA, topA);
      else indexList.push(topA, botA, botB, topA, botB, topB);
    }
  };

  const maxStep = (side - 1) * stride;
  addSkirt(side, k => ({ topIdx: k, ix: k * stride, iz: 0 }), false);
  addSkirt(side, k => ({ topIdx: (side - 1) * side + k, ix: k * stride, iz: maxStep }), true);
  addSkirt(side, k => ({ topIdx: k * side, ix: 0, iz: k * stride }), true);
  addSkirt(side, k => ({ topIdx: k * side + (side - 1), ix: maxStep, iz: k * stride }), false);

  const indices = new Uint32Array(indexList);
  return { positions, normals, colors, indices, triangles: indices.length / 3 };
}

function chunkKey(cx: number, cz: number): string {
  return `${cx}_${cz}`;
}

export class ContinentTerrainStreamer {
  private manifest: ChunkManifest | undefined;
  private dataCache = new Map<string, Uint16Array>();
  private loading = new Set<string>();
  private meshes = new Map<string, { mesh: Mesh; lod: number; triangles: number }>();
  private material: StandardMaterial;
  private enabled = true;
  private ready = false;
  private disposed = false;
  private pendingLodWork = false;
  private lastFocus = { x: Number.NaN, z: Number.NaN };
  private baseUrl: string;

  constructor(
    private scene: Scene,
    baseUrl: string,
    private onReadyChanged: (ready: boolean) => void = () => {},
  ) {
    this.baseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    this.material = new StandardMaterial('continent-chunks-mat', scene);
    this.material.diffuseColor = Color3.White();
    this.material.specularColor = Color3.Black();
    void this.loadManifest();
  }

  private async loadManifest(): Promise<void> {
    try {
      const res = await fetch(`${this.baseUrl}assets/continent/chunks/manifest.json`);
      if (!res.ok || this.disposed) return;
      this.manifest = (await res.json()) as ChunkManifest;
      this.lastFocus.x = Number.NaN;
    } catch {
      // Sem manifesto em testes headless sem servidor estático; mantém fallback GLB.
    }
  }

  private async fetchChunk(entry: ChunkEntry): Promise<void> {
    const key = chunkKey(entry.cx, entry.cz);
    if (this.loading.has(key) || this.dataCache.has(key) || this.disposed) return;
    this.loading.add(key);
    try {
      const res = await fetch(`${this.baseUrl}assets/continent/chunks/${entry.file}`);
      if (!res.ok || this.disposed) return;
      const buf = await res.arrayBuffer();
      if (this.disposed) return;
      this.dataCache.set(key, new Uint16Array(buf));
    } catch {
      // Erro transitório de rede; será reavaliado no próximo update.
    } finally {
      this.loading.delete(key);
    }
  }

  private applyChunkMesh(entry: ChunkEntry, heights: Uint16Array, lod: number): void {
    const manifest = this.manifest!;
    const key = chunkKey(entry.cx, entry.cz);
    const stride = manifest.lods[lod]!.stride;
    const geom = buildChunkGeometry(heights, manifest, entry.cx, entry.cz, stride);
    const existing = this.meshes.get(key);
    if (geom.triangles === 0) {
      if (existing) { existing.mesh.dispose(); this.meshes.delete(key); }
      return;
    }
    const mesh = existing?.mesh ?? new Mesh(`chunk_${key}`, this.scene);
    const vertexData = new VertexData();
    vertexData.positions = geom.positions;
    vertexData.normals = geom.normals;
    vertexData.colors = geom.colors;
    vertexData.indices = geom.indices;
    vertexData.applyToMesh(mesh, false);
    mesh.material = this.material;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    mesh.setEnabled(this.enabled);
    mesh.alwaysSelectAsActiveMesh = false;
    mesh.freezeWorldMatrix();
    this.meshes.set(key, { mesh, lod, triangles: geom.triangles });
  }

  update(focusX: number, focusZ: number): void {
    if (this.disposed || !this.enabled || !this.manifest) return;
    const moved = Number.isNaN(this.lastFocus.x) || Math.hypot(focusX - this.lastFocus.x, focusZ - this.lastFocus.z) >= 120;
    const hasPendingWork = this.loading.size > 0 || this.pendingLodWork || this.meshes.size < this.manifest.chunks.length;
    if (!moved && !hasPendingWork) return;
    this.lastFocus.x = focusX;
    this.lastFocus.z = focusZ;

    const half = this.manifest.chunkSize * 0.5;
    const ordered = this.manifest.chunks.map(entry => {
      const centerX = entry.cx * this.manifest!.chunkSize + half;
      const centerZ = entry.cz * this.manifest!.chunkSize + half;
      const dx = Math.max(0, Math.abs(focusX - centerX) - half);
      const dz = Math.max(0, Math.abs(focusZ - centerZ) - half);
      return { entry, dist: Math.hypot(dx, dz) };
    }).sort((a, b) => a.dist - b.dist);

    let rebuilds = 0;
    let nearReady = true;
    let moreRebuildsNeeded = false;
    for (const { entry, dist } of ordered) {
      const key = chunkKey(entry.cx, entry.cz);
      const heights = this.dataCache.get(key);
      if (!heights) {
        if (dist <= READY_RADIUS) nearReady = false;
        if (this.loading.size < MAX_CONCURRENT_FETCHES) void this.fetchChunk(entry);
        continue;
      }
      const existing = this.meshes.get(key);
      const wantedLod = selectChunkLod(dist, existing?.lod, this.manifest.lods);
      if (!existing || existing.lod !== wantedLod) {
        if (!existing && dist <= READY_RADIUS) nearReady = false;
        if (rebuilds < MAX_REBUILDS_PER_FRAME) {
          this.applyChunkMesh(entry, heights, wantedLod);
          rebuilds++;
        } else {
          moreRebuildsNeeded = true;
        }
      }
    }
    this.pendingLodWork = moreRebuildsNeeded;

    const effectiveReady = this.ready || nearReady;
    if (effectiveReady !== this.ready) {
      this.ready = effectiveReady;
      this.onReadyChanged(effectiveReady);
    }
  }

  heightAt(x: number, z: number): number | null {
    if (!this.manifest) return null;
    const size = this.manifest.chunkSize;
    const cx = Math.floor(x / size);
    const cz = Math.floor(z / size);
    const heights = this.dataCache.get(chunkKey(cx, cz));
    if (!heights) return null;
    return sampleChunkHeight(
      heights,
      this.manifest.gridVerts,
      this.manifest.minY,
      this.manifest.maxY,
      size,
      x - cx * size,
      z - cz * size,
    );
  }

  isEnabled(): boolean { return this.enabled; }
  isReady(): boolean { return this.ready; }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    for (const entry of this.meshes.values()) entry.mesh.setEnabled(enabled);
    if (enabled) this.lastFocus.x = Number.NaN;
    this.onReadyChanged(enabled && this.ready);
  }

  setWireframe(enabled: boolean): void {
    this.material.wireframe = enabled;
  }

  stats(): ChunkStats {
    const byLod: [number, number, number, number] = [0, 0, 0, 0];
    let triangles = 0;
    for (const entry of this.meshes.values()) {
      const idx = Math.max(0, Math.min(3, entry.lod));
      byLod[idx]!++;
      triangles += entry.triangles;
    }
    return {
      enabled: this.enabled,
      ready: this.ready,
      total: this.manifest?.chunks.length ?? 0,
      loadedData: this.dataCache.size,
      activeMeshes: this.meshes.size,
      byLod,
      triangles,
    };
  }

  dispose(): void {
    this.disposed = true;
    for (const entry of this.meshes.values()) entry.mesh.dispose();
    this.meshes.clear();
    this.dataCache.clear();
    this.material.dispose();
  }
}
