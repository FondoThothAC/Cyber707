import { describe, expect, it } from 'vitest';
import {
  CALIBRATION_STEPS,
  DEFAULT_PAD_MAPPING,
  bindingFromGesture,
  detectAxis,
  loadPadMapping,
  savePadMapping,
  withBinding,
} from '../../../src/orbital/padMapper';

function fakeStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

describe('padMapper', () => {
  it('detects the axis that moved the most', () => {
    expect(detectAxis([0, 1, 0, 0], [0.9, 1, 0, 0])).toEqual({ axis: 0, delta: 0.9 });
    expect(detectAxis([0, 1, 0, 0], [0, 1, 0, 0])).toBeNull();
    expect(detectAxis([0, 0, 0, 0], [0, 0, 0, 0.7])).toEqual({ axis: 3, delta: 0.7 });
  });

  it('turns a gesture into a binding that yields the expected value', () => {
    // Stick pushed left reports negative: the scale must flip it.
    expect(bindingFromGesture({ axis: 0, delta: -0.9 }, 1)).toEqual({ axis: 0, scale: -1 });
    // Stick up reports negative but the game expects -1 for forward.
    expect(bindingFromGesture({ axis: 1, delta: -1 }, -1)).toEqual({ axis: 1, scale: 1 });
  });

  it('persists and restores the mapping', () => {
    const storage = fakeStorage();
    const custom = withBinding(DEFAULT_PAD_MAPPING, 'moveX', { axis: 0, scale: -1 });
    savePadMapping(storage, custom);
    expect(loadPadMapping(storage)).toEqual(custom);
    expect(loadPadMapping(null)).toEqual(DEFAULT_PAD_MAPPING);
  });

  it('falls back to defaults on broken data', () => {
    const storage = fakeStorage();
    storage.setItem('kino-vice-orbital-pad-mapping', '{not json');
    expect(loadPadMapping(storage)).toEqual(DEFAULT_PAD_MAPPING);
  });

  it('has four calibration steps covering both sticks', () => {
    expect(CALIBRATION_STEPS.map((step) => step.binding)).toEqual(['moveX', 'moveY', 'lookX', 'lookY']);
  });
});
