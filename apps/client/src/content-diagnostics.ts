import type { createRegionScene } from './scene';

const frames = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
function heap() {
  return (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null;
}
export function attachContentDiagnostics(view: ReturnType<typeof createRegionScene>) {
  const output = document.getElementById('content-report')!;
  const buttons = ['content-load', 'content-release', 'content-remove', 'content-cycles'].map(id => document.getElementById(id) as HTMLButtonElement);
  const show = () => { output.textContent = JSON.stringify(view.contentInfo(), null, 2); };
  const actions = [
    async () => { await view.loadObjects(); show(); },
    async () => { await view.releaseObjects(); show(); },
    async () => { view.removeFirstObject(); show(); },
    async () => {
      await view.releaseObjects(); await frames();
      const baseline = view.contentInfo(), samples = [];
      for (let cycle = 1; cycle <= 10; cycle++) {
        await view.loadObjects(); await frames(); const loaded = view.contentInfo();
        view.removeFirstObject(); await frames(); const oneRemaining = view.contentInfo();
        await view.releaseObjects(); await frames();
        samples.push({ cycle, loaded, oneRemaining, released: view.contentInfo(), jsHeapUsedBytes: heap() });
      }
      const report = { at: new Date().toISOString(), baseline, samples, allReleasedCountsMatch: samples.every(sample => JSON.stringify(sample.released.resources) === JSON.stringify(baseline.resources)), scope: 'Cena Babylon e observables explícitos, não todos os listeners DOM. Heap JS aproximado, não RSS/GPU/RAM total. Último uso descarta container; cache HTTP do navegador pode manter bytes.' };
      output.textContent = JSON.stringify(report, null, 2);
      await view.loadObjects();
    },
  ];
  buttons.forEach((button, index) => button.addEventListener('click', async () => {
    buttons.forEach(value => { value.disabled = true; });
    try { await actions[index]!(); } catch (error) { output.textContent = String(error); }
    finally { buttons.forEach(value => { value.disabled = false; }); }
  }));
}
