export type MinigameKind = 'fishing' | 'race' | 'delivery';

export interface MinigameResult {
  readonly kind: MinigameKind;
  readonly completed: boolean;
  readonly rewardPesos: number;
}

export function resolveFishingCatch(biteTiming: number): MinigameResult {
  const completed = biteTiming >= 0.4 && biteTiming <= 0.85;
  return { kind: 'fishing', completed, rewardPesos: completed ? 45 : 0 };
}

export function resolveRaceFinish(position: number): MinigameResult {
  const completed = position === 1;
  return { kind: 'race', completed, rewardPesos: completed ? 120 : 25 };
}

export function resolveDeliveryRun(remainingSeconds: number): MinigameResult {
  const completed = remainingSeconds > 0;
  return { kind: 'delivery', completed, rewardPesos: completed ? 80 : 0 };
}
