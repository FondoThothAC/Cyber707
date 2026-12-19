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

describe('Garza thug combat', () => {
  it('spawns two thugs, defeats them with the revolver and shows them in the snapshot', () => {
    const world = new GameWorld(KINO_MAP);
    world.reset({
      spawn: { x: 0, z: 100, heading: 0 },
      carSpawn: { x: 0, z: 90, heading: 0 },
      startInVehicle: false,
    });
    world.equipItem('revolver');
    world.spawnGarzaThugs(2, { x: 0, z: 104 });

    const spawned = world.getSnapshot().thugs ?? [];
    expect(spawned).toHaveLength(2);
    expect(spawned.every((thug) => thug.alive)).toBe(true);

    // dt is clamped to 0.1 s per step, so tick twenty times: the revolver fires every ~0.35 s.
    for (let tick = 0; tick < 20; tick += 1) {
      world.step(0.1, IDLE_INPUT);
      world.fireActiveWeapon();
    }

    const after = world.getSnapshot().thugs ?? [];
    expect(after.every((thug) => !thug.alive)).toBe(true);
  });

  it('damages the player when a thug reaches melee range', () => {
    const world = new GameWorld(KINO_MAP);
    world.reset({
      spawn: { x: 0, z: 100, heading: 0 },
      carSpawn: { x: 0, z: 90, heading: 0 },
      startInVehicle: false,
    });
    world.spawnGarzaThugs(1, { x: 0, z: 102 });
    const before = world.getSandboxSnapshot().survival.health;

    for (let i = 0; i < 40; i += 1) {
      world.step(0.1, IDLE_INPUT);
    }

    expect(world.getSandboxSnapshot().survival.health).toBeLessThan(before);
  });
});
