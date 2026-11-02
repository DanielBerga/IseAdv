import { MOVEMENT, type MoveInput } from '@isekai/shared';

export function createMovementInput(
  canvas: HTMLCanvasElement,
  basis: () => { x: number; z: number },
  send: (input: MoveInput) => void,
  actions?: { dashAllowed(): boolean; action(kind: 'interact' | 'power'): void },
) {
  const keys = new Set<string>();
  let sequence = 0;
  let sentZero = false;
  let automation: (() => { x: number; z: number }) | undefined;
  const trace: { time: number; type: string; held: string[]; focused: boolean; hidden: boolean; x?: number; z?: number }[] = [];
  function record(type: string, vector?: { x: number; z: number }) {
    if (import.meta.env.VITE_NETWORK_TESTS !== 'true') return;
    trace.push({ time: performance.now(), type, held: [...keys], focused: document.hasFocus(), hidden: document.hidden, ...vector });
    if (trace.length > 400) trace.shift();
    const label = document.getElementById('input-held');
    if (label) label.textContent = `Teclas: ${[...keys].join(', ') || 'nenhuma'} · ${type}`;
  }
  function permitted() {
    const active = document.activeElement;
    return document.hasFocus() && !document.hidden && (active === canvas || active === document.body);
  }
  function publish(dash = false) {
    let x = 0, z = 0;
    if (permitted()) {
      const forward = basis();
      const vertical = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
      const horizontal = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
      x = forward.x * vertical + forward.z * horizontal;
      z = forward.z * vertical - forward.x * horizontal;
      const length = Math.max(1, Math.hypot(x, z));
      x /= length; z /= length;
      if (automation) { const value = automation(); x = value.x; z = value.z; }
    }
    if (dash && x === 0 && z === 0) { const forward = basis(); x = forward.x; z = forward.z; }
    if (x === 0 && z === 0 && sentZero && !dash) return;
    sentZero = x === 0 && z === 0;
    record('intent', { x, z });
    send({ seq: sequence++, x, z, ...(dash ? { dash: true } : {}) });
  }
  function clear() { keys.clear(); record('clear'); publish(); }
  function down(event: KeyboardEvent) {
    if (permitted() && !event.repeat && actions && ['Space', 'KeyE', 'KeyF'].includes(event.code)) {
      event.preventDefault();
      if (event.code === 'Space') { if (actions.dashAllowed()) publish(true); }
      else actions.action(event.code === 'KeyE' ? 'interact' : 'power');
      return;
    }
    if (!['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code) || !permitted()) return;
    event.preventDefault();
    keys.add(event.code);
    record('keydown');
  }
  function up(event: KeyboardEvent) { if (keys.delete(event.code)) { event.preventDefault(); record('keyup'); } }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  document.addEventListener('focusin', clear);
  const interval = window.setInterval(() => publish(), MOVEMENT.stepMs);
  return {
    clear,
    setAutomation(provider?: () => { x: number; z: number }) { automation = provider; keys.clear(); if (!provider) publish(); },
    trace: () => [...trace],
    dispose() {
      clearInterval(interval); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear); document.removeEventListener('visibilitychange', clear); document.removeEventListener('focusin', clear);
    },
  };
}
