/**
 * Spherical navigation math and standard-gamepad mapping (pure, Three.js-free).
 *
 * The player lives on a mini planet: "up" is always the radial direction, and
 * movement happens in the tangent plane. Positions are kept on the sphere by
 * re-normalizing after every step.
 */
import type { Vec3 } from './orbitalCity';
import { DEFAULT_PAD_MAPPING, readBoundAxis, type PadMapping } from './padMapper';

export function normalizeVec(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function dotVec(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function crossVec(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function addScaled(a: Vec3, b: Vec3, scale: number): Vec3 {
  return { x: a.x + b.x * scale, y: a.y + b.y * scale, z: a.z + b.z * scale };
}

/** Radial up vector at a surface position. */
export function upAt(position: Vec3): Vec3 {
  return normalizeVec(position);
}

/** Orthonormal tangent basis for a heading angle (0 = +Z on the local tangent plane). */
export function tangentBasis(up: Vec3, yaw: number): { forward: Vec3; right: Vec3 } {
  const reference: Vec3 = Math.abs(up.y) > 0.99 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const right = normalizeVec(crossVec(reference, up));
  const baseForward = crossVec(up, right);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const forward = normalizeVec({
    x: baseForward.x * cos + right.x * sin,
    y: baseForward.y * cos + right.y * sin,
    z: baseForward.z * cos + right.z * sin,
  });
  const rotatedRight = normalizeVec(crossVec(up, forward));
  return { forward, right: rotatedRight };
}

/** Applies a tangent-plane displacement and re-projects the position onto the sphere. */
export function moveOnSphere(position: Vec3, delta: Vec3, radius: number): Vec3 {
  const up = upAt(position);
  const radial = dotVec(delta, up);
  const tangent = addScaled(delta, up, -radial);
  const next = normalizeVec({
    x: position.x + tangent.x,
    y: position.y + tangent.y,
    z: position.z + tangent.z,
  });
  return { x: next.x * radius, y: next.y * radius, z: next.z * radius };
}

export interface GamepadLike {
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly pressed: boolean; readonly value?: number }[];
}

export interface StandardGamepadState {
  readonly connected: boolean;
  /** Left stick, -1..1 (right positive). */
  readonly moveX: number;
  /** Left stick, -1..1 (down positive, like the raw axis). */
  readonly moveY: number;
  /** Right stick for the camera. */
  readonly lookX: number;
  readonly lookY: number;
  readonly jump: boolean;
  readonly sprint: boolean;
}

const GAMEPAD_DEADZONE = 0.18;

function applyDeadzone(value: number | undefined): number {
  const raw = Number.isFinite(value) ? (value as number) : 0;
  if (Math.abs(raw) < GAMEPAD_DEADZONE) {
    return 0;
  }
  const sign = raw < 0 ? -1 : 1;
  return sign * ((Math.abs(raw) - GAMEPAD_DEADZONE) / (1 - GAMEPAD_DEADZONE));
}

/**
 * Maps a standard-mapping gamepad (W3C "standard" layout) to the game actions:
 * left stick moves, right stick looks, A jumps, X sprints. `baseline` holds the
 * resting axis values captured at startup, so quirky controllers whose axes do
 * not rest at 0 (e.g. NSW wired pads) are neutralized. `mapping` overrides the
 * axis/sign bindings (see padMapper.ts), which is how inverted or unusual sticks
 * are corrected.
 */
export function readStandardGamepad(
  pad: GamepadLike | null | undefined,
  baseline?: readonly number[],
  mapping: PadMapping = DEFAULT_PAD_MAPPING,
): StandardGamepadState {
  if (!pad) {
    return { connected: false, moveX: 0, moveY: 0, lookX: 0, lookY: 0, jump: false, sprint: false };
  }
  return {
    connected: true,
    moveX: applyDeadzone(readBoundAxis(pad, baseline, mapping.moveX)),
    moveY: applyDeadzone(readBoundAxis(pad, baseline, mapping.moveY)),
    lookX: applyDeadzone(readBoundAxis(pad, baseline, mapping.lookX)),
    lookY: applyDeadzone(readBoundAxis(pad, baseline, mapping.lookY)),
    jump: pad.buttons[0]?.pressed ?? false,
    sprint: pad.buttons[2]?.pressed ?? false,
  };
}

/** Builds a synthetic standard gamepad for tests and simulations. */
export function simulateStandardGamepad(overrides: Partial<{
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  jump: boolean;
  sprint: boolean;
}> = {}): GamepadLike {
  const axes = [
    overrides.moveX ?? 0,
    overrides.moveY ?? 0,
    overrides.lookX ?? 0,
    overrides.lookY ?? 0,
  ];
  const buttons = Array.from({ length: 16 }, (_, index) => ({
    pressed:
      (index === 0 && overrides.jump === true) || (index === 2 && overrides.sprint === true),
    value: 0,
  }));
  return { axes, buttons };
}
