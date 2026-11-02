import { summarize, withinSampleWindow, type Quality } from './metrics';
import type { createRegionScene } from './scene';

export function attachDiagnostics(view: ReturnType<typeof createRegionScene>, connection: () => { roomId: string | null; sessionId: string | null; online: boolean; rttMs: number | null }) {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const panel = get('diagnostics');
  const output = get('diagnostic-values');
  const report = get('measurement-report');
  const measure = get<HTMLButtonElement>('measure');
  const download = get<HTMLButtonElement>('download-report');
  const duration = get<HTMLSelectElement>('measure-duration');
  duration.addEventListener('change',()=>{measure.textContent=Number(duration.value)===600?'Medir 10 min':'Medir 30 s';});
  let latestReport: string | undefined;
  const quality = get<HTMLSelectElement>('quality');
  const figures = get<HTMLSelectElement>('test-figures');
  const frames: number[] = [], renders: number[] = [];
  let lastWindow = performance.now();
  let activeBefore = false;
  let recording: { started: number; durationMs: number; frames: number[]; renders: number[]; skipped: number; initial: ReturnType<typeof view.info>; minWidth: number; minHeight: number; maxWidth: number; maxHeight: number; maxVisitors: number; lastSnapshot: number; snapshots: { elapsedMs: number; active: boolean; heapBytes: number | null; resources: ReturnType<typeof view.info>['content']['resources'] }[] } | undefined;
  let finishTimer: number | undefined;
  get('toggle-diagnostics').addEventListener('click', () => { panel.hidden = !panel.hidden; });
  quality.addEventListener('change', () => view.setQuality(quality.value as Quality));
  figures.addEventListener('change', () => view.setTestTotal(Number(figures.value)));

  function finish() {
    if (!recording) return;
    const info = view.info();
    const memory = (performance as Performance & { memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
    const cpu = summarize(recording.renders);
    const result = {
      capturedAt: new Date().toISOString(), build: import.meta.env.PROD ? 'production' : 'development',
      durationWallMs: performance.now() - recording.started,
      activeIntervalMs: recording.frames.reduce((sum, time) => sum + time, 0), excludedFrames: recording.skipped,
      frameIntervals: summarize(recording.frames), cpuRender: { samples: cpu.samples, meanMs: cpu.meanMs, p95Ms: cpu.p95Ms, p99Ms: cpu.p99Ms },
      initial: recording.initial, final: info,
      resolutionRange: { minWidth: recording.minWidth, minHeight: recording.minHeight, maxWidth: recording.maxWidth, maxHeight: recording.maxHeight },
      maxRealVisitors: recording.maxVisitors,
      requestedDurationMs: recording.durationMs, snapshots: recording.snapshots,
      connection: { roomId: connection().roomId, online: connection().online, rttMs: connection().rttMs },
      browser: navigator.userAgent, viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      bundle: document.querySelector<HTMLScriptElement>('script[type="module"]')?.getAttribute('src') ?? null,
      jsHeap: memory ? { ...memory, usedBytes: memory.usedJSHeapSize, totalBytes: memory.totalJSHeapSize, limitBytes: memory.jsHeapSizeLimit, scope: 'Heap JavaScript informado pelo navegador; não mede GPU, processo total ou RAM do sistema.' } : null,
      conditions: 'Somente frames com documento visível e foco são incluídos. Intervalo entre frames é tempo de agendamento, CPU render é medido em torno de scene.render; nenhum mede tempo de GPU diretamente. Figuras locais extras são teste gráfico, sem simular jogadores de rede.',
    };
    latestReport = JSON.stringify(result, null, 2);
    report.textContent = latestReport;
    download.disabled = false;
    recording = undefined; measure.disabled = false; quality.disabled = figures.disabled = false;
    duration.disabled=false; measure.textContent = Number(duration.value)===600?'Medir 10 min':'Medir 30 s';
  }
  measure.addEventListener('click', () => {
    const info = view.info();
    recording = { started: performance.now(), durationMs: Number(duration.value)===600?600000:30000, frames: [], renders: [], skipped: 0, initial: info, minWidth: info.width, minHeight: info.height, maxWidth: info.width, maxHeight: info.height, maxVisitors: info.realVisitors, lastSnapshot:0, snapshots:[] };
    report.textContent = 'Medição em andamento. Mantenha a página visível e com foco durante o intervalo escolhido.';
    measure.disabled = true; quality.disabled = figures.disabled = duration.disabled = true;
    download.disabled = true;
    measure.textContent = 'Medindo…';
    finishTimer = window.setTimeout(finish, Number(duration.value)===600?600000:30000);
    const canvas = get<HTMLCanvasElement>('scene');
    canvas.scrollIntoView({ block: 'center' });
    canvas.focus({ preventScroll: true });
  });
  download.addEventListener('click', () => {
    if (!latestReport) return;
    const url = URL.createObjectURL(new Blob([latestReport + '\n'], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url; link.download = `isekai-metrics-${Date.now()}.json`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  view.onFrame((frameMs, renderMs) => {
    const now = performance.now();
    const active = !document.hidden && document.hasFocus();
    if (active && activeBefore) {
      frames.push(frameMs); renders.push(renderMs);
      if (frames.length > 600) { frames.shift(); renders.shift(); }
      if (recording && withinSampleWindow(now, frameMs, recording.started, recording.durationMs)) {
        recording.frames.push(frameMs); recording.renders.push(renderMs);
        const info = view.info();
        recording.minWidth = Math.min(recording.minWidth, info.width); recording.maxWidth = Math.max(recording.maxWidth, info.width);
        recording.minHeight = Math.min(recording.minHeight, info.height); recording.maxHeight = Math.max(recording.maxHeight, info.height);
        recording.maxVisitors = Math.max(recording.maxVisitors, info.realVisitors);
      } else if (recording) recording.skipped++;
    } else if (recording) recording.skipped++;
    activeBefore = active;
    if(recording && now-recording.lastSnapshot>=10000){
      const memory=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory;
      recording.snapshots.push({elapsedMs:now-recording.started,active,heapBytes:memory?.usedJSHeapSize??null,resources:view.info().content.resources});recording.lastSnapshot=now;
    }
    if (now - lastWindow >= 1000) {
      const stats = summarize(frames), info = view.info(), network = connection();
      output.textContent = active && frames.length ? `${stats.fps.toFixed(1)} FPS · frame médio ${stats.meanMs.toFixed(2)} ms · p95 ${stats.p95Ms.toFixed(2)} ms\nCPU render médio ${summarize(renders).meanMs.toFixed(2)} ms · ${info.width}×${info.height}\n${info.realVisitors} visitantes reais + ${info.localTestFigures} figuras de teste\nRTT da sala ${network.rttMs === null ? '—' : `${network.rttMs.toFixed(1)} ms`} · qualidade ${info.quality}\nCâmera: raio ${info.camera.radius.toFixed(2)} · distância ${info.camera.distance.toFixed(2)} · posição x ${info.camera.x.toFixed(2)} z ${info.camera.z.toFixed(2)}` : 'Medição pausada: a página precisa estar visível e com foco.';
      if (active && frames.length) view.adapt(stats.meanMs, now);
      frames.length = renders.length = 0; lastWindow = now;
    }
  });
  return { dispose() { if (finishTimer) clearTimeout(finishTimer); } };
}
