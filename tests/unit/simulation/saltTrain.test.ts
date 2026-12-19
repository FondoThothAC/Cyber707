import { describe, expect, it } from 'vitest';
import {
  advanceSaltTrain,
  buildStadiumLoop,
  computeSaltTrain,
  sampleSaltTrainPath,
  SALT_TRAIN_CAR_SPACING_M,
  SALT_TRAIN_WAGONS,
} from '../../../src/simulation/saltTrain';

const LOOP = buildStadiumLoop(-219, 3040, 560, 40);

describe('Salinero train path', () => {
  it('builds a closed loop whose length matches the straights plus both arcs', () => {
    const straight = 3040 - -219;
    const expected = straight * 2 + 2 * Math.PI * 40;
    expect(LOOP.points.length).toBeGreaterThan(10);
    // 12 segments per semicircle: the polyline is within 1% of the true arc length.
    expect(Math.abs(LOOP.length - expected)).toBeLessThan(expected * 0.01);
    expect(LOOP.segmentStarts).toHaveLength(LOOP.points.length);
  });

  it('samples points on the path and wraps around the loop', () => {
    const start = sampleSaltTrainPath(LOOP, 0);
    const wrapped = sampleSaltTrainPath(LOOP, LOOP.length);
    expect(wrapped.x).toBeCloseTo(start.x, 5);
    expect(wrapped.z).toBeCloseTo(start.z, 5);

    const quarter = sampleSaltTrainPath(LOOP, LOOP.length * 0.25);
    expect(Math.hypot(quarter.x - start.x, quarter.z - start.z)).toBeGreaterThan(100);
  });

  it('places the locomotive plus four wagons, evenly spaced behind it', () => {
    const snapshot = computeSaltTrain(LOOP, 500);
    expect(snapshot.cars).toHaveLength(1 + SALT_TRAIN_WAGONS);
    expect(snapshot.cars[0]?.id).toBe('locomotive');
    expect(snapshot.cars[4]?.id).toBe('wagon_4');
    expect(snapshot.loopLength).toBeCloseTo(LOOP.length, 5);

    const loco = snapshot.cars[0]!;
    const wagon1 = snapshot.cars[1]!;
    const gap = Math.hypot(loco.x - wagon1.x, loco.z - wagon1.z);
    expect(gap).toBeGreaterThan(SALT_TRAIN_CAR_SPACING_M * 0.5);
    expect(gap).toBeLessThan(SALT_TRAIN_CAR_SPACING_M * 1.5);
  });

  it('advances at the configured speed and stays inside the loop', () => {
    const next = advanceSaltTrain(LOOP.length - 5, 1, LOOP.length);
    expect(next).toBeCloseTo(15, 5);
    expect(advanceSaltTrain(0, 0, LOOP.length)).toBe(0);
  });
});
