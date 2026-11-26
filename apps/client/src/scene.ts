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
import { Ray } from '@babylonjs/core/Culling/ray';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CONTINENT_WAYPOINTS, colliderVisual, type PlayableRaceId, type RegionState, type MoveInput } from '@isekai/shared';
import { heroFactory } from './hero';
import { adventureView } from './adventure-view';
import { content, region, regionRevision } from './content';
import { RegionAssets, type AssetLease } from './assets';
import { ResolutionController, type Quality } from './metrics';
import { followCharacter } from './camera';
import { LocalPrediction } from './prediction';
import { ContinentTerrainStreamer } from './terrain-chunks';
import { createContinentAtmosphere } from './atmosphere';
import { createContinentWater } from './water';
import { createContinentBorderProps } from './border-props';
import { createBastilhaViaducts, viaductDeckY } from './bastilha-viaducts';
import { createVerticalState, stepVerticalMotion } from './vertical-motion';

export function createRegionScene(canvas: HTMLCanvasElement, onCount: (count: number) => void, onContent: (message: string, failed: boolean) => void = () => {}) {
  const context = canvas.getContext('webgl2', { antialias: false, alpha: false, stencil: true });
  if (!context) throw new Error('WebGL 2 indisponível. Use Edge/Chrome com aceleração gráfica habilitada.');
  const engine = new Engine(context, false, { preserveDrawingBuffer: false }, false);
  const scene = new Scene(engine);
  const background = Color3.FromHexString(content.presentation.background);
  scene.clearColor = new Color4(background.r, background.g, background.b, 1);
  if (region.adventure) { scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=Math.max(60,region.width*0.55);scene.fogEnd=Math.max(150,region.width*1.25);scene.fogColor=background; }
  const camera = new ArcRotateCamera('camera', -Math.PI / 2, 1.05, 18, new Vector3(region.adventure?.hub.x??0, 0.8, region.adventure?.hub.z??0), scene);
  camera.lowerRadiusLimit = 6;
  camera.upperRadiusLimit = region.id === 'echoes-continent' ? 1200 : 24;
  if (region.id === 'echoes-continent') {
    camera.minZ = 0.5;
    camera.maxZ = Math.max(45000, region.width * 1.6);
  }
  camera.lowerBetaLimit = 0.3;
  camera.upperBetaLimit = region.id === 'echoes-continent' ? 2.25 : 1.4;
  camera.panningSensibility = 0;
  camera.wheelPrecision = region.id === 'echoes-continent' ? 2.5 : 30;
  camera.keysUp = []; camera.keysDown = []; camera.keysLeft = []; camera.keysRight = [];
  camera.attachControl(canvas, true);
  const light = content.presentation.light;
  const hemiLight = new HemisphericLight('light', new Vector3(light.direction.x, light.direction.y, light.direction.z), scene);
  hemiLight.intensity = light.intensity;
  const atmosphere = region.id === 'echoes-continent' ? createContinentAtmosphere(scene, hemiLight) : undefined;

  function material(name: string, hex: string) {
    const value = new StandardMaterial(name, scene);
    value.diffuseColor = Color3.FromHexString(hex);
    value.specularColor = Color3.Black();
    value.freeze();
    return value;
  }
  const continentAsset = content.presentation.objects.find(o => o.id === 'continent-base' && o.kind === 'asset');
  const continentScaleY = continentAsset && continentAsset.kind === 'asset' ? continentAsset.transform.scale.y : 1;
  const ground = CreateGround('ground', { width: region.width, height: region.depth, subdivisions: 1 }, scene);
  ground.position.y = region.id === 'echoes-continent' ? -1.8 * continentScaleY : 0;
  ground.material = material('ground-color', content.presentation.ground);
  ground.freezeWorldMatrix();
  const continentWater = region.id === 'echoes-continent' ? createContinentWater(scene, ground) : undefined;
  const borderProps = region.id === 'echoes-continent' ? createContinentBorderProps(scene) : undefined;
  const bastilhaViaducts = region.id === 'echoes-continent' ? createBastilhaViaducts(scene) : undefined;
  if (atmosphere) {
    if (bastilhaViaducts) for (const m of bastilhaViaducts.shadowMeshes) atmosphere.addShadowCaster(m);
    if (borderProps) for (const m of borderProps.shadowMeshes) atmosphere.addShadowCaster(m);
  }
  ground.receiveShadows = true;
  const obstacleMaterial = material('obstacles', content.presentation.colliderColor);
  for (const object of content.presentation.objects) if (object.kind === 'collider') {
    const visual = colliderVisual(content, object.colliderId);
    const mesh = CreateBox(object.id, visual.size, scene);
    mesh.position.set(visual.position.x, visual.position.y, visual.position.z);
    mesh.material = obstacleMaterial;
    mesh.receiveShadows = true;
    atmosphere?.addShadowCaster(mesh);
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
  const makeHero = region.adventure ? heroFactory(scene, root => atmosphere?.addShadowCaster(root)) : undefined;
  const animations = new Map<string, ReturnType<ReturnType<typeof heroFactory>>>();
  const dashUntil = new Map<string, number>();
  const lastDashReadyAt = new Map<string, number>();
  const pulseUntil = new Map<string, number>();
  const adventure = region.adventure ? adventureView(scene,region) : undefined;
  const prediction = new LocalPrediction(region);
  let selfId = '';
  let quality: Quality = 'auto';
  let adaptive = new ResolutionController();
  let testTotal = 0;
  let savedOrbit: { alpha: number; beta: number; radius: number } | undefined;
  let freeCamera = false;
  let wireframeEnabled = false;
  let fogEnabled = !!region.adventure;
  let flightEnabled = false;
  let shiftLock = false;
  let jumpQueued = false;
  let verticalState = createVerticalState(0);
  let verticalControls: () => { ascend: boolean; descend: boolean; speedTier: number } = () => ({
    ascend: false,
    descend: false,
    speedTier: 1,
  });
  const onPointerLockMove = (event: MouseEvent) => {
    if (!shiftLock || document.pointerLockElement !== canvas) return;
    camera.alpha -= event.movementX * 0.0045;
    const minBeta = camera.lowerBetaLimit ?? 0.2;
    const maxBeta = camera.upperBetaLimit ?? 2.25;
    camera.beta = Math.max(minBeta, Math.min(maxBeta, camera.beta - event.movementY * 0.0045));
  };
  const onCanvasClick = () => {
    if (shiftLock && document.pointerLockElement !== canvas) {
      try { canvas.requestPointerLock?.(); } catch { }
    }
  };
  document.addEventListener('mousemove', onPointerLockMove);
  canvas.addEventListener('click', onCanvasClick);
  const beaconMeshes: Mesh[] = [];
  const testFigures: Mesh[] = [];
  const telemetry = new Set<(frameMs: number, renderMs: number) => void>();
  const assetPool = new RegionAssets(scene);
  const assetLeases = new Map<string, AssetLease>();
  const terrainCache = new Map<string, { x: number; z: number; y: number }>();
  let chunkStreamer: ContinentTerrainStreamer | undefined;
  function syncBaseVisibility() {
    terrainCache.clear();
    const lease = assetLeases.get('continent-base');
    if (!lease) return;
    const hideBase = !!chunkStreamer && chunkStreamer.isEnabled() && chunkStreamer.isReady();
    for (const mesh of lease.root.getChildMeshes()) mesh.isVisible = !hideBase;
  }
  if (region.id === 'echoes-continent') {
    chunkStreamer = new ContinentTerrainStreamer(scene, import.meta.env.BASE_URL, () => syncBaseVisibility());
  }
  function terrainY(id: string, x: number, z: number): number {
    const cached = terrainCache.get(id);
    if (cached && Math.abs(cached.x - x) < 1e-4 && Math.abs(cached.z - z) < 1e-4) return cached.y;

    let groundY: number | undefined;
    if (chunkStreamer?.isEnabled()) {
      const chunkHeight = chunkStreamer.heightAt(x, z);
      if (chunkHeight !== null) groundY = chunkHeight;
    }
    if (groundY === undefined) {
      const lease = assetLeases.get('continent-base');
      if (!lease) groundY = 0;
      else {
        const hits = new Ray(new Vector3(x, 2000, z), new Vector3(0, -1, 0), 2500).intersectsMeshes(lease.root.getChildMeshes());
        groundY = hits[0]?.pickedPoint?.y ?? 0;
      }
    }

    let y = groundY;
    if (region.id === 'echoes-continent') {
      const deckY = viaductDeckY(x, z);
      if (deckY !== null) {
        const mesh = characters.get(id);
        const prevY = cached?.y ?? (mesh ? mesh.position.y - 0.9 * mesh.scaling.y : undefined);
        if (prevY === undefined || Math.abs(prevY - deckY) < 28 || Math.abs(groundY - deckY) < 14) {
          y = Math.max(groundY, deckY);
        }
      }
    }
    terrainCache.set(id, { x, z, y });
    return y;
  }
  function applyWireframe() {
    chunkStreamer?.setWireframe(wireframeEnabled);
    const lease = assetLeases.get('continent-base');
    if (!lease) return;
    for (const mesh of lease.root.getChildMeshes()) {
      const mat = mesh.material;
      if (!mat) continue;
      if (mat.isFrozen) mat.unfreeze();
      mat.wireframe = wireframeEnabled;
    }
  }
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
          if (contentDisposed) lease.dispose();
          else {
            assetLeases.set(object.id, lease);
            for (const child of lease.root.getChildMeshes()) {
              child.receiveShadows = true;
              if (object.id !== 'continent-base') atmosphere?.addShadowCaster(child);
            }
            if (object.id === 'continent-base') { terrainCache.clear(); applyWireframe(); syncBaseVisibility(); }
          }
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
    terrainCache.clear();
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
    animations.clear(); dashUntil.clear(); lastDashReadyAt.clear(); pulseUntil.clear(); terrainCache.clear(); adventure?.clear();
    targets.clear();
    prediction.reset();
    ring.setEnabled(false);
    verticalState = createVerticalState(0, flightEnabled);
    jumpQueued = false;
    followCharacter(camera, region.adventure?.hub.x??0, region.adventure?.hub.z??0);
    onCount(0);
    rebuildFigures();
  }

  function sync(state: RegionState, localId: string) {
    selfId = localId;
    adventure?.sync(state,localId);
    for (const [id, mesh] of characters) {
      if (!state.visitors.has(id)) {
        atmosphere?.removeShadowCaster(mesh);
        mesh.dispose(); characters.delete(id); targets.delete(id); animations.delete(id);
        dashUntil.delete(id); lastDashReadyAt.delete(id); pulseUntil.delete(id); terrainCache.delete(id);
      }
    }
    const syncNow = performance.now();
    state.visitors.forEach((visitor, id) => {
      let mesh = characters.get(id);
      const race = (visitor.race || 'humano') as PlayableRaceId;
      if (!mesh) {
        if (makeHero) { const model=makeHero(`visitor-${id}`,id===selfId, race);mesh=model.root;animations.set(id,model); }
        else { mesh = CreateCapsule(`visitor-${id}`, { height: 1.8, radius: 0.38, tessellation: 12, subdivisions: 1, capSubdivisions: 3 }, scene);mesh.material = id === selfId ? selfMaterial : visitorMaterials[visitor.slot % colors.length]!; }
        characters.set(id, mesh);
        atmosphere?.addShadowCaster(mesh);
        const gy = terrainY(id, visitor.x, visitor.z);
        mesh.position.set(visitor.x, gy + 0.9 * mesh.scaling.y, visitor.z);
        if (id === selfId && region.id === 'echoes-continent') verticalState = createVerticalState(gy, flightEnabled);
      } else {
        animations.get(id)?.setRace(race);
      }
      const prevDash = lastDashReadyAt.get(id) ?? 0;
      if (visitor.dashReadyAt > prevDash && visitor.dashReadyAt > state.serverTime) dashUntil.set(id, syncNow + 340);
      lastDashReadyAt.set(id, visitor.dashReadyAt);
      const pulseAge = state.serverTime - visitor.pulseAt;
      if (visitor.pulseAt > 0 && pulseAge >= 0 && pulseAge < 450) pulseUntil.set(id, syncNow + (450 - pulseAge));
      const gy = terrainY(id, visitor.x, visitor.z);
      targets.set(id, new Vector3(visitor.x, gy + 0.9 * mesh.scaling.y, visitor.z));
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
    const camDir = camera.target.subtract(camera.position);
    const camLen = Math.hypot(camDir.x, camDir.z) || 1;
    const camYaw = Math.atan2(-(camDir.x / camLen), -(camDir.z / camLen));
    const vc = verticalControls();
    const jumpNow = jumpQueued;
    jumpQueued = false;
    for (const [id, mesh] of characters) {
      const target = targets.get(id)!;
      const predicted = id === selfId ? prediction.position : null;
      const destX = predicted ? predicted.x : target.x;
      const destZ = predicted ? predicted.z : target.z;
      const gy = terrainY(id, destX, destZ);
      let airborne = false;
      let isFlying = false;
      if (id === selfId && region.id === 'echoes-continent') {
        verticalState = stepVerticalMotion(verticalState, {
          dtSec: dt / 1000,
          groundY: gy,
          jumpPressed: jumpNow,
          ascendHeld: vc.ascend,
          descendHeld: vc.descend,
          speedTier: vc.speedTier,
          allowFlight: flightEnabled,
        });
        const k = 1 - Math.exp(-dt / 45);
        mesh.position.x += (destX - mesh.position.x) * k;
        mesh.position.z += (destZ - mesh.position.z) * k;
        mesh.position.y = verticalState.y + 0.9 * mesh.scaling.y;
        airborne = !verticalState.grounded;
        isFlying = verticalState.flying && airborne;
      } else {
        const destination = new Vector3(destX, gy + 0.9 * mesh.scaling.y, destZ);
        Vector3.LerpToRef(mesh.position, destination, 1 - Math.exp(-dt / (id === selfId ? 45 : 80)), mesh.position);
      }
      animations.get(id)?.animate(dt, {
        dash: (dashUntil.get(id) ?? 0) > now,
        pulse: (pulseUntil.get(id) ?? 0) > now,
        airborne,
        flying: isFlying,
        ...(id === selfId && shiftLock ? { facingYaw: camYaw } : {}),
      });
    }
    adventure?.tick();
    const own = characters.get(selfId);
    if (orbitStart !== undefined) camera.alpha = -Math.PI / 2 + Math.sin((now - orbitStart) / 5000) * 0.5;
    const ownFootY = own ? (region.id === 'echoes-continent' ? verticalState.y : own.position.y - 0.9 * own.scaling.y) : 0;
    const ownGroundY = own ? terrainY(selfId, own.position.x, own.position.z) : 0;
    if (own) {
      ring.position.set(own.position.x, ownGroundY + 0.05, own.position.z); ring.setEnabled(true);
    }
    if (testTotal > 0) followCharacter(camera, 0, 0);
    else if (!freeCamera && own) followCharacter(camera, own.position.x, own.position.z, ownFootY);
    const desiredOffsetX = shiftLock && !freeCamera ? -Math.min(4.2, Math.max(1.5, camera.radius * 0.16)) : 0;
    const desiredOffsetY = shiftLock && !freeCamera ? -Math.min(3.0, Math.max(1.15, camera.radius * 0.12)) : 0;
    const ok = 1 - Math.exp(-dt / 85);
    camera.targetScreenOffset.x += (desiredOffsetX - camera.targetScreenOffset.x) * ok;
    camera.targetScreenOffset.y += (desiredOffsetY - camera.targetScreenOffset.y) * ok;
    const fx = freeCamera ? camera.target.x : (own?.position.x ?? camera.target.x);
    const fy = freeCamera ? terrainY('cam', camera.target.x, camera.target.z) : ownFootY;
    const fz = freeCamera ? camera.target.z : (own?.position.z ?? camera.target.z);
    chunkStreamer?.update(fx, fz);
    borderProps?.update((x, z) => chunkStreamer?.heightAt(x, z) ?? null);
    atmosphere?.update(fx, fy, fz, dt / 1000, fogEnabled);
    scene.render();
    if (frameMs > 0) for (const callback of telemetry) callback(frameMs, performance.now() - renderStart);
  });

  function setFreeCamera(enabled: boolean) {
    freeCamera = enabled;
    if (enabled) {
      camera.upperRadiusLimit = region.id === 'echoes-continent' ? 18000 : 120;
      camera.upperBetaLimit = region.id === 'echoes-continent' ? 2.35 : 1.53;
      camera.panningSensibility = 4;
      camera.wheelPrecision = region.id === 'echoes-continent' ? 0.5 : 15;
    } else {
      camera.upperRadiusLimit = region.id === 'echoes-continent' ? 1200 : 24;
      camera.upperBetaLimit = region.id === 'echoes-continent' ? 2.25 : 1.4;
      camera.panningSensibility = 0;
      camera.wheelPrecision = region.id === 'echoes-continent' ? 2.5 : 30;
      camera.radius = Math.min(camera.radius, 180);
      const own = characters.get(selfId);
      if (own) followCharacter(camera, own.position.x, own.position.z, terrainY(selfId, own.position.x, own.position.z));
    }
  }
  function focusCameraAt(x: number, z: number) {
    const clampedX = Math.max(-region.width * 0.6, Math.min(region.width * 0.6, x));
    const clampedZ = Math.max(-region.depth * 0.6, Math.min(region.depth * 0.6, z));
    followCharacter(camera, clampedX, clampedZ, terrainY('cam-probe', clampedX, clampedZ) + 1);
  }
  function panFreeCamera(dx: number, dz: number) {
    if (!freeCamera) return;
    focusCameraAt(camera.target.x + dx, camera.target.z + dz);
  }
  function setWireframe(enabled: boolean) { wireframeEnabled = enabled; applyWireframe(); }
  function setFogEnabled(enabled: boolean) {
    fogEnabled = enabled;
    scene.fogMode = enabled && region.adventure ? Scene.FOGMODE_LINEAR : Scene.FOGMODE_NONE;
  }
  function setRegionBeacons(enabled: boolean) {
    if (enabled && !beaconMeshes.length) {
      const beaconMat = new StandardMaterial('beacon-mat', scene);
      beaconMat.diffuseColor = Color3.FromHexString('#f5cf85');
      beaconMat.emissiveColor = Color3.FromHexString('#c99438');
      beaconMat.alpha = 0.72;
      beaconMat.freeze();
      for (const wp of CONTINENT_WAYPOINTS) {
        const gy = terrainY(`beacon-${wp.id}`, wp.x, wp.z);
        const beacon = CreateBox(`beacon-${wp.id}`, { width: 22, depth: 22, height: 680 }, scene);
        beacon.position.set(wp.x, gy + 340, wp.z);
        beacon.material = beaconMat;
        beacon.isPickable = false;
        beacon.freezeWorldMatrix();
        beaconMeshes.push(beacon);
      }
    }
    for (const mesh of beaconMeshes) mesh.setEnabled(enabled);
  }
  function snapTo(x: number, z: number) {
    if (!selfId) return;
    terrainCache.delete(selfId);
    const gy = terrainY(selfId, x, z);
    const mesh = characters.get(selfId);
    if (mesh) {
      const y = gy + 0.9 * mesh.scaling.y;
      mesh.position.set(x, y, z);
      targets.set(selfId, new Vector3(x, y, z));
    }
    verticalState = createVerticalState(gy, flightEnabled);
    jumpQueued = false;
    prediction.reset();
    prediction.reconcile({ x, z }, Number.MAX_SAFE_INTEGER);
    if (!freeCamera) followCharacter(camera, x, z, gy);
  }

  function setFlightEnabled(enabled: boolean) {
    flightEnabled = enabled;
    verticalState = { ...verticalState, flying: enabled, ...(enabled ? { grounded: false, vy: 0 } : {}) };
  }

  function setShiftLock(enabled: boolean) {
    shiftLock = enabled;
    if (enabled) {
      try { canvas.requestPointerLock?.(); } catch { }
    } else if (document.pointerLockElement === canvas) {
      try { document.exitPointerLock?.(); } catch { }
    }
  }

  return {
    sync, clear,
    loadObjects, releaseObjects, removeFirstObject, contentInfo,
    onFrame(callback: (frameMs: number, renderMs: number) => void) { telemetry.add(callback); return () => telemetry.delete(callback); },
    noteInput(input: MoveInput) {
      lastInput = { ...input, at: performance.now() };
      if (input.dash && selfId) dashUntil.set(selfId, lastInput.at + 340);
      prediction.push(input);
    },
    resetPrediction() { prediction.reset(); const target = targets.get(selfId); if (target) prediction.reconcile(target, Number.MAX_SAFE_INTEGER); },
    snapTo,
    triggerJump() { jumpQueued = true; },
    setVerticalControls(provider: () => { ascend: boolean; descend: boolean; speedTier: number }) { verticalControls = provider; },
    isFlightEnabled: () => flightEnabled,
    setFlightEnabled,
    isShiftLock: () => shiftLock,
    setShiftLock,
    isShadowsEnabled: () => atmosphere?.isShadowsEnabled() ?? false,
    setShadowsEnabled(enabled: boolean) { atmosphere?.setShadowsEnabled(enabled); },
    groundYAt(x: number, z: number) { return terrainY('probe', x, z); },
    isFreeCamera: () => freeCamera,
    setFreeCamera,
    focusCameraAt,
    panFreeCamera,
    isWireframe: () => wireframeEnabled,
    setWireframe,
    isChunksEnabled: () => chunkStreamer?.isEnabled() ?? false,
    setChunksEnabled(enabled: boolean) { chunkStreamer?.setEnabled(enabled); syncBaseVisibility(); },
    chunkStats: () => chunkStreamer?.stats() ?? null,
    isFogEnabled: () => fogEnabled,
    setFogEnabled,
    setRegionBeacons,
    setTestOrbit(enabled: boolean) { orbitStart = enabled ? performance.now() : undefined; },
    info() {
      const own = characters.get(selfId), canonical = targets.get(selfId);
      const ownY = own ? (region.id === 'echoes-continent' ? verticalState.y : terrainY(selfId, own.position.x, own.position.z)) : 0;
      return { width: engine.getRenderWidth(), height: engine.getRenderHeight(), realVisitors: characters.size, localTestFigures: testFigures.length, drawFigures: characters.size + testFigures.length, quality, scale: adaptive.scale, gl: engine.getGlInfo(), content: contentInfo(), lastInput, position: own ? { x: own.position.x, y: ownY, z: own.position.z } : null, canonical: canonical ? { x: canonical.x, z: canonical.z } : null, camera: { radius: camera.radius, distance: Vector3.Distance(camera.position, camera.target), x: camera.position.x, z: camera.position.z, targetX: camera.target.x, targetZ: camera.target.z } };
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
    dispose() {
      contentDisposed = true;
      document.removeEventListener('mousemove', onPointerLockMove);
      canvas.removeEventListener('click', onCanvasClick);
      if (document.pointerLockElement === canvas) { try { document.exitPointerLock?.(); } catch { } }
      bastilhaViaducts?.dispose(); borderProps?.dispose(); continentWater?.dispose(); atmosphere?.dispose(); chunkStreamer?.dispose();
      for (const mesh of beaconMeshes) mesh.dispose(); beaconMeshes.length = 0;
      for (const lease of assetLeases.values()) lease.dispose(); assetLeases.clear();
      assetPool.dispose(); observer.disconnect(); cancelAnimationFrame(pendingResize); telemetry.clear(); scene.dispose(); engine.dispose();
    },
  };
}
