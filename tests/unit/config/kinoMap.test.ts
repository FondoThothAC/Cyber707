import { describe, expect, it } from 'vitest';
import {
  isPointInRiver,
  isPointOnKinoPier,
  KINO_BAKED_PARKS,
  KINO_BAKED_PIER,
  KINO_BUILDING_SPECS,
  KINO_CENSUS,
  KINO_MAP,
  KINO_WORLD_HALF_SIZE,
  KINO_ZONE_HALF_SIZE,
  getWalkableGroundHeight,
} from '../../../src/config/maps/kino';
import { buildRoadGraph, computeGpsRoute } from '../../../src/config/roadGraph';
import { resolveCircleWorldCollision, stepOnFoot } from '../../../src/simulation/physics';

describe('KINO_MAP (1-to-1 Bahía de Kino in real meters)', () => {
  it('defines the 1:1 road network, 3000+ buildings, 12 parks, water physics, and connected roadGraph', () => {
    expect(KINO_MAP.id).toBe('kino');
    expect(KINO_MAP.hasRiver).toBe(false);
    expect(KINO_MAP.worldHalfSize).toBe(KINO_WORLD_HALF_SIZE);
    expect(KINO_WORLD_HALF_SIZE).toBeGreaterThan(KINO_ZONE_HALF_SIZE);
    expect(KINO_MAP.roads.length).toBeGreaterThanOrEqual(350);
    expect(KINO_MAP.buildingColliders.length).toBe(KINO_BUILDING_SPECS.length);
    expect(KINO_MAP.buildingColliders.length).toBeGreaterThanOrEqual(3000);
    expect(KINO_BAKED_PARKS.length).toBeGreaterThanOrEqual(10);
    expect(KINO_CENSUS.housesOsm).toBeGreaterThanOrEqual(350);
    expect(KINO_CENSUS.commercialTotal).toBeGreaterThanOrEqual(40);
    expect(KINO_MAP.trafficRoutes.length).toBeGreaterThanOrEqual(3);

    // Key featured POIs and parks from Bahía de Kino
    const labels = KINO_BUILDING_SPECS.map((b) => b.label ?? '');
    for (const expected of ['AROMA Y CAFFE KINO', "LUIGI'S PIZZA", 'REST. BRISA DEL MAR', 'PLAYA HOTEL']) {
      expect(labels.some((l) => l.includes(expected)), `Missing POI ${expected}`).toBe(true);
    }
    const parkNames = KINO_BAKED_PARKS.map((p) => p.name);
    expect(parkNames.some((n) => n.includes('Plaza Municipal'))).toBe(true);
    expect(parkNames.some((n) => n.includes('Campo de Beisbol'))).toBe(true);
    expect(parkNames.some((n) => n.includes('Campo de Futbol'))).toBe(true);

    // All buildings sit on dry land inside world bounds
    for (const b of KINO_MAP.buildingColliders) {
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      expect(isPointInRiver(cx, cz), `${b.id} must be on dry land`).toBe(false);
      expect(Math.abs(cx)).toBeLessThan(KINO_MAP.worldHalfSize);
      expect(Math.abs(cz)).toBeLessThan(KINO_MAP.worldHalfSize);
    }

    // Mar de Cortés (SW ocean) is water; town center & pier are dry/walkable
    expect(isPointInRiver(-900, 900)).toBe(true);
    expect(isPointInRiver(0, 0)).toBe(false);
    expect(
      isPointOnKinoPier(
        (KINO_BAKED_PIER.startX + KINO_BAKED_PIER.endX) / 2,
        (KINO_BAKED_PIER.startZ + KINO_BAKED_PIER.endZ) / 2,
      ),
    ).toBe(true);

    // Vehicles are blocked at the shoreline, buildings are solid, and on-foot players swim
    const oceanHit = resolveCircleWorldCollision(-900, 900, 1.5, KINO_MAP);
    expect(oceanHit.collided).toBe(true);
    expect(oceanHit.inRiverHazard).toBe(true);

    const swimStep = stepOnFoot(
      { x: -900, y: 0, z: 900, heading: -Math.PI / 4 },
      { forward: true, backward: false, left: false, right: false, handbrake: false, boost: false, interactPressed: false },
      0.1,
      KINO_MAP,
    );
    expect(swimStep.y).toBeLessThan(0);

    const firstBuilding = KINO_MAP.buildingColliders[0]!;
    const buildingHit = resolveCircleWorldCollision(
      (firstBuilding.minX + firstBuilding.maxX) / 2,
      (firstBuilding.minZ + firstBuilding.maxZ) / 2,
      1.5,
      KINO_MAP,
    );
    expect(buildingHit.collided).toBe(true);
    expect(buildingHit.hitColliderId).toBe(firstBuilding.id);

    // Road graph connects Muelle/Centro -> Colisio/Artesanos
    const graph = buildRoadGraph(KINO_MAP);
    expect(graph.nodes.length).toBeGreaterThanOrEqual(200);
    const route = computeGpsRoute({ x: -167, z: 530 }, { x: -425, z: -324 }, KINO_MAP);
    expect(route.length).toBeGreaterThanOrEqual(3);
  });

  it('raises the terrain for the Cerro, the northern sierra and the coastal dunes', () => {
    expect(getWalkableGroundHeight(4150, 1200)).toBeGreaterThan(30); // Cerro de la Campana
    expect(getWalkableGroundHeight(2450, -1700)).toBeGreaterThan(30); // Sierra Norte peak
    expect(getWalkableGroundHeight(2200, 1375)).toBeGreaterThan(0.5); // coastal dune
    expect(getWalkableGroundHeight(0, 0)).toBeLessThan(1); // flat Kino town
  });
});
