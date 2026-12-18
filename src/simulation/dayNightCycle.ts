/**
 * Pure headless 12-minute real-time Day/Night cycle for KINO VICE.
 * 30 real seconds = 1 in-game hour -> 720 real seconds (12 minutes) = 24 in-game hours.
 */

import type { TimeOfDay } from '../types/game';

export const SECONDS_PER_GAME_HOUR = 30;
export const HOURS_PER_DAY = 24;
export const FULL_DAY_SECONDS = SECONDS_PER_GAME_HOUR * HOURS_PER_DAY; // 720s = 12 min
export const DEFAULT_START_HOUR = 17.5; // 17:30 golden hour in Bahía de Kino

export type DayPhase = 'dawn' | 'day' | 'sunset' | 'night';

export interface DayNightLightingState {
  readonly hour: number;
  readonly phase: DayPhase;
  readonly timeOfDay: TimeOfDay;
  readonly clockLabel: string;
  readonly sunElevationRad: number;
  readonly sunAzimuthRad: number;
  readonly sunIntensity: number;
  readonly ambientIntensity: number;
  readonly sunColorHex: number;
  readonly fogColorHex: number;
  readonly nightFactor: number; // 0 = bright day, 1 = deep night
}

export function normalizeHour(hour: number): number {
  const mod = hour % HOURS_PER_DAY;
  return mod < 0 ? mod + HOURS_PER_DAY : mod;
}

export function advanceClockHour(currentHour: number, dtSeconds: number): number {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return normalizeHour(currentHour);
  }
  return normalizeHour(currentHour + dtSeconds / SECONDS_PER_GAME_HOUR);
}

export function formatClockHour(hour: number): string {
  const h = normalizeHour(hour);
  const wholeHours = Math.floor(h);
  const minutes = Math.floor((h - wholeHours) * 60);
  return `${String(wholeHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function getDayPhase(hour: number): DayPhase {
  const h = normalizeHour(hour);
  if (h >= 5.5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 19.5) return 'sunset';
  return 'night';
}

export function getPhaseLabelEs(phase: DayPhase): string {
  switch (phase) {
    case 'dawn':
      return 'Amanecer';
    case 'day':
      return 'Día';
    case 'sunset':
      return 'Atardecer';
    case 'night':
      return 'Noche';
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColorHex(hexA: number, hexB: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(rA + (rB - rA) * c);
  const g = Math.round(gA + (gB - gA) * c);
  const b = Math.round(bA + (bB - bA) * c);
  return (r << 16) | (g << 8) | b;
}

export function evaluateDayNightLighting(hour: number): DayNightLightingState {
  const h = normalizeHour(hour);
  const phase = getDayPhase(h);
  const timeOfDay: TimeOfDay = phase === 'night' ? 'night' : 'golden_hour';

  // Sun angle: 06:00 rises east (0 rad), 12:00 zenith (PI/2), 18:00 sets west (PI)
  const sunProgress = (h - 6) / 12;
  const sunElevationRad = Math.sin(sunProgress * Math.PI) * (Math.PI * 0.42);
  const sunAzimuthRad = sunProgress * Math.PI;

  // Smooth nightFactor: 0 during full day (9..16), 1 during night (20..5)
  let nightFactor = 0;
  if (h >= 20 || h < 5) {
    nightFactor = 1;
  } else if (h >= 5 && h < 8.5) {
    nightFactor = 1 - (h - 5) / 3.5;
  } else if (h >= 16.5 && h < 20) {
    nightFactor = (h - 16.5) / 3.5;
  }

  // Warmth peaks at dawn (6.5) and sunset (18.0)
  const dawnWarmth = Math.max(0, 1 - Math.abs(h - 6.5) / 2.0);
  const sunsetWarmth = Math.max(0, 1 - Math.abs(h - 18.0) / 2.0);
  const warmth = Math.max(dawnWarmth, sunsetWarmth);

  const daySun = 0xfff5e0;
  const warmSun = 0xff9e54;
  const moonLight = 0x7aa2d4;
  const baseSun = lerpColorHex(daySun, warmSun, warmth);
  const sunColorHex = lerpColorHex(baseSun, moonLight, nightFactor);

  const dayFog = 0xdbe8f0;
  const warmFog = 0xe8b58a;
  const nightFog = 0x10182b;
  const baseFog = lerpColorHex(dayFog, warmFog, warmth);
  const fogColorHex = lerpColorHex(baseFog, nightFog, nightFactor);

  const sunIntensity = lerp(1.65, 0.32, nightFactor);
  const ambientIntensity = lerp(0.92, 0.3, nightFactor);

  return {
    hour: h,
    phase,
    timeOfDay,
    clockLabel: formatClockHour(h),
    sunElevationRad,
    sunAzimuthRad,
    sunIntensity,
    ambientIntensity,
    sunColorHex,
    fogColorHex,
    nightFactor,
  };
}
