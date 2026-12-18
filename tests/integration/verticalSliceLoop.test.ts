import { describe, expect, it } from 'vitest';
import { MissionDirector, StorageAdapter, type StorageLike } from '../../src/missions/missionDirector';
import { KINO_MAP } from '../../src/config/maps/kino';
import { SEASON_1_VERTICAL_SLICE_MISSIONS } from '../../src/missions/defs/season-1/verticalSlice';
import { EconomyRuntime } from '../../src/economy/runtime';
import { BUSINESSES_1958 } from '../../src/economy/catalog/businesses1958';
import { createDefaultSave, loadGame, saveGame } from '../../src/save/saveManager';

class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();

  public getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

function worldAt(x: number, z: number) {
  return {
    timeSeconds: 0,
    player: {
      mode: 'driving' as const,
      x,
      y: 0,
      z,
      heading: 0,
      speedMps: 0,
      speedKmh: 0,
      vehicleId: 'player',
      nearbyVehicleId: null,
      canEnterVehicle: false,
      nitro: 100,
      isDrifting: false,
      isBoosting: false,
      isSprinting: false,
      inRiverHazard: false,
    },
    vehicles: [],
    wantedStars: 0 as const,
    bustProgress: 0,
    isBusted: false,
    driftScore: 0,
    topSpeedKmh: 0,
    currentDistrict: 'Kino Viejo',
    collisionImpact: 0,
  };
}

describe('vertical slice loop (mission runner + economy + save)', () => {
  it('completes Mission 1 through the runner and pays the reward into the records', () => {
    const director = new MissionDirector(KINO_MAP, new StorageAdapter(new MemoryStorage()));
    const def = SEASON_1_VERTICAL_SLICE_MISSIONS[0];
    expect(def).toBeDefined();
    if (!def) return;

    expect(director.startMission('s1_m01_muelle').mode).toBe('playing');

    for (const objective of def.objectives) {
      const target = objective.target ?? { x: 0, z: 0 };
      director.update(worldAt(target.x, target.z), 0.016, true);
    }

    const snap = director.getSnapshot();
    expect(snap.mode).toBe('mission_passed');
    expect(snap.rewardCop).toBe(def.rewardPesos);
    expect(director.getRecords().totalCashCop).toBeGreaterThanOrEqual(def.rewardPesos);
    expect(director.getRecords().completedMissions).toContain('s1_m01_muelle');
  });

  it('accrues and collects business income on a simulated day', () => {
    const economy = new EconomyRuntime(BUSINESSES_1958, 500);
    expect(economy.buyBusiness('abarrotes_ortega', 1958)).toBe(true);
    economy.tick(60);
    const payout = economy.collectIncome('abarrotes_ortega');
    expect(payout).toBeGreaterThan(0);
    expect(economy.getSnapshot().cashPesos).toBe(500 - 200 + payout);
  });

  it('round-trips the save file and falls back on corrupt data', () => {
    const storage = new MemoryStorage();
    const save = { ...createDefaultSave(), cashPesos: 777, completedMissionIds: ['s1_m01_muelle'] };
    saveGame(storage, save);
    expect(loadGame(storage)).toEqual(save);

    storage.setItem('kino_vice_save_v1', '{not json');
    expect(loadGame(storage)).toEqual(createDefaultSave());
  });
});
