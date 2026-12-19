import { describe, expect, it } from 'vitest';
import { MissionDirector, StorageAdapter, type StorageLike } from '../../src/missions/missionDirector';
import { KINO_MAP } from '../../src/config/maps/kino';

class MemoryStorage implements StorageLike {
  readonly data = new Map<string, string>();
  public getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  public setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

function worldAt(x: number, z: number, wantedStars = 0) {
  return {
    timeSeconds: 0,
    player: {
      mode: 'on_foot' as const,
      x,
      y: 0,
      z,
      heading: 0,
      speedMps: 0,
      speedKmh: 0,
      vehicleId: null,
      nearbyVehicleId: null,
      canEnterVehicle: false,
      nitro: 0,
      isDrifting: false,
      isBoosting: false,
      isSprinting: false,
      inRiverHazard: false,
    },
    vehicles: [],
    wantedStars: wantedStars as 0 | 1 | 2 | 3 | 4 | 5,
    bustProgress: 0,
    isBusted: false,
    driftScore: 0,
    topSpeedKmh: 0,
    currentDistrict: 'Hermosillo Centro',
    collisionImpact: 0,
  };
}

describe('M01 tutorial · Bienvenido al Infierno', () => {
  it('runs the full flow and persists progress in localStorage', () => {
    const storage = new MemoryStorage();
    const director = new MissionDirector(KINO_MAP, new StorageAdapter(storage));

    expect(director.startMission('sd_m01_tutorial').mode).toBe('playing');
    expect(director.getActiveYear()).toBe(1954);
    expect(director.getSnapshot().missionTitle).toBe('Bienvenido al Infierno');

    // 1. Talk to the station master at Hermosillo Central.
    director.update(worldAt(3040, 600, 2), 0.016, true);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_thugs');

    // 2. Lose Garza's thugs (two stars back to zero).
    director.update(worldAt(3040, 600, 2), 0.016);
    director.update(worldAt(3040, 600, 0), 0.016);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_steal');

    // 3. Steal the parked classic.
    director.update(worldAt(3010, 640), 0.016, true);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_taller');

    // 4. Reach Don Chema's workshop at the Cerro.
    director.update(worldAt(3700, 900), 0.016);
    const snap = director.getSnapshot();
    expect(snap.mode).toBe('mission_passed');
    expect(snap.rewardCop).toBe(150);

    // Progress survives a reload from the same storage.
    const reloaded = new MissionDirector(KINO_MAP, new StorageAdapter(storage));
    expect(reloaded.getRecords().completedMissions).toContain('sd_m01_tutorial');
    expect(reloaded.getRecords().totalCashCop).toBeGreaterThanOrEqual(150);
  });
});
