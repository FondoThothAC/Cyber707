/**
 * Gamepad axis mapper (pure).
 *
 * Pads differ wildly: the NSW wired controller rests at non-zero axes and some
 * sticks report inverted signs or unusual axis indices. The mapper detects the
 * axis and scale of each requested gesture so the game always receives the
 * right intent. Bindings are persisted by the caller (localStorage).
 */

export interface PadAxes {
  readonly axes: readonly number[];
}

export interface AxisBinding {
  readonly axis: number;
  /** Multiplier so the requested gesture yields the expected game value. */
  readonly scale: number;
}

export interface PadMapping {
  readonly moveX: AxisBinding;
  readonly moveY: AxisBinding;
  readonly lookX: AxisBinding;
  readonly lookY: AxisBinding;
}

export const DEFAULT_PAD_MAPPING: PadMapping = {
  moveX: { axis: 0, scale: 1 },
  moveY: { axis: 1, scale: 1 },
  lookX: { axis: 2, scale: 1 },
  lookY: { axis: 3, scale: 1 },
};

export interface CalibrationStep {
  readonly binding: keyof PadMapping;
  readonly promptEs: string;
  /** Expected game value while performing the gesture. */
  readonly expected: number;
}

export const CALIBRATION_STEPS: readonly CalibrationStep[] = [
  { binding: 'moveX', promptEs: 'Mueve el stick IZQUIERDO a la DERECHA', expected: 1 },
  { binding: 'moveY', promptEs: 'Mueve el stick IZQUIERDO hacia ARRIBA', expected: -1 },
  { binding: 'lookX', promptEs: 'Mueve el stick DERECHO a la DERECHA', expected: 1 },
  { binding: 'lookY', promptEs: 'Mueve el stick DERECHO hacia ARRIBA', expected: 1 },
];

export interface DetectedAxis {
  readonly axis: number;
  readonly delta: number;
}

/** Axis (and raw delta) that moved the most since the baseline, if any moved enough. */
export function detectAxis(
  baseline: readonly number[],
  current: readonly number[],
  threshold = 0.35,
): DetectedAxis | null {
  let best: DetectedAxis | null = null;
  const count = Math.max(baseline.length, current.length);
  for (let axis = 0; axis < count; axis += 1) {
    const delta = (current[axis] ?? 0) - (baseline[axis] ?? 0);
    if (!best || Math.abs(delta) > Math.abs(best.delta)) {
      best = { axis, delta };
    }
  }
  return best && Math.abs(best.delta) >= threshold ? best : null;
}

/** Binding for a detected gesture: axis plus the scale that maps it to the expected value. */
export function bindingFromGesture(detected: DetectedAxis, expected: number): AxisBinding {
  const scale = expected / detected.delta;
  // Snap to a clean sign so tiny numerical noise does not produce odd scales.
  return { axis: detected.axis, scale: Math.sign(scale) || 1 };
}

const STORAGE_KEY = 'kino-vice-orbital-pad-mapping';

export function loadPadMapping(storage: Pick<Storage, 'getItem'> | null): PadMapping {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PAD_MAPPING;
    }
    const parsed = JSON.parse(raw) as Partial<PadMapping>;
    const valid = (binding: AxisBinding | undefined): binding is AxisBinding =>
      !!binding && Number.isInteger(binding.axis) && Number.isFinite(binding.scale);
    return {
      moveX: valid(parsed.moveX) ? parsed.moveX : DEFAULT_PAD_MAPPING.moveX,
      moveY: valid(parsed.moveY) ? parsed.moveY : DEFAULT_PAD_MAPPING.moveY,
      lookX: valid(parsed.lookX) ? parsed.lookX : DEFAULT_PAD_MAPPING.lookX,
      lookY: valid(parsed.lookY) ? parsed.lookY : DEFAULT_PAD_MAPPING.lookY,
    };
  } catch {
    return DEFAULT_PAD_MAPPING;
  }
}

export function savePadMapping(storage: Pick<Storage, 'setItem'> | null, mapping: PadMapping): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(mapping));
  } catch {
    // Private mode or quota: the mapping still applies for this session.
  }
}

/** Raw axis value of a pad with a binding applied (baseline subtraction included). */
export function readBoundAxis(
  pad: PadAxes,
  baseline: readonly number[] | undefined,
  binding: AxisBinding,
): number {
  return ((pad.axes[binding.axis] ?? 0) - (baseline?.[binding.axis] ?? 0)) * binding.scale;
}

/** Immutable update of one binding. */
export function withBinding(mapping: PadMapping, key: keyof PadMapping, binding: AxisBinding): PadMapping {
  return { ...mapping, [key]: binding };
}
