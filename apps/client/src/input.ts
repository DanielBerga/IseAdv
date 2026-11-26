import { CONTINENT_SPEED_TIERS, MOVEMENT, type ContinentSpeedTier, type MoveInput } from '@isekai/shared';

export function createMovementInput(
  canvas: HTMLCanvasElement,
  basis: () => { x: number; z: number },
  send: (input: MoveInput) => void,
  actions?: {
    dashAllowed(): boolean;
    action(kind: 'interact' | 'power'): void;
    onJump?(): void;
    isFlightActive?(): boolean;
    speedMultiplier?(): ContinentSpeedTier;
    onSpeedShortcut?(tier: ContinentSpeedTier): void;
    interceptMove?(x: number, z: number, speed: ContinentSpeedTier): boolean;
  },
) {
  const keys = new Set<string>();
  let shiftHeld = false;
  let ctrlHeld = false;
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
  function activeSpeed(): ContinentSpeedTier {
    const base = actions?.speedMultiplier?.() ?? 1;
    if (!shiftHeld) return base;
    return base < 25 ? 25 : 80;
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
    const speed = activeSpeed();
    if (!dash && actions?.interceptMove?.(x, z, speed)) {
      if (!sentZero) {
        sentZero = true;
        send({ seq: sequence++, x: 0, z: 0 });
      }
      return;
    }
    if (dash && x === 0 && z === 0) { const forward = basis(); x = forward.x; z = forward.z; }
    if (x === 0 && z === 0 && sentZero && !dash) return;
    sentZero = x === 0 && z === 0;
    record('intent', { x, z });
    send({ seq: sequence++, x, z, ...(dash ? { dash: true } : {}), ...(speed > 1 ? { speed } : {}) });
  }
  function clear() { keys.clear(); shiftHeld = false; ctrlHeld = false; record('clear'); publish(); }
  function down(event: KeyboardEvent) {
    if (permitted() && (event.code === 'ShiftLeft' || event.code === 'ShiftRight')) {
      shiftHeld = true;
      return;
    }
    if (permitted() && (event.code === 'ControlLeft' || event.code === 'ControlRight')) {
      ctrlHeld = true;
      return;
    }
    if (permitted() && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && actions?.onSpeedShortcut) {
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(event.code);
      if (idx >= 0) {
        event.preventDefault();
        actions.onSpeedShortcut(CONTINENT_SPEED_TIERS[idx]!);
        return;
      }
    }
    if (permitted() && actions?.onJump && event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) actions.onJump();
      keys.add('Space');
      return;
    }
    if (permitted() && actions?.onJump && event.code === 'KeyQ') {
      if (actions.isFlightActive?.()) event.preventDefault();
      keys.add('KeyQ');
      return;
    }
    if (permitted() && !event.repeat && actions && ['Space', 'KeyX', 'KeyE', 'KeyF'].includes(event.code)) {
      if (event.code === 'KeyX' && !actions.onJump) return;
      event.preventDefault();
      if (event.code === 'Space' || event.code === 'KeyX') { if (actions.dashAllowed()) publish(true); }
      else actions.action(event.code === 'KeyE' ? 'interact' : 'power');
      return;
    }
    if (!['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code) || !permitted()) return;
    event.preventDefault();
    keys.add(event.code);
    record('keydown');
  }
  function up(event: KeyboardEvent) {
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') { shiftHeld = false; return; }
    if (event.code === 'ControlLeft' || event.code === 'ControlRight') { ctrlHeld = false; return; }
    if (keys.delete(event.code)) { event.preventDefault(); record('keyup'); }
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  document.addEventListener('focusin', clear);
  const interval = window.setInterval(() => publish(), MOVEMENT.stepMs);
  return {
    clear,
    isShiftHeld: () => shiftHeld,
    verticalInput: () => ({
      ascend: permitted() && keys.has('Space'),
      descend: permitted() && (keys.has('KeyQ') || ctrlHeld),
    }),
    setAutomation(provider?: () => { x: number; z: number }) { automation = provider; keys.clear(); if (!provider) publish(); },
    trace: () => [...trace],
    dispose() {
      clearInterval(interval); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear); document.removeEventListener('visibilitychange', clear); document.removeEventListener('focusin', clear);
    },
  };
}
