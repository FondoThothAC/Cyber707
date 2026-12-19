import type { Vec2 } from './game';

export type ObjectiveType = 'goto' | 'interact' | 'deliver' | 'escape' | 'race' | 'minigame' | 'defeat' | 'hijack';

export interface ObjectiveDef {
  readonly id: string;
  readonly type: ObjectiveType;
  readonly label: string;
  readonly target?: Vec2;
  readonly radius?: number;
  readonly timeLimitSeconds?: number;
  /** Kills required for 'defeat' (default 1). */
  readonly count?: number;
  /** Specific vehicle id required for 'hijack' (any when omitted). */
  readonly vehicleId?: string;
}

export interface MissionDef {
  readonly id: string;
  readonly season: number;
  readonly year: number;
  readonly title: string;
  readonly rewardPesos: number;
  readonly objectives: readonly ObjectiveDef[];
}

export type MissionRunStatus = 'idle' | 'active' | 'passed' | 'failed';

export interface MissionRuntimeState {
  readonly missionId: string | null;
  readonly status: MissionRunStatus;
  readonly objectiveIndex: number;
  readonly elapsedSeconds: number;
}
