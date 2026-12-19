import { describe, expect, it } from 'vitest';
import {
  moveOnSphere,
  readStandardGamepad,
  simulateStandardGamepad,
  tangentBasis,
  upAt,
} from '../../../src/orbital/sphericalNav';

describe('spherical navigation', () => {
  it('up is the normalized radius', () => {
    const up = upAt({ x: 300, y: 400, z: 500 });
    expect(Math.hypot(up.x, up.y, up.z)).toBeCloseTo(1, 6);
    expect(up.y).toBeGreaterThan(0);
  });

  it('builds an orthonormal tangent basis', () => {
    const up = upAt({ x: 0.3, y: 0.8, z: -0.5 });
    const { forward, right } = tangentBasis(up, 0.7);
    const dot = (a: typeof up, b: typeof up): number => a.x * b.x + a.y * b.y + a.z * b.z;
    expect(dot(forward, up)).toBeCloseTo(0, 6);
    expect(dot(right, up)).toBeCloseTo(0, 6);
    expect(dot(forward, right)).toBeCloseTo(0, 6);
    expect(Math.hypot(forward.x, forward.y, forward.z)).toBeCloseTo(1, 6);
  });

  it('keeps the position on the sphere when moving', () => {
    const start = { x: 0, y: 846, z: 0 };
    const moved = moveOnSphere(start, { x: 40, y: 0, z: 25 }, 846);
    expect(Math.hypot(moved.x, moved.y, moved.z)).toBeCloseTo(846, 3);
    expect(moved.x).toBeGreaterThan(0);
    expect(moved.z).toBeGreaterThan(0);
    // A purely radial delta does not slide along the surface.
    const radial = moveOnSphere(start, { x: 0, y: 30, z: 0 }, 846);
    expect(radial.x).toBeCloseTo(0, 6);
    expect(radial.z).toBeCloseTo(0, 6);
  });
});

describe('standard gamepad', () => {
  it('reports disconnected without a pad', () => {
    expect(readStandardGamepad(null).connected).toBe(false);
  });

  it('applies the deadzone and maps the standard buttons', () => {
    const idle = readStandardGamepad(simulateStandardGamepad({ moveX: 0.1 }));
    expect(idle.moveX).toBe(0);
    const moving = readStandardGamepad(simulateStandardGamepad({ moveX: 0.9, lookX: -0.5, jump: true, sprint: true }));
    expect(moving.connected).toBe(true);
    expect(moving.moveX).toBeGreaterThan(0.6);
    expect(moving.lookX).toBeLessThan(0);
    expect(moving.jump).toBe(true);
    expect(moving.sprint).toBe(true);
  });
});

describe('standard gamepad calibration', () => {
  it('neutralizes resting axis values with a baseline', () => {
    const quirky = simulateStandardGamepad({ moveY: 1 });
    const raw = readStandardGamepad(quirky);
    expect(raw.moveY).toBeGreaterThan(0.9);
    const calibrated = readStandardGamepad(quirky, [0, 1, 0, 0]);
    expect(calibrated.moveY).toBe(0);
  });
});
