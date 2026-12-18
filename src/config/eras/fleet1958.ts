export interface FleetVehicleDef {
  readonly id: string;
  readonly name: string;
  readonly year: number;
  readonly topSpeedMps: number;
  readonly colorHex: number;
}

export const FLEET_1958: readonly FleetVehicleDef[] = [
  { id: 'pickup_58', name: 'Pick-up Sonora 58', year: 1958, topSpeedMps: 26, colorHex: 0xc26d38 },
  { id: 'sedan_58', name: 'Sedán Costero 58', year: 1958, topSpeedMps: 29, colorHex: 0x2b6cb0 },
  { id: 'willys_58', name: 'Willys Minero', year: 1958, topSpeedMps: 24, colorHex: 0x5c6b57 },
];
