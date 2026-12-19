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

interface WorldExtras {
  readonly wantedStars?: 0 | 1 | 2 | 3 | 4 | 5;
  readonly defeatedThugs?: number;
  readonly hijackedVehicleId?: string | null;
}

function worldAt(x: number, z: number, extras: WorldExtras = {}) {
  const defeated = extras.defeatedThugs ?? 0;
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
    wantedStars: extras.wantedStars ?? 0,
    bustProgress: 0,
    isBusted: false,
    driftScore: 0,
    topSpeedKmh: 0,
    currentDistrict: 'Hermosillo Centro',
    collisionImpact: 0,
    thugs: [0, 1].map((index) => ({
      id: `maton_${index + 1}`,
      x,
      z,
      health: index < defeated ? 0 : 60,
      alive: index >= defeated,
    })),
    lastHijackedVehicleId: extras.hijackedVehicleId ?? null,
  };
}

describe('M01 tutorial · Bienvenido al Infierno', () => {
  it('runs the full flow (thugs, classic car hijack, police escape) and persists progress', () => {
    const storage = new MemoryStorage();
    const director = new MissionDirector(KINO_MAP, new StorageAdapter(storage));

    expect(director.startMission('sd_m01_tutorial').mode).toBe('playing');
    expect(director.getActiveYear()).toBe(1954);
    expect(director.getSnapshot().missionTitle).toBe('Bienvenido al Infierno');
    expect(director.getSnapshot().activeObjective?.totalSteps).toBe(5);

    // 1. Talk to the station master at Hermosillo Central (2 stars of heat).
    director.update(worldAt(3040, 600, { wantedStars: 2 }), 0.016, true);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_thugs');

    // 2. Defeat both of Garza's thugs.
    director.update(worldAt(3060, 630, { wantedStars: 2, defeatedThugs: 1 }), 0.016);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_thugs');
    director.update(worldAt(3060, 630, { wantedStars: 2, defeatedThugs: 2 }), 0.016);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_steal');

    // 3. Hijack the parked classic (any other vehicle does not count).
    director.update(worldAt(3010, 640, { wantedStars: 2, defeatedThugs: 2 }), 0.016, true);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_steal');
    director.update(
      worldAt(3010, 640, {
        wantedStars: 2,
        defeatedThugs: 2,
        hijackedVehicleId: 'parked_station_classic',
      }),
      0.016,
    );
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_escape');

    // 4. Escape the 2-star patrol.
    director.update(worldAt(3010, 640, { wantedStars: 0, defeatedThugs: 2 }), 0.016);
    expect(director.getSnapshot().activeObjective?.id).toBe('m01_taller');

    // 5. Reach Don Chema's workshop at the Cerro.
    director.update(worldAt(3700, 900, { wantedStars: 0, defeatedThugs: 2 }), 0.016);
    const snap = director.getSnapshot();
    expect(snap.mode).toBe('mission_passed');
    expect(snap.rewardCop).toBe(150);

    // Progress survives a reload from the same storage.
    const reloaded = new MissionDirector(KINO_MAP, new StorageAdapter(storage));
    expect(reloaded.getRecords().completedMissions).toContain('sd_m01_tutorial');
    expect(reloaded.getRecords().totalCashCop).toBeGreaterThanOrEqual(150);
  });
});
