import { describe, expect, it } from 'vitest';
import { StorageAdapter, type StorageLike } from '../../../src/missions/missionDirector';
import { MissionDirector } from '../../../src/missions/missionDirector';
import { KINO_MAP, CAR_PRICES } from '../../../src/config/maps/kino';

class MemoryStorage implements StorageLike {
  readonly data = new Map<string, string>();
  public getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  public setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe('garage car purchases', () => {
  it('starts with the free starter cars and charges for new ones', () => {
    const storage = new MemoryStorage();
    const director = new MissionDirector(KINO_MAP, new StorageAdapter(storage));
    expect(director.getOwnedCars()).toEqual(['renault4_turbo', 'willys_v8']);
    expect(CAR_PRICES.renault4_turbo).toBe(0);

    director.setCash(1000);
    expect(director.purchaseCar('banshee')).toBe(false); // 4500 > 1000
    expect(director.purchaseCar('yamaha_rx115')).toBe(true); // 700
    expect(director.getRecords().totalCashCop).toBe(1000 - CAR_PRICES.yamaha_rx115);
    expect(director.getOwnedCars()).toContain('yamaha_rx115');

    // Ownership survives a reload.
    const reloaded = new MissionDirector(KINO_MAP, new StorageAdapter(storage));
    expect(reloaded.getOwnedCars()).toContain('yamaha_rx115');
    expect(reloaded.getRecords().totalCashCop).toBe(300);
  });

  it('never charges twice for the same car', () => {
    const director = new MissionDirector(KINO_MAP, new StorageAdapter(new MemoryStorage()));
    director.setCash(5000);
    expect(director.purchaseCar('banshee')).toBe(true);
    const afterFirst = director.getRecords().totalCashCop;
    expect(director.purchaseCar('banshee')).toBe(true);
    expect(director.getRecords().totalCashCop).toBe(afterFirst);
  });
});
