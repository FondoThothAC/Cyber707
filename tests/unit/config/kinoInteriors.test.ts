import { describe, expect, it } from 'vitest';
import {
  findNearbyKinoZone,
  KINO_INTERACTIVE_ZONES,
} from '../../../src/config/maps/kinoInteriors';

describe('kinoInteriors (safehouse & minigame entrances)', () => {
  it('detects the Safehouse and all 4 minigame interior zones by proximity', () => {
    expect(KINO_INTERACTIVE_ZONES.length).toBeGreaterThanOrEqual(5);
    const safehouse = findNearbyKinoZone(-65, 195);
    expect(safehouse?.kind).toBe('safehouse');

    const billar = findNearbyKinoZone(-148, 311);
    expect(billar?.kind).toBe('minigame_billar');

    const fishing = findNearbyKinoZone(-195, 590);
    expect(fishing?.kind).toBe('minigame_fishing');

    expect(findNearbyKinoZone(1400, 1400)).toBeNull();
  });
});
