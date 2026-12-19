import { describe, expect, it } from 'vitest';
import { InputManager } from '../../../src/game/inputManager';

function createManager(): InputManager {
  const target = {
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  return new InputManager({}, target);
}

describe('InputManager virtual (touch) input', () => {
  it('merges the on-screen joystick into the movement axes', () => {
    const input = createManager();
    expect(input.consumeInputState().forward).toBe(false);

    input.setVirtualMove(0, -1);
    const state = input.consumeInputState();
    expect(state.forward).toBe(true);
    expect(state.backward).toBe(false);

    input.setVirtualMove(1, 0);
    expect(input.consumeInputState().right).toBe(true);

    input.setVirtualMove(0, 0);
    expect(input.consumeInputState().forward).toBe(false);
  });

  it('holds handbrake/boost and queues edge actions once', () => {
    const input = createManager();
    input.setVirtualAction('handbrake', true);
    input.setVirtualAction('boost', true);
    let state = input.consumeInputState();
    expect(state.handbrake).toBe(true);
    expect(state.boost).toBe(true);

    input.queueVirtualAction('interact');
    input.queueVirtualAction('horn');
    state = input.consumeInputState();
    expect(state.interactPressed).toBe(true);
    expect(state.hornPressed).toBe(true);

    state = input.consumeInputState();
    expect(state.interactPressed).toBe(false);
    expect(state.hornPressed).toBe(false);
  });
});
