import type { BusinessState } from './economy';

export const CURRENT_SAVE_VERSION = 1;

export interface SaveDataV1 {
  readonly version: 1;
  readonly year: number;
  readonly cashPesos: number;
  readonly completedMissionIds: readonly string[];
  readonly businesses: readonly BusinessState[];
}

export type AnySaveData = SaveDataV1;
