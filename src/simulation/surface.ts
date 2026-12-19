/**
 * Pure 2D surface queries for gameplay feedback (dust off the pavement, ocean hazard).
 * Zero Three.js or DOM dependencies.
 */

import type { WorldMapConfig } from '../types/game';

function closestPointOnSegment(
  x: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): { readonly x: number; readonly z: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSq = dx * dx + dz * dz;
  if (lengthSq <= 1e-9) {
    return { x: ax, z: az };
  }
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSq));
  return { x: ax + dx * t, z: az + dz * t };
}

/** True when the point lies on any road surface of the map (plus an optional margin). */
export function isPointOnRoad(
  x: number,
  z: number,
  map: WorldMapConfig,
  marginMeters = 0,
): boolean {
  for (const road of map.roads) {
    const closest = closestPointOnSegment(x, z, road.start.x, road.start.z, road.end.x, road.end.z);
    if (Math.hypot(x - closest.x, z - closest.z) <= road.width * 0.5 + marginMeters) {
      return true;
    }
  }
  return false;
}
