import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js';
import type { AssetContainer, InstantiatedEntries } from '@babylonjs/core/assetContainer.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
import '@babylonjs/core/Meshes/instancedMesh.js';
import '@babylonjs/loaders/glTF/index.js';
import type { ObjectTransform } from '@isekai/shared';

type Entry = { refs: number; promise: Promise<AssetContainer>; disposed: boolean };
export interface AssetLease { root: TransformNode; dispose(): void }

export function applyObjectTransform(root: TransformNode, transform: ObjectTransform) {
  root.position.set(transform.position.x, transform.position.y, transform.position.z);
  root.rotation.set(0, transform.rotationY, 0);
  root.scaling.set(transform.scale.x, transform.scale.y, transform.scale.z);
}

/** Um container por caminho enquanto houver usos; nenhum cache residente após o último. */
export class RegionAssets {
  private cache = new Map<string, Entry>();
  private leases = new Set<AssetLease>();
  private disposed = false;
  private loadRequests = 0;
  private loadFailures = 0;
  constructor(private scene: Scene, private load = (url: string) => LoadAssetContainerAsync(url, scene)) {}
  private free(path: string, entry: Entry) {
    if (--entry.refs > 0) return;
    if (this.cache.get(path) === entry) this.cache.delete(path);
    void entry.promise.then(container => { if (!entry.disposed) { entry.disposed = true; container.dispose(); } }).catch(() => {});
  }
  async acquire(path: string, objectId: string, transform: ObjectTransform): Promise<AssetLease> {
    if (this.disposed) throw new Error(`${objectId}: catálogo já liberado`);
    let entry = this.cache.get(path);
    if (!entry) {
      this.loadRequests++;
      entry = { refs: 0, disposed: false, promise: Promise.resolve().then(() => this.load(path)).catch(error => { this.loadFailures++; throw error; }) };
      this.cache.set(path, entry);
    }
    entry.refs++;
    let entries: InstantiatedEntries | undefined, root: TransformNode | undefined;
    try {
      const container = await entry.promise;
      if (this.disposed) throw new Error(`${objectId}: carregamento cancelado pelo descarte`);
      // Não importar câmeras/luzes/animação/scripts de um asset como configuração do jogo.
      if (container.cameras.length || container.lights.length || container.animationGroups.length || container.meshes.some(mesh => mesh.actionManager)) throw new Error(`${objectId}: asset deve conter só geometria/material de teste, sem câmeras/luzes/animação/ações`);
      entries = container.instantiateModelsToScene(name => `${objectId}/${name}`, false);
      root = new TransformNode(objectId, this.scene);
      for (const node of entries.rootNodes) node.parent = root;
      applyObjectTransform(root, transform);
      let released = false;
      const models = entries, parent = root, ownedEntry = entry;
      const lease: AssetLease = { root, dispose: () => {
        if (released) return; released = true;
        this.leases.delete(lease); models.dispose(); parent.dispose(); this.free(path, ownedEntry);
      } };
      this.leases.add(lease);
      return lease;
    } catch (error) {
      entries?.dispose(); root?.dispose(); this.free(path, entry); throw error;
    }
  }
  info() { return { containers: this.cache.size, instances: this.leases.size, references: [...this.cache.values()].reduce((sum, entry) => sum + entry.refs, 0), loadRequests: this.loadRequests, loadFailures: this.loadFailures }; }
  dispose() {
    if (this.disposed) return; this.disposed = true;
    for (const lease of [...this.leases]) lease.dispose();
    for (const entry of this.cache.values()) void entry.promise.then(container => { if (!entry.disposed) { entry.disposed = true; container.dispose(); } }).catch(() => {});
    this.cache.clear();
  }
}
