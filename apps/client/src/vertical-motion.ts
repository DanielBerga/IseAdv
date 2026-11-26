export const GRAVITY = -26;
export const JUMP_VELOCITY = 9.2;
export const MAX_FALL_SPEED = -58;

export interface VerticalMotionState {
  y: number;
  vy: number;
  grounded: boolean;
  flying: boolean;
}

export interface VerticalStepInput {
  dtSec: number;
  groundY: number;
  jumpPressed: boolean;
  ascendHeld: boolean;
  descendHeld: boolean;
  speedTier: number;
  allowFlight: boolean;
}

export function flightVerticalSpeed(speedTier: number): number {
  if (speedTier >= 80) return 185;
  if (speedTier >= 25) return 88;
  if (speedTier >= 6) return 36;
  return 14;
}

export function createVerticalState(groundY = 0, flying = false): VerticalMotionState {
  return { y: groundY, vy: 0, grounded: !flying, flying };
}

export function stepVerticalMotion(
  state: VerticalMotionState,
  input: VerticalStepInput,
): VerticalMotionState {
  const dt = Math.max(0, Math.min(input.dtSec, 0.1));
  const flying = input.allowFlight;

  if (flying) {
    const dir = Number(input.ascendHeld) - Number(input.descendHeld);
    const vy = dir * flightVerticalSpeed(input.speedTier);
    const nextY = state.y + vy * dt;
    if (nextY <= input.groundY) {
      return { y: input.groundY, vy: 0, grounded: dir <= 0, flying: true };
    }
    return { y: nextY, vy, grounded: false, flying: true };
  }

  let { y, vy, grounded } = state;

  if (input.jumpPressed && grounded) {
    vy = JUMP_VELOCITY;
    grounded = false;
  } else if (grounded) {
    if (input.groundY >= y - 1.2) {
      return { y: input.groundY, vy: 0, grounded: true, flying: false };
    }
    grounded = false;
  }

  if (!grounded) {
    vy = Math.max(MAX_FALL_SPEED, vy + GRAVITY * dt);
    y += vy * dt;
    if (y <= input.groundY) {
      return { y: input.groundY, vy: 0, grounded: true, flying: false };
    }
  }

  return { y, vy, grounded, flying: false };
}
