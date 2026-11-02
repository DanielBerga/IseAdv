import type { createRegionScene } from './scene';
import type { createMovementInput } from './input';
import { summarize } from './metrics';

type View = ReturnType<typeof createRegionScene>;
type Movement = ReturnType<typeof createMovementInput>;
type Connection = { online: boolean; roomId: string | null; sessionId: string | null; rttMs: number | null; rttSampleId: number };
const profiles = [0, 50, 100, 150, 250, 150];
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
function distribution(samples: number[]) { const { fps: _reciprocal, ...stats } = summarize(samples); return stats; }
function heap() {
  const memory = (performance as Performance & { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }).memory;
  return memory ? { usedBytes: memory.usedJSHeapSize, totalBytes: memory.totalJSHeapSize, scope: 'JS heap aproximado do navegador; não é RSS/RAM total/GPU' } : null;
}
async function save(name: string, value: unknown) {
  const response = await fetch(`http://127.0.0.1:3589/recordings/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
  if (!response.ok) throw new Error(`Coletor local: ${response.status}`);
}
export function attachNetworkLab(view: View, movement: Movement, controls: { connection(): Connection; changeProfile(index: number): Promise<void> }) {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  get('network-lab').hidden = false;
  const status = get('lab-status'), report = get('lab-report');
  const batch = get<HTMLButtonElement>('response-batch'), soakButton = get<HTMLButtonElement>('soak-start');
  let running = false, stopped = false;
  let controlCapture = 0;
  get('capture-controls').addEventListener('click', () => {
    void save(`controls-${Date.now()}-${++controlCapture}`, { ...metadata(), connection: controls.connection(), info: view.info(), inputTrace: movement.trace() })
      .then(() => { status.textContent = `Controles capturados: ${controlCapture}.`; }).catch(error => { status.textContent = String(error); });
  });
  type Frame = { ms: number; x: number; z: number; canonicalX: number; canonicalZ: number; error: number; seq: number };
  let probe: { started: number; initial: { x: number; z: number }; frames: Frame[]; rtt: number[]; lastRtt: number; excluded: number } | undefined;
  const durationMs = 15 * 60 * 1000;
  const windows = [
    { name: 'inicio', start: 0, end: 30000 }, { name: 'meio', start: 435000, end: 465000 }, { name: 'fim', start: 870000, end: 900000 },
  ].map(window => ({ ...window, frames: [] as number[], cpu: [] as number[], excluded: 0, initialHeap: null as ReturnType<typeof heap>, finalHeap: null as ReturnType<typeof heap> }));
  let soak: { started: number; startedAt: string; initial: ReturnType<View['info']>; snapshots: unknown[]; distance: number; lastPosition: { x: number; z: number } | null; lastSnapshot: number; offlineFrames: number } | undefined;
  function metadata() {
    return { at: new Date().toISOString(), build: import.meta.env.PROD ? 'production' : 'development', bundle: document.querySelector<HTMLScriptElement>('script[type="module"]')?.getAttribute('src'), browser: navigator.userAgent, viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio }, simulation: 'Relay TCP local bidirecional; RTT adicional dividido por dois por sentido; sem perda TCP simulada; seed 6006' };
  }
  function responseSummary(value: NonNullable<typeof probe>) {
    const moved = value.frames.find(frame => Math.hypot(frame.x - value.initial.x, frame.z - value.initial.z) >= 0.02);
    const canonicalMoved = value.frames.find(frame => Math.hypot(frame.canonicalX - value.initial.x, frame.canonicalZ - value.initial.z) >= 0.02);
    const errors = summarize(value.frames.map(frame => frame.error));
    const settled = value.frames.filter(frame => frame.ms >= 7500);
    const zero = value.frames.find(frame => frame.ms >= 6000), final = value.frames.at(-1);
    return { inputToVisualMs: moved?.ms ?? null, firstReceivedCanonicalMoveMs: canonicalMoved?.ms ?? null, observedRtt: distribution(value.rtt),
      deviationFromReceivedCanonical: { meanUnits: errors.meanMs, p95Units: errors.p95Ms, maxUnits: Math.max(0, ...value.frames.map(frame => frame.error)) },
      finalErrorUnits: final?.error ?? null, maxErrorLast500Ms: Math.max(0, ...settled.map(frame => frame.error)),
      visualTravelAfterFinalStopUnits: zero && final ? Math.hypot(final.x - zero.x, final.z - zero.z) : null,
      method: 'Onset detectado a 0,02 unidade do início; frame de render no cliente. Canônica é a última posição de servidor recebida, portanto atrasada. Sequência: 1 s leste, 1 s parado, 1 s oeste, 1 s parado, 1 s diagonal, 1 s inversão diagonal, 2 s parado. Nenhuma meta subjetiva de jogabilidade imposta.' };
  }
  const unsubscribe = view.onFrame((frameMs, renderMs) => {
    const now = performance.now(), active = !document.hidden && document.hasFocus();
    if (probe) {
      const info = view.info(), connection = controls.connection();
      if (active && info.position && info.canonical) probe.frames.push({ ms: now - probe.started, x: info.position.x, z: info.position.z, canonicalX: info.canonical.x, canonicalZ: info.canonical.z, error: Math.hypot(info.position.x - info.canonical.x, info.position.z - info.canonical.z), seq: info.lastInput.seq });
      else probe.excluded++;
      if (connection.rttMs !== null && connection.rttSampleId !== probe.lastRtt) { probe.lastRtt = connection.rttSampleId; probe.rtt.push(connection.rttMs); }
    }
    if (soak) {
      const elapsed = now - soak.started;
      for (const window of windows) if (elapsed >= window.start && elapsed <= window.end && elapsed - frameMs >= window.start) {
        if (active) { window.frames.push(frameMs); window.cpu.push(renderMs); window.initialHeap ??= heap(); window.finalHeap = heap(); }
        else window.excluded++;
      }
      if (!controls.connection().online) soak.offlineFrames++;
      if (now - soak.lastSnapshot >= 1000) {
        const info = view.info();
        if (soak.lastPosition && info.canonical) soak.distance += Math.hypot(info.canonical.x - soak.lastPosition.x, info.canonical.z - soak.lastPosition.z);
        soak.lastPosition = info.canonical;
        soak.snapshots.push({ elapsedMs: elapsed, active, online: controls.connection().online, width: info.width, height: info.height, canonical: info.canonical, visual: info.position, heap: heap(), rttMs: controls.connection().rttMs });
        soak.lastSnapshot = now;
      }
    }
  });
  get('soak-stop').addEventListener('click', () => { stopped = true; movement.setAutomation(); view.setTestOrbit(false); });
  batch.addEventListener('click', async () => {
    if (running) return; running = true; stopped = false; batch.disabled = soakButton.disabled = true;
    const results: unknown[] = [];
    try {
      for (let index = 0; index < profiles.length && !stopped; index++) {
        status.textContent = `Perfil ${index + 1}/6: RTT adicional ${profiles[index]} ms${index === 5 ? ' + jitter' : ''}. Mantenha foco na cena.`;
        await controls.changeProfile(index); await wait(500);
        const initial = view.info().position; if (!initial) throw new Error('Sem posição inicial');
        const started = performance.now();
        probe = { started, initial, frames: [], rtt: [], lastRtt: -1, excluded: 0 };
        movement.setAutomation(() => {
          const phase = Math.floor((performance.now() - started) / 1000);
          return phase === 0 ? { x: 1, z: 0 } : phase === 2 ? { x: -1, z: 0 } : phase === 4 ? { x: Math.SQRT1_2, z: Math.SQRT1_2 } : phase === 5 ? { x: -Math.SQRT1_2, z: -Math.SQRT1_2 } : { x: 0, z: 0 };
        });
        await wait(8050); movement.setAutomation();
        const value = probe; probe = undefined;
        results.push({ profile: { addedRttMs: profiles[index], perDirectionMs: profiles[index]! / 2, jitterPerDirectionMs: index === 5 ? 15 : 0, seed: 6006 }, summary: responseSummary(value), frames: value.frames, rttSamples: value.rtt, excludedFrames: value.excluded, inputTrace: movement.trace(), info: view.info(), connection: controls.connection() });
        const payload = { ...metadata(), implementation: 'fixed-command-prediction-m06', results };
        report.textContent = JSON.stringify({ ...payload, results: results.map(value => { const item = value as { profile: unknown; summary: unknown }; return { profile: item.profile, summary: item.summary }; }) }, null, 2);
        await save('response-after', payload);
      }
      status.textContent = stopped ? 'Comparação interrompida pelo usuário.' : 'Comparação concluída; resultados gravados no coletor local.';
    } catch (error) { status.textContent = `Falha no ensaio: ${String(error)}`; }
    finally { probe = undefined; movement.setAutomation(); running = false; batch.disabled = soakButton.disabled = false; }
  });
  function soakReport() {
    if (!soak) return null;
    return { ...metadata(), durationWallMs: performance.now() - soak.started, requestedDurationMs: durationMs, startedAt: soak.startedAt, initial: soak.initial, final: view.info(), canonicalDistanceSampledUnits: soak.distance, offlineFrames: soak.offlineFrames,
      windows: windows.map(window => ({ name: window.name, startMs: window.start, endMs: window.end, frames: summarize(window.frames), cpuRender: distribution(window.cpu), activeMs: window.frames.reduce((sum, value) => sum + value, 0), excludedFrames: window.excluded, initialHeap: window.initialHeap, finalHeap: window.finalHeap })), snapshots: soak.snapshots,
      conditions: 'Movimento automatizado envia intenções reais à sala; câmera orbita e segue. Somente frames com foco/visibilidade nas janelas. Alimentação e processos são registrados separadamente no host. Não mede temperatura nem memória de GPU.' };
  }
  function showSoak(value: ReturnType<typeof soakReport>) {
    if (!value) return;
    const { snapshots, ...summary } = value;
    report.textContent = JSON.stringify({ ...summary, snapshotCount: snapshots.length }, null, 2);
  }
  soakButton.addEventListener('click', async () => {
    if (running || !controls.connection().online) return;
    running = true; stopped = false; batch.disabled = soakButton.disabled = true;
    for (const window of windows) { window.frames.length = window.cpu.length = 0; window.excluded = 0; window.initialHeap = window.finalHeap = null; }
    const started = performance.now();
    soak = { started, startedAt: new Date().toISOString(), initial: view.info(), snapshots: [], distance: 0, lastPosition: null, lastSnapshot: 0, offlineFrames: 0 };
    movement.setAutomation(() => ({ x: 0.7 * Math.cos((performance.now() - started) / 1000), z: 0.7 * Math.sin((performance.now() - started) / 1000) }));
    view.setTestOrbit(true); const canvas = get<HTMLCanvasElement>('scene'); canvas.scrollIntoView({ block: 'center' }); canvas.focus();
    try {
      for (let second = 0; second < 900 && !stopped; second++) {
        status.textContent = `Ensaio gráfico: ${second}/900 s. ${document.hasFocus() && !document.hidden ? 'Página ativa.' : 'SEM FOCO — amostra será marcada.'}`;
        await wait(1000);
        if (second % 30 === 29) { const value = soakReport(); showSoak(value); await save('graphics-soak', value); }
      }
      movement.setAutomation(); view.setTestOrbit(false);
      const result = { ...soakReport()!, interrupted: stopped }; showSoak(result); await save('graphics-soak', result);
      status.textContent = stopped ? 'Ensaio interrompido; duração real registrada.' : 'Ensaio gráfico de 15 min concluído.';
    } catch (error) { status.textContent = `Erro na coleta: ${String(error)}`; }
    finally { movement.setAutomation(); view.setTestOrbit(false); soak = undefined; running = false; batch.disabled = soakButton.disabled = false; }
  });
  return { dispose() { stopped = true; unsubscribe(); movement.setAutomation(); } };
}
