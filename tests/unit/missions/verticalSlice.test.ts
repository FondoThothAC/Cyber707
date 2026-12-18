import { describe, expect, it } from 'vitest';
import { BUSINESSES_1958 } from '../../../src/economy/catalog/businesses1958';
import { EconomyRuntime } from '../../../src/economy/runtime';
import {
  resolveDeliveryRun,
  resolveFishingCatch,
  resolveRaceFinish,
} from '../../../src/minigames/verticalSliceMinigames';
import { SEASON_1_VERTICAL_SLICE_MISSIONS } from '../../../src/missions/defs/season-1/verticalSlice';
import { MissionRunner } from '../../../src/missions/runner';

describe('Season 1 Vertical Slice (1958–1960)', () => {
  it('completes all 3 vertical slice missions through MissionRunner', () => {
    const runner = new MissionRunner();
    const [m1, m2, m3] = SEASON_1_VERTICAL_SLICE_MISSIONS;
    expect(SEASON_1_VERTICAL_SLICE_MISSIONS).toHaveLength(3);

    runner.start(m1!);
    runner.step({ dtSeconds: 1, playerPos: { x: -179, z: 550 } });
    runner.step({ dtSeconds: 1, playerPos: { x: -179, z: 550 }, interactPressed: true });
    expect(runner.step({ dtSeconds: 1, playerPos: { x: -11, z: 130 } }).status).toBe('passed');

    runner.start(m2!);
    runner.step({ dtSeconds: 1, playerPos: { x: 800, z: -320 } });
    expect(runner.step({ dtSeconds: 1, playerPos: { x: 0, z: 0 }, escapedPolice: true }).status).toBe('passed');

    runner.start(m3!);
    runner.step({ dtSeconds: 1, playerPos: { x: 1200, z: -320 } });
    expect(runner.step({ dtSeconds: 1, playerPos: { x: 1200, z: -320 }, minigameCompleted: true }).status).toBe('passed');
  });

  it('supports buying abarrotes in 1958 and taller in 1959', () => {
    const eco = new EconomyRuntime(BUSINESSES_1958, 700);
    expect(eco.buyBusiness('abarrotes_ortega', 1958)).toBe(true);
    expect(eco.buyBusiness('taller_kino', 1958)).toBe(false);
    expect(eco.buyBusiness('taller_kino', 1959)).toBe(true);
  });

  it('resolves fishing, race, and delivery minigames', () => {
    expect(resolveFishingCatch(0.6).completed).toBe(true);
    expect(resolveRaceFinish(1).rewardPesos).toBe(120);
    expect(resolveDeliveryRun(12).completed).toBe(true);
  });
});
