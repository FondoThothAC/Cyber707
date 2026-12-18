import { CURRENT_SAVE_VERSION, type SaveDataV1 } from '../types/save';

export interface SaveStoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const KINO_SAVE_KEY = 'kino_vice_save_v1';

export function createDefaultSave(): SaveDataV1 {
  return {
    version: CURRENT_SAVE_VERSION,
    year: 1958,
    cashPesos: 150,
    completedMissionIds: [],
    businesses: [],
  };
}

export function saveGame(storage: SaveStoragePort, data: SaveDataV1): void {
  storage.setItem(KINO_SAVE_KEY, JSON.stringify(data));
}

export function loadGame(storage: SaveStoragePort): SaveDataV1 {
  const raw = storage.getItem(KINO_SAVE_KEY);
  if (!raw) return createDefaultSave();
  try {
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    if (parsed.version !== CURRENT_SAVE_VERSION) {
      return createDefaultSave();
    }
    return {
      version: 1,
      year: typeof parsed.year === 'number' ? parsed.year : 1958,
      cashPesos: typeof parsed.cashPesos === 'number' ? parsed.cashPesos : 0,
      completedMissionIds: Array.isArray(parsed.completedMissionIds) ? parsed.completedMissionIds : [],
      businesses: Array.isArray(parsed.businesses) ? parsed.businesses : [],
    };
  } catch {
    return createDefaultSave();
  }
}
