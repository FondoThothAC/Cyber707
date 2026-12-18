export type WeaponId = 'fists' | 'revolver_38' | 'shotgun_12';

export type MountKind = 'bicycle' | 'motorcycle' | 'cart' | 'horse';

export interface PlayerSurvivalState {
  readonly health: number;      // 0..100
  readonly oxygen: number;      // 0..100 (drains when swimming deep)
  readonly hunger: number;      // 0..100 (100 = full)
  readonly isDead: boolean;
}

export interface VehicleDamageState {
  readonly health: number;      // 0..100
  readonly exploded: boolean;
}

export interface WeaponState {
  readonly activeWeapon: WeaponId;
  readonly ammo: Readonly<Record<WeaponId, number>>;
  readonly cooldownSeconds: number;
}
