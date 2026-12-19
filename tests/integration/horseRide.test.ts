import { describe, expect, it } from 'vitest';
import { KINO_MAP } from '../../src/config/maps/kino';
import { GameWorld } from '../../src/simulation/gameWorld';

const IDLE_INPUT = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  handbrake: false,
  boost: false,
  interactPressed: false,
};

const HORSE_SPOT = { x: -135, z: 505, heading: 0.8 };

describe('Rideable horses', () => {
  it('mounts the parked horse at the muelle with [F] and rides it forward', () => {
    const world = new GameWorld({
      ...KINO_MAP,
      playerStart: HORSE_SPOT,
      missionStarts: {
        ...KINO_MAP.missionStarts,
        free_roam: {
          ...KINO_MAP.missionStarts.free_roam,
          playerSpawn: HORSE_SPOT,
        },
      },
    });

    world.step(0.05, IDLE_INPUT);
    expect(world.getSnapshot().player.mode).toBe('on_foot');

    // [F] next to the horse mounts it.
    world.step(0.05, { ...IDLE_INPUT, interactPressed: true });
    const mounted = world.getSnapshot().player;
    expect(mounted.mode).toBe('driving');
    expect(mounted.activeVehicleKind).toBe('horse');
    expect(mounted.vehicleId).toBe('parked_horse_muelle');

    // Riding forward moves the player away from the parking spot.
    for (let i = 0; i < 20; i += 1) {
      world.step(0.1, { ...IDLE_INPUT, forward: true });
    }
    const ridden = world.getSnapshot().player;
    expect(ridden.speedMps).toBeGreaterThan(0);
    expect(Math.hypot(ridden.x - HORSE_SPOT.x, ridden.z - HORSE_SPOT.z)).toBeGreaterThan(2);

    // [F] again dismounts.
    world.step(0.05, IDLE_INPUT);
    world.step(0.05, { ...IDLE_INPUT, interactPressed: true });
    expect(world.getSnapshot().player.mode).toBe('on_foot');
  });
});
