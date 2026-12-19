/**
 * Pure headless player actions: on-foot jump physics, weapon/item inventory, and wardrobe cycling.
 * Zero Three.js or DOM dependencies.
 */

export type EquippedItemId = 'fists' | 'bat' | 'revolver' | 'fishing_rod' | 'camera';

export interface EquippedItemDef {
  readonly id: EquippedItemId;
  readonly nameEs: string;
  readonly cooldownSeconds: number;
  readonly rangeMeters: number;
  readonly kind: 'melee' | 'firearm' | 'tool';
}

export const PLAYER_ITEMS: readonly EquippedItemDef[] = [
  { id: 'fists', nameEs: 'Puños', cooldownSeconds: 0.35, rangeMeters: 2.0, kind: 'melee' },
  { id: 'bat', nameEs: 'Bate de Béisbol', cooldownSeconds: 0.55, rangeMeters: 2.8, kind: 'melee' },
  { id: 'revolver', nameEs: 'Revólver .38', cooldownSeconds: 0.45, rangeMeters: 28.0, kind: 'firearm' },
  { id: 'fishing_rod', nameEs: 'Caña de Pescar', cooldownSeconds: 1.0, rangeMeters: 8.0, kind: 'tool' },
  { id: 'camera', nameEs: 'Cámara Fotográfica', cooldownSeconds: 0.6, rangeMeters: 40.0, kind: 'tool' },
];

export const JUMP_INITIAL_VELOCITY_MPS = 6.8;
export const JUMP_GRAVITY_MPS2 = 18.5;

export interface JumpState {
  readonly heightOffset: number;
  readonly verticalVelocity: number;
  readonly isGrounded: boolean;
}

export function stepOnFootJump(
  state: JumpState,
  jumpPressed: boolean,
  dt: number,
): JumpState {
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
  let velocity = state.verticalVelocity;
  let height = state.heightOffset;
  let grounded = state.isGrounded;

  if (jumpPressed && grounded) {
    velocity = JUMP_INITIAL_VELOCITY_MPS;
    grounded = false;
  }

  if (!grounded) {
    velocity -= JUMP_GRAVITY_MPS2 * safeDt;
    height += velocity * safeDt;
    if (height <= 0) {
      height = 0;
      velocity = 0;
      grounded = true;
    }
  }

  return {
    heightOffset: height,
    verticalVelocity: velocity,
    isGrounded: grounded,
  };
}

export function cycleEquippedItem(current: EquippedItemId, delta = 1): EquippedItemDef {
  const idx = Math.max(0, PLAYER_ITEMS.findIndex((item) => item.id === current));
  const nextIdx = (idx + delta + PLAYER_ITEMS.length) % PLAYER_ITEMS.length;
  return PLAYER_ITEMS[nextIdx]!;
}

export function getEquippedItem(id: EquippedItemId): EquippedItemDef {
  return PLAYER_ITEMS.find((item) => item.id === id) ?? PLAYER_ITEMS[0]!;
}

/** Resolves an arbitrary snapshot id to a known item (fists when unknown). */
export function resolveEquippedItem(id: string | null | undefined): EquippedItemDef {
  return PLAYER_ITEMS.find((item) => item.id === id) ?? PLAYER_ITEMS[0]!;
}
