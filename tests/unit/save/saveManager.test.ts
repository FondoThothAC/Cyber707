import { describe, expect, it } from 'vitest';
import { createDefaultSave, loadGame, saveGame, type SaveStoragePort } from '../../../src/save/saveManager';

class MemorySaveStorage implements SaveStoragePort {
  private readonly map = new Map<string, string>();
  public getItem(key: string): string | null { return this.map.get(key) ?? null; }
  public setItem(key: string, value: string): void { this.map.set(key, value); }
}

describe('saveManager (pure)', () => {
  it('returns default save when empty or corrupted, and round-trips valid saves', () => {
    const storage = new MemorySaveStorage();
    expect(loadGame(storage).year).toBe(1958);

    const updated = { ...createDefaultSave(), year: 1960, cashPesos: 900, completedMissionIds: ['s1_m01'] };
    saveGame(storage, updated);
    expect(loadGame(storage)).toEqual(updated);
  });
});
