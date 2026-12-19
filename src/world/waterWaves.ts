/**
 * Animated water waves for Bahía de Kino and the Presa.
 * The pure height function is shared by the shader and the unit tests.
 */

export interface WaveLayer {
  readonly amplitude: number;
  readonly frequencyX: number;
  readonly frequencyZ: number;
  readonly speed: number;
}

export const KINO_WAVE_LAYERS: readonly WaveLayer[] = [
  { amplitude: 0.18, frequencyX: 0.12, frequencyZ: 0.0, speed: 1.4 },
  { amplitude: 0.14, frequencyX: 0.0, frequencyZ: 0.15, speed: 1.1 },
  { amplitude: 0.06, frequencyX: 0.31, frequencyZ: 0.27, speed: 2.3 },
];

/** Vertical displacement of the water surface at a world position and time. */
export function sampleWaterWave(x: number, z: number, timeSeconds: number): number {
  let height = 0;
  for (const layer of KINO_WAVE_LAYERS) {
    height +=
      Math.sin(x * layer.frequencyX + z * layer.frequencyZ + timeSeconds * layer.speed) *
      layer.amplitude;
  }
  return height;
}

/** Analytical slope along X/Z, used to tilt the surface normal. */
export function sampleWaterSlope(
  x: number,
  z: number,
  timeSeconds: number,
): { readonly dx: number; readonly dz: number } {
  let dx = 0;
  let dz = 0;
  for (const layer of KINO_WAVE_LAYERS) {
    const phase = x * layer.frequencyX + z * layer.frequencyZ + timeSeconds * layer.speed;
    dx += Math.cos(phase) * layer.amplitude * layer.frequencyX;
    dz += Math.cos(phase) * layer.amplitude * layer.frequencyZ;
  }
  return { dx, dz };
}
