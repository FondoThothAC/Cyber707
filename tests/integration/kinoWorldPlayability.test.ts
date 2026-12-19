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

describe('Kino world playability (collision, traffic, bounds)', () => {
  it('spawns the player on walkable land inside the map bounds', () => {
    const world = new GameWorld(KINO_MAP);
    world.reset();
    const snap = world.getSnapshot();
    expect(snap.player.inRiverHazard).toBe(false);
    expect(Math.abs(snap.player.x)).toBeLessThanOrEqual(KINO_MAP.worldHalfSize);
    expect(Math.abs(snap.player.z)).toBeLessThanOrEqual(KINO_MAP.worldHalfSize);
  });

  it('does not let the player drive through a building collider', () => {
    const collider = KINO_MAP.buildingColliders.find((c) => !c.yaw);
    expect(collider).toBeDefined();
    if (!collider) return;

    const centerX = (collider.minX + collider.maxX) / 2;
    const spawn = { x: centerX, z: collider.minZ - 8, heading: 0 };
    const world = new GameWorld(KINO_MAP);
    world.reset({
      spawn,
      carSpawn: spawn,
      startInVehicle: true,
      playerCarKind: 'willys_v8',
    });

    for (let i = 0; i < 180; i += 1) {
      world.step(1 / 60, { ...IDLE_INPUT, forward: true, boost: true });
    }

    const player = world.getSnapshot().player;
    const insideCollider =
      player.x > collider.minX &&
      player.x < collider.maxX &&
      player.z > collider.minZ &&
      player.z < collider.maxZ;
    expect(insideCollider).toBe(false);
  });

  it('seeds traffic and police spawns on the Kino map', () => {
    const world = new GameWorld(KINO_MAP);
    world.reset();
    const snap = world.getSnapshot();
    expect(snap.vehicles.length).toBeGreaterThan(0);
    for (const vehicle of snap.vehicles) {
      expect(Number.isFinite(vehicle.x)).toBe(true);
      expect(Number.isFinite(vehicle.z)).toBe(true);
    }
    expect(KINO_MAP.policeSpawns.length).toBeGreaterThan(0);
    expect(KINO_MAP.trafficRoutes.length).toBeGreaterThan(0);
  });

  it('clamps the player inside the world boundary', () => {
    const world = new GameWorld(KINO_MAP);
    const edge = KINO_MAP.worldHalfSize - 10;
    const spawn = { x: edge, z: 0, heading: Math.PI / 2 };
    world.reset({ spawn, carSpawn: spawn, startInVehicle: true, playerCarKind: 'willys_v8' });

    for (let i = 0; i < 300; i += 1) {
      world.step(1 / 60, { ...IDLE_INPUT, forward: true, boost: true });
    }

    const player = world.getSnapshot().player;
    expect(Math.abs(player.x)).toBeLessThanOrEqual(KINO_MAP.worldHalfSize);
    expect(Math.abs(player.z)).toBeLessThanOrEqual(KINO_MAP.worldHalfSize);
  });
});
