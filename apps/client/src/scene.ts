import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCapsule } from '@babylonjs/core/Meshes/Builders/capsuleBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { colliderVisual, type RegionState, type MoveInput } from '@isekai/shared';
import { heroFactory } from './hero';
import { adventureView } from './adventure-view';
import { content, region, regionRevision } from './content';
import { RegionAssets, type AssetLease } from './assets';
import { ResolutionController, type Quality } from './metrics';
import { followCharacter } from './camera';
import { LocalPrediction } from './prediction';

export function createRegionScene(canvas: HTMLCanvasElement, onCount: (count: number) => void, onContent: (message: string, failed: boolean) => void = () => {}) {
  const context = canvas.getContext('webgl2', { antialias: false, alpha: false, stencil: true });
  if (!context) throw new Error('WebGL 2 indisponível. Use Edge/Chrome com aceleração gráfica habilitada.');
  const engine = new Engine(context, false, { preserveDrawingBuffer: false }, false);
  const scene = new Scene(engine);
  const background = Color3.FromHexString(content.presentation.background);
  scene.clearColor = new Color4(background.r, background.g, background.b, 1);
  if (region.adventure) { scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=60;scene.fogEnd=150;scene.fogColor=background; }
  const camera = new ArcRotateCamera('camera', -Math.PI / 2, 1.05, 18, new Vector3(region.adventure?.hub.x??0, 0.8, region.adventure?.hub.z??0), scene);
  camera.lowerRadiusLimit = 6;
  camera.upperRadiusLimit = 24;
  camera.lowerBetaLimit = 0.3;
  camera.upperBetaLimit = 1.4;
  camera.panningSensibility = 0;
  camera.wheelPrecision = 30;
  camera.keysUp = []; camera.keysDown = []; camera.keysLeft = []; camera.keysRight = [];
  camera.attachControl(canvas, true);
  const light = content.presentation.light;
  new HemisphericLight('light', new Vector3(light.direction.x, light.direction.y, light.direction.z), scene).intensity = light.intensity;

  function material(name: string, hex: string) {
    const value = new StandardMaterial(name, scene);
    value.diffuseColor = Color3.FromHexString(hex);
    value.specularColor = Color3.Black();
    value.freeze();
    return value;
  }
  const ground = CreateGround('ground', { width: region.width, height: region.depth, subdivisions: 1 }, scene);
  ground.material = material('ground-color', content.presentation.ground);
  ground.freezeWorldMatrix();
  const obstacleMaterial = material('obstacles', content.presentation.colliderColor);
  for (const object of content.presentation.objects) if (object.kind === 'collider') {
    const visual = colliderVisual(content, object.colliderId);
    const mesh = CreateBox(object.id, visual.size, scene);
    mesh.position.set(visual.position.x, visual.position.y, visual.position.z);
    mesh.material = obstacleMaterial;
    mesh.freezeWorldMatrix();
  }
  const colors = ['#f0b773', '#7cccdc', '#bca4e6', '#ed99b3', '#95c57d', '#e4d17d', '#8dafe6', '#d5a38c'];
  const visitorMaterials = colors.map((hex, index) => material(`visitor-${index}`, hex));
  const selfMaterial = material('self', '#edf5ec');
  const ring = CreateTorus('self-ring', { diameter: 1.35, thickness: 0.06, tessellation: 24 }, scene);
  ring.material = material('ring', '#f9da85');
  ring.setEnabled(false);
  const characters = new Map<string, Mesh>();
  const targets = new Map<string, Vector3>();
  const makeHero = region.adventure ? heroFactory(scene) : undefined;
  const animations = new Map<string, ReturnType<ReturnType<typeof heroFactory>>>();
  const adventure = region.adventure ? adventureView(scene,region) : undefined;
  const prediction = new LocalPrediction(region);
  let selfId = '';
  let quality: Quality = 'auto';
  let adaptive = new ResolutionController();
  let testTotal = 0;
  let savedOrbit: { alpha: number; beta: number; radius: number } | undefined;
  const testFigures: Mesh[] = [];
  const telemetry = new Set<(frameMs: number, renderMs: number) => void>();
  const assetPool = new RegionAssets(scene);
  const assetLeases = new Map<string, AssetLease>();
  let contentDisposed = false;
  let loading: Promise<void> | undefined;
  async function loadObjects() {
    if (loading) return loading;
    onContent('Carregando objetos de teste…', false);
    loading = (async () => {
      const errors: string[] = [];
      await Promise.all(content.presentation.objects.filter(object => object.kind === 'asset').map(async object => {
        if (assetLeases.has(object.id)) return;
        const asset = content.assets.find(asset => asset.id === object.assetId)!;
        try {
          const lease = await assetPool.acquire(`${import.meta.env.BASE_URL}${asset.path}`, object.id, object.transform);
          if (contentDisposed) lease.dispose(); else assetLeases.set(object.id, lease);
        } catch (error) { errors.push(`${object.id} (${asset.path}): ${error instanceof Error ? error.message : String(error)}`); }
      }));
      if (!contentDisposed) onContent(errors.length ? `Objetos indisponíveis. ${errors.join(' · ')} Tente novamente.` : `${assetLeases.size} objetos GLB/glTF de teste carregados.`, errors.length > 0);
    })();
    try { await loading; } finally { loading = undefined; }
  }
  async function releaseObjects() {
    await loading;
    for (const lease of assetLeases.values()) lease.dispose();
    assetLeases.clear();
    await Promise.resolve();
    // Babylon agenda a remoção de observadores; aguardar antes de publicar contagens.
    await new Promise(resolve => window.setTimeout(resolve, 0));
    if (!contentDisposed) onContent('Objetos decorativos liberados. Sala e colisores continuam ativos.', false);
  }
  function contentInfo() {
    return { regionId: region.id, rulesHash: regionRevision, objects: [...assetLeases.keys()], assets: assetPool.info(), resources: {
      meshes: scene.meshes.length, materials: scene.materials.length, textures: scene.textures.length, geometries: scene.geometries.length, transformNodes: scene.transformNodes.length,
      observers: { pointer: scene.onPointerObservable.observers.length, beforeRender: scene.onBeforeRenderObservable.observers.length, sceneDispose: scene.onDisposeObservable.observers.length, contextRestored: engine.onContextRestoredObservable.observers.length, telemetry: telemetry.size },
    } };
  }
  function removeFirstObject() {
    const first = assetLeases.keys().next().value;
    if (first) { assetLeases.get(first)!.dispose(); assetLeases.delete(first); }
    onContent(`${assetLeases.size} objeto(s) decorativo(s) restante(s).`, false);
  }
  void loadObjects();
  let lastInput = { seq: -1, x: 0, z: 0, at: 0 };
  let orbitStart: number | undefined;

  function rebuildFigures() {
    const wanted = Math.max(0, testTotal - characters.size);
    if (wanted === testFigures.length) return;
    for (const mesh of testFigures) mesh.dispose();
    testFigures.length = 0;
    for (let i = 0; i < wanted; i++) {
      const mesh = CreateCapsule(`test-figure-${i}`, { height: 1.8, radius: 0.38, tessellation: 12, subdivisions: 1, capSubdivisions: 3 }, scene);
      mesh.material = visitorMaterials[i % colors.length]!;
      mesh.position.set((i % 5 - 2) * 1.8, 0.9, (Math.floor(i / 5) - 2.5) * 1.6);
      mesh.freezeWorldMatrix();
      testFigures.push(mesh);
    }
  }

  function clear() {
    for (const mesh of characters.values()) mesh.dispose();
    characters.clear();
    animations.clear(); adventure?.clear();
    targets.clear();
    prediction.reset();
    ring.setEnabled(false);
    followCharacter(camera, region.adventure?.hub.x??0, region.adventure?.hub.z??0);
    onCount(0);
    rebuildFigures();
  }

  function sync(state: RegionState, localId: string) {
    selfId = localId;
    adventure?.sync(state,localId);
    for (const [id, mesh] of characters) {
      if (!state.visitors.has(id)) { mesh.dispose(); characters.delete(id); targets.delete(id); animations.delete(id); }
    }
    state.visitors.forEach((visitor, id) => {
      let mesh = characters.get(id);
      if (!mesh) {
        if (makeHero) { const model=makeHero(`visitor-${id}`,id===selfId);mesh=model.root;animations.set(id,model); }
        else { mesh = CreateCapsule(`visitor-${id}`, { height: 1.8, radius: 0.38, tessellation: 12, subdivisions: 1, capSubdivisions: 3 }, scene);mesh.material = id === selfId ? selfMaterial : visitorMaterials[visitor.slot % colors.length]!; }
        characters.set(id, mesh);
        mesh.position.set(visitor.x, 0.9, visitor.z);
      }
      targets.set(id, new Vector3(visitor.x, 0.9, visitor.z));
      if (id === selfId) prediction.reconcile(visitor, visitor.lastSeq);
    });
    onCount(characters.size);
    rebuildFigures();
  }

  function resize() {
    if (quality === 'reference') { engine.setHardwareScalingLevel(1); engine.setSize(1280,720); return; }
    const bounds = canvas.getBoundingClientRect();
    const scale = quality === 'auto' ? adaptive.scale : quality === 'medium' ? 0.75 : quality === 'low' ? 0.5 : 1;
    engine.setHardwareScalingLevel(Math.max(1, bounds.width / (1280 * scale), bounds.height / (720 * scale)));
    engine.resize();
  }
  let pendingResize = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(pendingResize);
    pendingResize = requestAnimationFrame(resize);
  });
  // Observar o contêiner evita realimentar o observer ao alterar o buffer do canvas.
  observer.observe(canvas.parentElement!);
  resize();
  let previousFrame = 0;
  engine.runRenderLoop(() => {
    if (document.hidden) { previousFrame = 0; return; }
    const now = performance.now();
    const frameMs = previousFrame ? now - previousFrame : 0;
    previousFrame = now;
    const renderStart = performance.now();
    const dt = Math.min(engine.getDeltaTime(), 100);
    for (const [id, mesh] of characters) {
      const target = targets.get(id)!;
      const predicted = id === selfId ? prediction.position : null;
      const destination = predicted ? new Vector3(predicted.x, 0.9, predicted.z) : target;
      Vector3.LerpToRef(mesh.position, destination, 1 - Math.exp(-dt / (id === selfId ? 45 : 80)), mesh.position);
      animations.get(id)?.animate(dt);
    }
    adventure?.tick();
    const own = characters.get(selfId);
    if (orbitStart !== undefined) camera.alpha = -Math.PI / 2 + Math.sin((now - orbitStart) / 5000) * 0.5;
    if (own) {
      ring.position.set(own.position.x, 0.05, own.position.z); ring.setEnabled(true);
    }
    if (testTotal > 0) followCharacter(camera, 0, 0);
    else if (own) followCharacter(camera, own.position.x, own.position.z);
    scene.render();
    if (frameMs > 0) for (const callback of telemetry) callback(frameMs, performance.now() - renderStart);
  });

  return {
    sync, clear,
    loadObjects, releaseObjects, removeFirstObject, contentInfo,
    onFrame(callback: (frameMs: number, renderMs: number) => void) { telemetry.add(callback); return () => telemetry.delete(callback); },
    noteInput(input: MoveInput) { lastInput = { ...input, at: performance.now() }; prediction.push(input); },
    resetPrediction() { prediction.reset(); const target = targets.get(selfId); if (target) prediction.reconcile(target, Number.MAX_SAFE_INTEGER); },
    setTestOrbit(enabled: boolean) { orbitStart = enabled ? performance.now() : undefined; },
    info() {
      const own = characters.get(selfId), canonical = targets.get(selfId);
      return { width: engine.getRenderWidth(), height: engine.getRenderHeight(), realVisitors: characters.size, localTestFigures: testFigures.length, drawFigures: characters.size + testFigures.length, quality, scale: adaptive.scale, gl: engine.getGlInfo(), content: contentInfo(), lastInput, position: own ? { x: own.position.x, z: own.position.z } : null, canonical: canonical ? { x: canonical.x, z: canonical.z } : null, camera: { radius: camera.radius, distance: Vector3.Distance(camera.position, camera.target), x: camera.position.x, z: camera.position.z, targetX: camera.target.x, targetZ: camera.target.z } };
    },
    setQuality(value: Quality) { quality = value; adaptive = new ResolutionController(); resize(); },
    adapt(frameMs: number, now: number) { if (quality === 'auto' && adaptive.observe(frameMs, now)) resize(); },
    setTestTotal(value: number) {
      if (value > 0 && testTotal === 0) savedOrbit = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius };
      testTotal = value;
      if (value > 0) { camera.radius = 24; camera.beta = 0.8; camera.alpha = -Math.PI / 2; }
      else if (savedOrbit) { Object.assign(camera, savedOrbit); savedOrbit = undefined; }
      rebuildFigures();
    },
    forward() {
      const direction = camera.target.subtract(camera.position);
      const length = Math.hypot(direction.x, direction.z) || 1;
      return { x: direction.x / length, z: direction.z / length };
    },
    dispose() { contentDisposed = true; for (const lease of assetLeases.values()) lease.dispose(); assetLeases.clear(); assetPool.dispose(); observer.disconnect(); cancelAnimationFrame(pendingResize); telemetry.clear(); scene.dispose(); engine.dispose(); },
  };
}
