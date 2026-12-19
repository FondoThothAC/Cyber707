import type { Vec2 } from './game';

export type DistrictId = 'kino_viejo' | 'muelle' | 'corredor' | 'hillo_mina';

export interface DistrictDef {
  readonly id: DistrictId;
  readonly name: string;
  readonly center: Vec2;
  readonly radius: number;
  readonly groundColorHex: number;
}

export interface WaterBody {
  readonly id: string;
  readonly name: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly waterLevel: number;
}

export interface EraLayerDef {
  readonly eraId: string;
  readonly minYear: number;
  readonly maxYear: number;
  readonly districtIds: readonly DistrictId[];
}
