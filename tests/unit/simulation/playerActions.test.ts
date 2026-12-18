import { describe, expect, it } from 'vitest';
import {
  cycleEquippedItem,
  getEquippedItem,
  PLAYER_ITEMS,
  stepOnFootJump,
} from '../../../src/simulation/playerActions';

describe('playerActions (jump, weapons/items)', () => {
  it('launches on jumpPressed and lands smoothly under gravity', () => {
    let state = { heightOffset: 0, verticalVelocity: 0, isGrounded: true };
    state = stepOnFootJump(state, true, 0.05);
    expect(state.isGrounded).toBe(false);
    expect(state.heightOffset).toBeGreaterThan(0);

    for (let i = 0; i < 40; i += 1) {
      state = stepOnFootJump(state, false, 0.05);
    }
    expect(state.isGrounded).toBe(true);
    expect(state.heightOffset).toBe(0);
  });

  it('cycles through all weapons and tools cleanly', () => {
    expect(PLAYER_ITEMS.length).toBeGreaterThanOrEqual(5);
    const next = cycleEquippedItem('fists', 1);
    expect(next.id).toBe('bat');
    expect(getEquippedItem('revolver').kind).toBe('firearm');
    expect(cycleEquippedItem('camera', 1).id).toBe('fists');
  });
});
