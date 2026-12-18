export type BusinessKind = 'abarrotes' | 'taller' | 'cybercafe' | 'casino';

export interface BusinessDef {
  readonly id: string;
  readonly kind: BusinessKind;
  readonly name: string;
  readonly costPesos: number;
  readonly incomePerMinute: number;
  readonly minYear: number;
}

export interface BusinessState {
  readonly id: string;
  readonly owned: boolean;
  readonly pendingPesos: number;
}

export interface EconomySnapshot {
  readonly cashPesos: number;
  readonly businesses: readonly BusinessState[];
}
