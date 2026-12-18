import type { BusinessKind } from '../../types/economy';
import type { PlayerCarKind } from '../../types/game';

export interface EraConfig {
  readonly id: string;
  readonly name: string;
  readonly minYear: number;
  readonly maxYear: number;
  readonly availableBusinesses: readonly BusinessKind[];
  readonly availableVehicles: readonly PlayerCarKind[];
}

export const ERA_1958: EraConfig = {
  id: 'era_1958',
  name: '1958–1969: Kino & Hillo',
  minYear: 1958,
  maxYear: 1969,
  availableBusinesses: ['abarrotes', 'taller'],
  availableVehicles: ['renault4_turbo', 'willys_v8'],
};

export const ERA_1990: EraConfig = {
  id: 'era_1990',
  name: '1990–1999: Expansión',
  minYear: 1990,
  maxYear: 1999,
  availableBusinesses: ['abarrotes', 'taller', 'cybercafe', 'casino'],
  availableVehicles: ['renault4_turbo', 'willys_v8', 'banshee'],
};

const ERAS: readonly EraConfig[] = [ERA_1958, ERA_1990];

export function getActiveEra(year: number): EraConfig {
  return ERAS.find((e) => year >= e.minYear && year <= e.maxYear) ?? ERA_1958;
}

export function isBusinessAvailable(kind: BusinessKind, era: EraConfig): boolean {
  return era.availableBusinesses.includes(kind);
}

export function isVehicleAvailable(kind: PlayerCarKind, era: EraConfig): boolean {
  return era.availableVehicles.includes(kind);
}
