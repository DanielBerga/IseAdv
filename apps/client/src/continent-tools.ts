import {
  CONTINENT_SPEED_TIERS,
  CONTINENT_WAYPOINTS,
  MOVEMENT,
  continentSectorName,
  type ContinentEvalCommand,
  type ContinentSpeedTier,
  type RegionState,
} from '@isekai/shared';
import type { Room } from '@colyseus/sdk';
import type { createRegionScene } from './scene';

const TIER_LABELS: Record<ContinentSpeedTier, string> = {
  1: '1× Pé (5 m/s)',
  6: '6× Montaria (30 m/s)',
  25: '25× Voo (125 m/s)',
  80: '80× Continental (400 m/s)',
};

export function attachContinentTools(
  viewport: HTMLElement,
  canvas: HTMLCanvasElement,
  view: ReturnType<typeof createRegionScene>,
  getRoom: () => { room: Room<RegionState> | undefined; online: boolean },
) {
  let currentTier: ContinentSpeedTier = 25;
  let drawerOpen = false;
  let beaconsOn = false;
  let smoothFps = 0;

  const dock = document.createElement('section');
  dock.className = 'eval-dock';
  dock.setAttribute('aria-label', 'Ferramentas de avaliação do continente');

  const bar = document.createElement('div');
  bar.className = 'eval-bar';

  const readout = document.createElement('span');
  readout.className = 'eval-readout';
  readout.textContent = 'Setor: — · X 0 · Y 0 · Z 0 · 25× Voo';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'eval-toggle';
  toggleBtn.textContent = 'Avaliação (T)';

  bar.append(readout, toggleBtn);

  const drawer = document.createElement('div');
  drawer.className = 'eval-drawer';
  drawer.hidden = true;

  // Velocidade em marchas (1–4 + Shift)
  const speedRow = document.createElement('div');
  speedRow.className = 'eval-row';
  const speedLabel = document.createElement('span');
  speedLabel.className = 'eval-label';
  speedLabel.textContent = 'Locomoção (teclas 1–4 · segure Shift = turbo):';
  const speedGroup = document.createElement('div');
  speedGroup.className = 'eval-btn-group';
  const speedButtons = new Map<ContinentSpeedTier, HTMLButtonElement>();
  for (const tier of CONTINENT_SPEED_TIERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'eval-chip';
    btn.textContent = TIER_LABELS[tier];
    btn.addEventListener('click', () => { setTier(tier); canvas.focus({ preventScroll: true }); });
    speedButtons.set(tier, btn);
    speedGroup.append(btn);
  }
  speedRow.append(speedLabel, speedGroup);

  // Viagem rápida (8 regiões + coordenada manual)
  const travelRow = document.createElement('div');
  travelRow.className = 'eval-row';
  const wpSelect = document.createElement('select');
  wpSelect.setAttribute('aria-label', 'Destino no continente');
  for (const wp of CONTINENT_WAYPOINTS) {
    const opt = document.createElement('option');
    opt.value = wp.id;
    opt.textContent = wp.label;
    wpSelect.append(opt);
  }
  const wpGo = document.createElement('button');
  wpGo.type = 'button';
  wpGo.className = 'eval-chip';
  wpGo.textContent = 'Ir para marco';

  const xInput = document.createElement('input');
  xInput.type = 'number';
  xInput.step = '50';
  xInput.placeholder = 'X (m)';
  xInput.value = '0';
  xInput.className = 'eval-coord';
  xInput.setAttribute('aria-label', 'Coordenada X em metros');

  const zInput = document.createElement('input');
  zInput.type = 'number';
  zInput.step = '50';
  zInput.placeholder = 'Z (m)';
  zInput.value = '0';
  zInput.className = 'eval-coord';
  zInput.setAttribute('aria-label', 'Coordenada Z em metros');

  const tpBtn = document.createElement('button');
  tpBtn.type = 'button';
  tpBtn.className = 'eval-chip';
  tpBtn.textContent = 'Teleportar X/Z';
  travelRow.append(wpSelect, wpGo, xInput, zInput, tpBtn);

  // Ferramentas visuais & combate/teste
  const toolsRow = document.createElement('div');
  toolsRow.className = 'eval-row eval-btn-group';
  const freeCamBtn = document.createElement('button');
  freeCamBtn.type = 'button';
  freeCamBtn.className = 'eval-chip';
  freeCamBtn.textContent = 'Câmera Livre (C)';

  const fogBtn = document.createElement('button');
  fogBtn.type = 'button';
  fogBtn.className = 'eval-chip';
  fogBtn.textContent = 'Sem Névoa (N)';

  const wireBtn = document.createElement('button');
  wireBtn.type = 'button';
  wireBtn.className = 'eval-chip';
  wireBtn.textContent = 'Wireframe (M)';

  const beaconsBtn = document.createElement('button');
  beaconsBtn.type = 'button';
  beaconsBtn.className = 'eval-chip';
  beaconsBtn.textContent = 'Balizas 3D (B)';

  const chunksBtn = document.createElement('button');
  chunksBtn.type = 'button';
  chunksBtn.className = 'eval-chip';
  chunksBtn.textContent = 'Chunks LOD (L)';

  const hudEl = document.getElementById('adventure-hud');
  const hudBtn = document.createElement('button');
  hudBtn.type = 'button';
  hudBtn.className = 'eval-chip';
  hudBtn.textContent = 'Missão (H)';
  hudBtn.hidden = !hudEl;

  const flightBtn = document.createElement('button');
  flightBtn.type = 'button';
  flightBtn.className = 'eval-chip';
  flightBtn.textContent = 'Voo Livre (V)';

  const shiftLockBtn = document.createElement('button');
  shiftLockBtn.type = 'button';
  shiftLockBtn.className = 'eval-chip';
  shiftLockBtn.textContent = 'ShiftLock (K)';

  const shadowsBtn = document.createElement('button');
  shadowsBtn.type = 'button';
  shadowsBtn.className = 'eval-chip';
  shadowsBtn.textContent = 'Sombras';

  const crosshair = document.createElement('div');
  crosshair.className = 'shiftlock-crosshair';
  crosshair.setAttribute('aria-hidden', 'true');
  crosshair.hidden = true;
  viewport.append(crosshair);

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'eval-chip';
  resetBtn.textContent = 'Curar / Resetar Recargas';

  const chunkMeta = document.createElement('span');
  chunkMeta.className = 'eval-label';
  chunkMeta.textContent = 'Chunks: —';

  toolsRow.append(freeCamBtn, flightBtn, shiftLockBtn, shadowsBtn, fogBtn, wireBtn, beaconsBtn, chunksBtn, hudBtn, resetBtn);

  drawer.append(speedRow, travelRow, toolsRow, chunkMeta);
  dock.append(bar, drawer);
  viewport.append(dock);

  function syncButtons() {
    toggleBtn.classList.toggle('is-on', drawerOpen);
    for (const [tier, btn] of speedButtons) btn.classList.toggle('is-on', tier === currentTier);
    freeCamBtn.classList.toggle('is-on', view.isFreeCamera());
    flightBtn.classList.toggle('is-on', view.isFlightEnabled());
    shiftLockBtn.classList.toggle('is-on', view.isShiftLock());
    shadowsBtn.classList.toggle('is-on', view.isShadowsEnabled());
    crosshair.hidden = !view.isShiftLock();
    fogBtn.classList.toggle('is-on', !view.isFogEnabled());
    wireBtn.classList.toggle('is-on', view.isWireframe());
    beaconsBtn.classList.toggle('is-on', beaconsOn);
    chunksBtn.classList.toggle('is-on', view.isChunksEnabled());
    if (hudEl) hudBtn.classList.toggle('is-on', !hudEl.classList.contains('is-collapsed'));
  }

  function setTier(tier: ContinentSpeedTier) {
    currentTier = tier;
    syncButtons();
  }

  function sendEval(cmd: ContinentEvalCommand) {
    const { room, online } = getRoom();
    if (room && online) room.send('eval', cmd);
  }

  function jumpTo(x: number, z: number) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    xInput.value = String(Math.round(x));
    zInput.value = String(Math.round(z));
    const { room, online } = getRoom();
    if (room && online) {
      sendEval({ kind: 'teleport', x, z });
      if (view.isFreeCamera()) view.focusCameraAt(x, z);
    } else {
      view.setFreeCamera(true);
      view.focusCameraAt(x, z);
      syncButtons();
    }
    canvas.focus({ preventScroll: true });
  }

  wpGo.addEventListener('click', () => {
    const wp = CONTINENT_WAYPOINTS.find(item => item.id === wpSelect.value);
    if (wp) jumpTo(wp.x, wp.z);
  });
  tpBtn.addEventListener('click', () => jumpTo(Number(xInput.value), Number(zInput.value)));
  toggleBtn.addEventListener('click', () => { drawerOpen = !drawerOpen; drawer.hidden = !drawerOpen; syncButtons(); });
  freeCamBtn.addEventListener('click', () => { view.setFreeCamera(!view.isFreeCamera()); syncButtons(); canvas.focus({ preventScroll: true }); });
  flightBtn.addEventListener('click', () => { view.setFlightEnabled(!view.isFlightEnabled()); syncButtons(); canvas.focus({ preventScroll: true }); });
  shiftLockBtn.addEventListener('click', () => { view.setShiftLock(!view.isShiftLock()); syncButtons(); canvas.focus({ preventScroll: true }); });
  shadowsBtn.addEventListener('click', () => { view.setShadowsEnabled(!view.isShadowsEnabled()); syncButtons(); canvas.focus({ preventScroll: true }); });
  fogBtn.addEventListener('click', () => { view.setFogEnabled(!view.isFogEnabled()); syncButtons(); canvas.focus({ preventScroll: true }); });
  wireBtn.addEventListener('click', () => { view.setWireframe(!view.isWireframe()); syncButtons(); canvas.focus({ preventScroll: true }); });
  beaconsBtn.addEventListener('click', () => { beaconsOn = !beaconsOn; view.setRegionBeacons(beaconsOn); syncButtons(); canvas.focus({ preventScroll: true }); });
  chunksBtn.addEventListener('click', () => { view.setChunksEnabled(!view.isChunksEnabled()); syncButtons(); canvas.focus({ preventScroll: true }); });
  hudBtn.addEventListener('click', () => {
    const extToggle = document.getElementById('toggle-mission-hud');
    if (extToggle) extToggle.click();
    else if (hudEl) hudEl.classList.toggle('is-collapsed');
    syncButtons();
    canvas.focus({ preventScroll: true });
  });
  resetBtn.addEventListener('click', () => { sendEval({ kind: 'resetCooldowns' }); canvas.focus({ preventScroll: true }); });

  let lastReadout = 0;
  const offFrame = view.onFrame(frameMs => {
    const fps = frameMs > 0 ? 1000 / frameMs : 0;
    smoothFps = smoothFps ? smoothFps * 0.9 + fps * 0.1 : fps;
    const now = performance.now();
    if (now - lastReadout < 200) return;
    lastReadout = now;
    const cs = view.chunkStats();
    if (cs) {
      chunkMeta.textContent = cs.enabled
        ? `Chunks LOD: ${cs.activeMeshes}/${cs.total} (L0:${cs.byLod[0]} L1:${cs.byLod[1]} L2:${cs.byLod[2]} L3:${cs.byLod[3]}) · ${(cs.triangles / 1000).toFixed(1)}k tris`
        : 'Terreno: GLB único legado (~27,8k tris)';
    }
    const info = view.info();
    const pos = view.isFreeCamera()
      ? { x: info.camera.targetX, z: info.camera.targetZ, y: view.groundYAt(info.camera.targetX, info.camera.targetZ) }
      : info.position;
    if (!pos) {
      readout.textContent = `Câmera (${info.camera.targetX.toFixed(0)}, ${info.camera.targetZ.toFixed(0)}) · ${TIER_LABELS[currentTier]} · ${smoothFps.toFixed(0)} FPS`;
      return;
    }
    const mode = view.isFreeCamera() ? 'Câmera Livre' : view.isFlightEnabled() ? `Voo ${TIER_LABELS[currentTier]}` : TIER_LABELS[currentTier];
    readout.textContent = `${continentSectorName(pos.x, pos.z)} · X ${pos.x.toFixed(0)} · Y ${pos.y.toFixed(1)} m · Z ${pos.z.toFixed(0)} · ${mode} · ${smoothFps.toFixed(0)} FPS`;
  });

  function onKey(event: KeyboardEvent) {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    const active = document.activeElement;
    if (active && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName)) return;
    if (event.code === 'KeyT') { event.preventDefault(); toggleBtn.click(); }
    else if (event.code === 'KeyC') { event.preventDefault(); freeCamBtn.click(); }
    else if (event.code === 'KeyV') { event.preventDefault(); flightBtn.click(); }
    else if (event.code === 'KeyK') { event.preventDefault(); shiftLockBtn.click(); }
    else if (event.code === 'KeyN') { event.preventDefault(); fogBtn.click(); }
    else if (event.code === 'KeyM') { event.preventDefault(); wireBtn.click(); }
    else if (event.code === 'KeyB') { event.preventDefault(); beaconsBtn.click(); }
    else if (event.code === 'KeyL') { event.preventDefault(); chunksBtn.click(); }
    else if (event.code === 'KeyH' && !document.getElementById('toggle-mission-hud') && hudEl) { event.preventDefault(); hudBtn.click(); }
  }
  window.addEventListener('keydown', onKey);
  syncButtons();

  return {
    speedMultiplier: () => currentTier,
    onSpeedShortcut: setTier,
    interceptMove(x: number, z: number, speed: ContinentSpeedTier) {
      if (!view.isFreeCamera()) return false;
      if (x !== 0 || z !== 0) {
        const step = MOVEMENT.speed * (MOVEMENT.stepMs / 1000) * speed;
        view.panFreeCamera(x * step, z * step);
      }
      return true;
    },
    dispose() {
      offFrame();
      window.removeEventListener('keydown', onKey);
      crosshair.remove();
      dock.remove();
    },
  };
}
