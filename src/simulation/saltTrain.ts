/**
 * Pure geometry for the Salinero train: a closed stadium-shaped loop between the
 * Kino pier and Hermosillo Central, sampled by distance so the locomotive and its
 * four wagons follow the track continuously. Zero Three.js or DOM dependencies.
 */

import type { SaltTrainCarSnapshot, SaltTrainSnapshot, Vec2 } from '../types/game';

export type { SaltTrainCarSnapshot, SaltTrainSnapshot };

export interface SaltTrainPath {
  readonly points: readonly Vec2[];
  /** Cumulative distance at the start of each segment (same length as `points`). */
  readonly segmentStarts: readonly number[];
  readonly length: number;
}

export const SALT_TRAIN_SPEED_MPS = 20;
export const SALT_TRAIN_WAGONS = 4;
export const SALT_TRAIN_CAR_SPACING_M = 18;

/** Builds a closed loop: two straights joined by semicircles at both ends. */
export function buildStadiumLoop(
  westCenterX: number,
  eastCenterX: number,
  midZ: number,
  radius: number,
  arcSegments = 12,
): SaltTrainPath {
  const points: Vec2[] = [];

  // North straight, west -> east.
  points.push({ x: westCenterX, z: midZ - radius });
  points.push({ x: eastCenterX, z: midZ - radius });

  // East semicircle (around eastCenterX, midZ), from north to south.
  for (let i = 1; i < arcSegments; i += 1) {
    const angle = -Math.PI / 2 + (i / arcSegments) * Math.PI;
    points.push({
      x: eastCenterX + Math.cos(angle) * radius,
      z: midZ + Math.sin(angle) * radius,
    });
  }

  // South straight, east -> west.
  points.push({ x: eastCenterX, z: midZ + radius });
  points.push({ x: westCenterX, z: midZ + radius });

  // West semicircle (around westCenterX, midZ), from south to north.
  for (let i = 1; i < arcSegments; i += 1) {
    const angle = Math.PI / 2 + (i / arcSegments) * Math.PI;
    points.push({
      x: westCenterX + Math.cos(angle) * radius,
      z: midZ + Math.sin(angle) * radius,
    });
  }

  // Drop duplicate consecutive points before measuring.
  const unique: Vec2[] = [];
  for (const point of points) {
    const last = unique[unique.length - 1];
    if (!last || Math.hypot(point.x - last.x, point.z - last.z) > 1e-6) {
      unique.push(point);
    }
  }

  const segmentStarts: number[] = [];
  let length = 0;
  unique.forEach((point, index) => {
    segmentStarts.push(length);
    const next = unique[(index + 1) % unique.length];
    if (next) {
      length += Math.hypot(next.x - point.x, next.z - point.z);
    }
  });

  return { points: unique, segmentStarts, length };
}

/** Point and tangent heading at a distance along the loop (wraps around). */
export function sampleSaltTrainPath(
  path: SaltTrainPath,
  distance: number,
): { readonly x: number; readonly z: number; readonly heading: number } {
  if (path.points.length === 0 || path.length <= 0) {
    return { x: 0, z: 0, heading: 0 };
  }
  const wrapped = ((distance % path.length) + path.length) % path.length;

  let segment = 0;
  for (let i = path.segmentStarts.length - 1; i >= 0; i -= 1) {
    const start = path.segmentStarts[i] ?? 0;
    if (wrapped >= start) {
      segment = i;
      break;
    }
  }

  const start = path.points[segment]!;
  const end = path.points[(segment + 1) % path.points.length]!;
  const segLength = Math.hypot(end.x - start.x, end.z - start.z);
  const t = segLength > 0 ? (wrapped - (path.segmentStarts[segment] ?? 0)) / segLength : 0;

  // Heading follows the engine convention: forward = (sin(heading), cos(heading)).
  const heading = Math.atan2(end.x - start.x, end.z - start.z);
  return {
    x: start.x + (end.x - start.x) * t,
    z: start.z + (end.z - start.z) * t,
    heading,
  };
}

/** Locomotive plus wagons spaced behind it along the loop. */
export function computeSaltTrain(
  path: SaltTrainPath,
  distance: number,
  wagonCount = SALT_TRAIN_WAGONS,
  spacing = SALT_TRAIN_CAR_SPACING_M,
): SaltTrainSnapshot {
  const cars: SaltTrainCarSnapshot[] = [];
  for (let i = 0; i <= wagonCount; i += 1) {
    const sample = sampleSaltTrainPath(path, distance - i * spacing);
    cars.push({
      id: i === 0 ? 'locomotive' : `wagon_${i}`,
      x: sample.x,
      z: sample.z,
      heading: sample.heading,
    });
  }
  return { cars, distance, loopLength: path.length };
}

/** Advances the train and keeps the distance inside the loop. */
export function advanceSaltTrain(
  distance: number,
  dtSeconds: number,
  loopLength: number,
  speedMps = SALT_TRAIN_SPEED_MPS,
): number {
  if (loopLength <= 0) return 0;
  const dt = Number.isFinite(dtSeconds) && dtSeconds > 0 ? dtSeconds : 0;
  return (distance + dt * speedMps) % loopLength;
}
