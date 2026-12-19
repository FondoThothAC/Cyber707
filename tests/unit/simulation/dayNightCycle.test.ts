import { describe, expect, it } from 'vitest';
import {
  advanceClockHour,
  evaluateDayNightLighting,
  formatClockHour,
  FULL_DAY_SECONDS,
  getDayPhase,
  SECONDS_PER_GAME_HOUR,
} from '../../../src/simulation/dayNightCycle';

describe('dayNightCycle (12-minute real-time day/night)', () => {
  it('advances 1 in-game hour every 30 real seconds and completes 24 hours in 12 minutes', () => {
    expect(SECONDS_PER_GAME_HOUR).toBe(30);
    expect(FULL_DAY_SECONDS).toBe(720);

    expect(advanceClockHour(12, 30)).toBeCloseTo(13, 5);
    expect(advanceClockHour(23.5, 30)).toBeCloseTo(0.5, 5);
    expect(advanceClockHour(6, FULL_DAY_SECONDS)).toBeCloseTo(6, 5);
  });

  it('formats HH:MM clock and evaluates smooth lighting across dawn, day, sunset, and night', () => {
    expect(formatClockHour(6.5)).toBe('06:30');
    expect(formatClockHour(17.75)).toBe('17:45');
    expect(getDayPhase(6.5)).toBe('dawn');
    expect(getDayPhase(12)).toBe('day');
    expect(getDayPhase(18)).toBe('sunset');
    expect(getDayPhase(23)).toBe('night');

    const noon = evaluateDayNightLighting(12);
    const midnight = evaluateDayNightLighting(0);
    expect(noon.nightFactor).toBe(0);
    expect(midnight.nightFactor).toBe(1);
    expect(noon.sunIntensity).toBeGreaterThan(midnight.sunIntensity);
    expect(midnight.timeOfDay).toBe('night');
  });
});
