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

const IN_RANGE = 5;

describe('Salinero train ride', () => {
  it('boards a car, rides with the train and hops off with [F]', () => {
    const world = new GameWorld(KINO_MAP);
    world.reset();
    const car = world.getSnapshot().saltTrain?.cars[0];
    expect(car).toBeDefined();
    if (!car) return;

    world.reset({
      spawn: { x: car.x, z: car.z, heading: 0 },
      carSpawn: { x: car.x + 20, z: car.z + 20, heading: 0 },
      startInVehicle: false,
    });

    // Press F next to the locomotive.
    world.step(1 / 60, { ...IDLE_INPUT, interactPressed: true });
    expect(world.getSnapshot().player.ridingTrain).toBe(true);

    const ridingX = world.getSnapshot().player.x;
    const ridingZ = world.getSnapshot().player.z;
    for (let i = 0; i < 10; i += 1) {
      world.step(0.1, IDLE_INPUT);
    }
    const moved = world.getSnapshot().player;
    expect(Math.hypot(moved.x - ridingX, moved.z - ridingZ)).toBeGreaterThan(IN_RANGE);

    // Release F, then press again to hop off.
    world.step(1 / 60, IDLE_INPUT);
    world.step(1 / 60, { ...IDLE_INPUT, interactPressed: true });
    expect(world.getSnapshot().player.ridingTrain).toBe(false);
  });

  it('keeps the train looping with a locomotive and four wagons', () => {
    const world = new GameWorld(KINO_MAP);
    const snapshot = world.getSnapshot().saltTrain;
    expect(snapshot?.cars).toHaveLength(5);
    expect(snapshot?.cars[0]?.id).toBe('locomotive');
    expect(snapshot?.loopLength).toBeGreaterThan(1000);
  });

  it('boards a moving wagon by jumping onto it', () => {
    const world = new GameWorld(KINO_MAP);
    world.reset();
    const car = world.getSnapshot().saltTrain?.cars[0];
    expect(car).toBeDefined();
    if (!car) return;

    world.reset({
      spawn: { x: car.x, z: car.z, heading: 0 },
      carSpawn: { x: car.x + 30, z: car.z + 30, heading: 0 },
      startInVehicle: false,
    });

    // Jump (leaves the ground), then land next to the passing wagon.
    world.step(1 / 60, { ...IDLE_INPUT, jumpPressed: true });
    world.step(1 / 60, IDLE_INPUT);
    expect(world.getSnapshot().player.ridingTrain).toBe(true);
  });
});
