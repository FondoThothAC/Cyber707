import type {
  PlayerSurvivalState,
  VehicleDamageState,
  WeaponId,
  WeaponState,
} from '../types/sandbox';

export function createInitialSurvival(): PlayerSurvivalState {
  return { health: 100, oxygen: 100, hunger: 100, isDead: false };
}

export function stepSurvival(
  state: PlayerSurvivalState,
  dtSeconds: number,
  options: { readonly isSwimming: boolean; readonly isSprinting?: boolean },
): PlayerSurvivalState {
  if (state.isDead || dtSeconds <= 0) return state;

  const hunger = Math.max(0, state.hunger - dtSeconds * 0.35);
  let oxygen = state.oxygen;
  let health = state.health;

  if (options.isSwimming) {
    const drain = options.isSprinting ? 14 : 7;
    oxygen = Math.max(0, oxygen - dtSeconds * drain);
    if (oxygen <= 0) {
      health = Math.max(0, health - dtSeconds * 18); // drowning
    }
  } else {
    oxygen = Math.min(100, oxygen + dtSeconds * 22);
  }

  if (hunger <= 0) {
    health = Math.max(0, health - dtSeconds * 2);
  }

  return {
    health,
    oxygen,
    hunger,
    isDead: health <= 0,
  };
}

export function eatFood(state: PlayerSurvivalState, nutrition: number, heal: number): PlayerSurvivalState {
  if (state.isDead) return state;
  return {
    ...state,
    hunger: Math.min(100, state.hunger + nutrition),
    health: Math.min(100, state.health + heal),
  };
}

export function applyVehicleCollisionDamage(
  state: VehicleDamageState,
  impactStrength: number,
): VehicleDamageState {
  if (state.exploded || impactStrength <= 0.15) return state;
  const damage = impactStrength * 28;
  const health = Math.max(0, state.health - damage);
  return {
    health,
    exploded: health <= 0,
  };
}

export function createInitialWeapons(): WeaponState {
  return {
    activeWeapon: 'revolver_38',
    ammo: { fists: 999, revolver_38: 24, shotgun_12: 8 },
    cooldownSeconds: 0,
  };
}

export function fireWeapon(state: WeaponState): { readonly next: WeaponState; readonly fired: boolean; readonly damage: number } {
  if (state.cooldownSeconds > 0) {
    return { next: state, fired: false, damage: 0 };
  }
  const w: WeaponId = state.activeWeapon;
  const currentAmmo = state.ammo[w] ?? 0;
  if (w !== 'fists' && currentAmmo <= 0) {
    return { next: state, fired: false, damage: 0 };
  }
  const nextAmmo = w === 'fists' ? currentAmmo : currentAmmo - 1;
  const cooldown = w === 'shotgun_12' ? 0.75 : w === 'revolver_38' ? 0.35 : 0.4;
  const damage = w === 'shotgun_12' ? 65 : w === 'revolver_38' ? 35 : 15;
  return {
    fired: true,
    damage,
    next: {
      ...state,
      ammo: { ...state.ammo, [w]: nextAmmo },
      cooldownSeconds: cooldown,
    },
  };
}
