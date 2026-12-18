import { describe, expect, it } from 'vitest';
import { FLEET_1958 } from '../../../src/config/eras/fleet1958';
import { LOCALE_KINO_ES } from '../../../src/config/localeKino';

describe('Phase 5: 1958 Fleet & Sonora Locale', () => {
  it('defines 1958 Sonora fleet vehicles and offline Spanish locale', () => {
    expect(FLEET_1958.length).toBeGreaterThanOrEqual(3);
    expect(FLEET_1958.every((v) => v.year === 1958)).toBe(true);
    expect(LOCALE_KINO_ES.brand.title).toBe('KINO VICE');
    expect(LOCALE_KINO_ES.brand.cityName).toBe('Bahía de Kino');
  });
});
