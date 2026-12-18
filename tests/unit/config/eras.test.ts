import { describe, expect, it } from 'vitest';
import { ERA_1958, getActiveEra, isBusinessAvailable, isVehicleAvailable } from '../../../src/config/eras/1958';

describe('EraConfig (1958–1990)', () => {
  it('returns ERA_1958 for 1958–1969 and gates cybercafe/casino', () => {
    const era = getActiveEra(1958);
    expect(era.id).toBe(ERA_1958.id);
    expect(isBusinessAvailable('abarrotes', era)).toBe(true);
    expect(isBusinessAvailable('taller', era)).toBe(true);
    expect(isBusinessAvailable('cybercafe', era)).toBe(false);
    expect(isBusinessAvailable('casino', era)).toBe(false);
    expect(isVehicleAvailable('renault4_turbo', era)).toBe(true);
    expect(isVehicleAvailable('banshee', era)).toBe(false);
  });

  it('unlocks cybercafe, casino, and banshee in 1990', () => {
    const era = getActiveEra(1992);
    expect(isBusinessAvailable('cybercafe', era)).toBe(true);
    expect(isBusinessAvailable('casino', era)).toBe(true);
    expect(isVehicleAvailable('banshee', era)).toBe(true);
  });
});
