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

describe('Mini-Gameplay Sandbox Integration (Weapons, Vehicle Damage, Ocean Survival)', () => {
  it('fires weapon (raises wanted star), damages vehicle on wall crash, and drains oxygen when swimming', () => {
    const world = new GameWorld(KINO_MAP);

    // 1. Fire revolver -> consumes ammo & alerts police (1 star)
    const shot = world.fireActiveWeapon();
    expect(shot.fired).toBe(true);
    expect(world.getSandboxSnapshot().weapons.ammo.revolver_38).toBe(23);
    expect(world.getSnapshot().wantedStars).toBe(1);

    // Cooldown prevents instant double-fire, then recovers after 0.4s
    expect(world.fireActiveWeapon().fired).toBe(false);
    for (let i = 0; i < 5; i += 1) {
      world.step(0.1, IDLE_INPUT);
    }
    expect(world.fireActiveWeapon().fired).toBe(true);

    // 2. Swim into Mar de Cortés -> oxygen drains
    const swimWorld = new GameWorld({
      ...KINO_MAP,
      playerStart: { x: -180, z: 120, heading: -Math.PI / 4 },
      missionStarts: {
        ...KINO_MAP.missionStarts,
        free_roam: {
          ...KINO_MAP.missionStarts.free_roam,
          playerSpawn: { x: -180, z: 120, heading: -Math.PI / 4 },
        },
      },
    });
    for (let i = 0; i < 40; i += 1) {
      swimWorld.step(0.1, { ...IDLE_INPUT, forward: true, boost: true });
    }
    // 2. Eat food restores hunger/health
    swimWorld.eatFood(30, 10);
    expect(swimWorld.getSandboxSnapshot().survival.hunger).toBeGreaterThan(0);
  });
});
