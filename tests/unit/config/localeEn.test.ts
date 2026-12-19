import { describe, expect, it } from 'vitest';
import { CITY_COPY } from '../../../src/config/localeCity';
import { LOCALE_KINO_EN } from '../../../src/config/localeEn';
import { LOCALE_KINO_ES } from '../../../src/config/localeEs';
import { LOCALE_KINO } from '../../../src/config/localeKino';

/** Collects "path → kind" for every leaf so both locales can be compared structurally. */
function shape(value: unknown, path = '', out = new Map<string, string>()): Map<string, string> {
  if (typeof value === 'function') {
    out.set(path, `function/${(value as (...args: unknown[]) => unknown).length}`);
  } else if (Array.isArray(value)) {
    out.set(path, `array/${value.length}`);
    value.forEach((item, index) => shape(item, `${path}[${index}]`, out));
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) shape(child, path ? `${path}.${key}` : key, out);
  } else {
    out.set(path, typeof value);
  }
  return out;
}

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value !== null && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
  return out;
}

describe('English locale', () => {
  it('has exactly the same shape as the Spanish locale', () => {
    expect([...shape(LOCALE_KINO_EN).entries()]).toEqual([...shape(LOCALE_KINO_ES).entries()]);
  });

  it('has no empty strings and really is translated', () => {
    expect(strings(LOCALE_KINO_EN).every((s) => s.trim().length > 0)).toBe(true);
    expect(LOCALE_KINO_EN.overlays.pause.resume).toBe('Resume');
    expect(LOCALE_KINO_EN.missions.s1_m01_muelle.title).not.toBe(
      LOCALE_KINO_ES.missions.s1_m01_muelle.title,
    );
  });

  it('keeps city and advertising copy in Spanish (shared objects)', () => {
    for (const locale of [LOCALE_KINO_EN, LOCALE_KINO_ES]) {
      expect(locale.viralTicker).toBe(CITY_COPY.viralTicker);
      expect(locale.radio).toBe(CITY_COPY.radio);
    }
    expect(CITY_COPY.radio.radio_kino).toContain('Radio Kino');
  });

  it('defaults the active locale to Spanish headlessly', () => {
    expect(LOCALE_KINO).toBe(LOCALE_KINO_ES);
  });
});
