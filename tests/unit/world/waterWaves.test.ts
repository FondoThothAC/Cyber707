import { describe, expect, it } from 'vitest';
import { KINO_WAVE_LAYERS, sampleWaterSlope, sampleWaterWave } from '../../../src/world/waterWaves';

describe('water waves', () => {
  it('is deterministic and bounded by the layer amplitudes', () => {
    const a = sampleWaterWave(120, -40, 3.5);
    const b = sampleWaterWave(120, -40, 3.5);
    expect(a).toBe(b);
    const maxAmplitude = KINO_WAVE_LAYERS.reduce((sum, layer) => sum + layer.amplitude, 0);
    expect(Math.abs(a)).toBeLessThanOrEqual(maxAmplitude);
  });

  it('moves over time', () => {
    const t0 = sampleWaterWave(10, 10, 0);
    const t1 = sampleWaterWave(10, 10, 1.5);
    expect(t0).not.toBe(t1);
  });

  it('computes a slope consistent with the finite difference of the height', () => {
    const x = 33;
    const z = -12;
    const t = 2.2;
    const slope = sampleWaterSlope(x, z, t);
    const eps = 0.01;
    const dx = (sampleWaterWave(x + eps, z, t) - sampleWaterWave(x - eps, z, t)) / (2 * eps);
    const dz = (sampleWaterWave(x, z + eps, t) - sampleWaterWave(x, z - eps, t)) / (2 * eps);
    expect(slope.dx).toBeCloseTo(dx, 2);
    expect(slope.dz).toBeCloseTo(dz, 2);
  });
});
