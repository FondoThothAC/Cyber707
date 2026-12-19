/**
 * Headless Kino traffic and Police pursuit AI for KINO VICE.
 * Zero Three.js or DOM dependencies.
 */

import {
  KINO_MAP,
  DEFAULT_GARAGE_CONFIG,
} from '../config/maps/kino';
import { computeGpsRoute } from '../config/roadGraph';
import type {
  BridgeSpan,
  WorldMapConfig,
  MissionWaypoint,
  PedestrianSnapshot,
  PlayerCarKind,
  TrafficRoute,
  Vec2,
  VehicleKind,
  VehicleRole,
  VehicleSnapshot,
} from '../types/game';
import {
  clamp,
  normalizeAngle,
  resolveCircleWorldCollision,
  sampleMapElevation,
} from './physics';

export interface SimVehicle {
  id: string;
  kind: VehicleKind;
  role: VehicleRole;
  x: number;
  y: number;
  z: number;
  heading: number;
  speedMps: number;
  steerAngle: number;
  isDrifting: boolean;
  isBoosting: boolean;
  nitro: number;
  sirenActive: boolean;
  colorHex: number;
  accentHex?: number;
  neonHex?: number;
  airborneHeight: number;
  verticalVelocity: number;
  halfWidth: number;
  halfLength: number;
  leanAngle: number;
  wheelieAngle: number;
  routeId: string | null;
  waypointIndex: number;
  baseSpeedMps: number;
  patrolCenterX: number;
  patrolCenterZ: number;
  patrolAxisX: number;
  patrolAxisZ: number;
  patrolDirection: 1 | -1;
  isHijackedByPlayer: boolean;
  racerSubWaypoints?: readonly Vec2[];
  racerSubIndex: number;
  racerFinished?: boolean;
}

export interface SimPedestrian {
  id: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  speedMps: number;
  fleeing: boolean;
  fleeTimerSeconds: number;
  fleeHeading: number;
  shirtColorHex: number;
  pantsColorHex: number;
  patrolStartX: number;
  patrolStartZ: number;
  patrolEndX: number;
  patrolEndZ: number;
  patrolTargetEnd: boolean;
  walkSpeedMps: number;
}

export interface VehicleDimensions {
  readonly halfWidth: number;
  readonly halfLength: number;
}

export interface CreateInitialVehiclesOptions {
  readonly playerCarKind?: PlayerCarKind;
  readonly playerPaintHex?: number;
  readonly playerNeonHex?: number;
  readonly enableRivals?: boolean;
}

const VEHICLE_DIMENSIONS: Readonly<Record<VehicleKind, VehicleDimensions>> = {
  horse: { halfWidth: 0.38, halfLength: 1.2 },
  renault4_turbo: { halfWidth: 0.94, halfLength: 2.05 },
  spark_gt_turbo: { halfWidth: 0.92, halfLength: 1.98 },
  willys_v8: { halfWidth: 1.04, halfLength: 2.15 },
  banshee: { halfWidth: 1.05, halfLength: 2.35 },
  mazda_323_coupe: { halfWidth: 0.84, halfLength: 2.1 },
  renault_18_gtx: { halfWidth: 0.86, halfLength: 2.2 },
  chevrolet_sprint_turbo: { halfWidth: 0.78, halfLength: 1.8 },
  chevrolet_monza: { halfWidth: 0.85, halfLength: 2.18 },
  nissan_sentra_b13: { halfWidth: 0.83, halfLength: 2.15 },
  chevette_turbo: { halfWidth: 0.8, halfLength: 2.08 },
  renault_twingo: { halfWidth: 0.8, halfLength: 1.72 },
  yamaha_rx115: { halfWidth: 0.38, halfLength: 0.98 },
  yamaha_dt125: { halfWidth: 0.42, halfLength: 1.05 },
  taxi: { halfWidth: 0.95, halfLength: 2.15 },
  mio_bus: { halfWidth: 1.3, halfLength: 4.4 },
  chiva: { halfWidth: 1.25, halfLength: 3.8 },
  police: { halfWidth: 1.0, halfLength: 2.3 },
};

export function getVehicleDimensions(kind: VehicleKind): VehicleDimensions {
  return VEHICLE_DIMENSIONS[kind];
}

const PLAYER_BANSHEE_ACCENT = 0xffb800;
const POLICE_BODY_COLOR = 0xf4f7fb;
const POLICE_STRIPE_COLOR = 0x16a34a;

const TRAFFIC_TURN_RATE = 3.2;
const TRAFFIC_ACCEL_MPS2 = 12;
const TRAFFIC_ARRIVAL_RADIUS = 3.2;

const RACER_ACCEL_MPS2 = 22;
const RACER_TURN_RATE = 3.8;
const RACER_SUBWAYPOINT_ARRIVAL_RADIUS = 6.5;
const RACER_FINISH_DECEL_MPS2 = 14;

const POLICE_PATROL_SPEED_MPS = 9.5;
const POLICE_PATROL_HALF_SPAN = 18;
const POLICE_PURSUIT_SPEED_MPS = 31;
const POLICE_PURSUIT_ACCEL_MPS2 = 24;
const POLICE_PURSUIT_TURN_RATE = 3.5;

export function toVehicleSnapshot(vehicle: SimVehicle): VehicleSnapshot {
  return {
    id: vehicle.id,
    kind: vehicle.kind,
    role: vehicle.role,
    x: vehicle.x,
    y: vehicle.y,
    z: vehicle.z,
    heading: vehicle.heading,
    speedMps: vehicle.speedMps,
    speedKmh: Math.abs(vehicle.speedMps) * 3.6,
    steerAngle: vehicle.steerAngle,
    isDrifting: vehicle.isDrifting,
    isBoosting: vehicle.isBoosting,
    nitro: vehicle.nitro,
    sirenActive: vehicle.sirenActive,
    colorHex: vehicle.colorHex,
    accentHex: vehicle.accentHex,
    neonHex: vehicle.neonHex,
    airborneHeight: vehicle.airborneHeight,
    halfWidth: vehicle.halfWidth,
    halfLength: vehicle.halfLength,
    leanAngle: vehicle.leanAngle,
    wheelieAngle: vehicle.wheelieAngle,
    hasNpcDriver:
      vehicle.role !== 'player' &&
      !vehicle.isHijackedByPlayer &&
      (vehicle.role !== 'traffic' || vehicle.routeId !== null),
  };
}

function createVehicleRecord(params: {
  id: string;
  kind: VehicleKind;
  role: VehicleRole;
  x: number;
  z: number;
  heading: number;
  colorHex: number;
  accentHex?: number;
  neonHex?: number;
  routeId?: string | null;
  waypointIndex?: number;
  baseSpeedMps?: number;
  nitro?: number;
  map?: WorldMapConfig;
}): SimVehicle {
  const dims = VEHICLE_DIMENSIONS[params.kind];
  const map = params.map ?? KINO_MAP;
  return {
    id: params.id,
    kind: params.kind,
    role: params.role,
    x: params.x,
    y: sampleMapElevation(map, params.x, params.z),
    z: params.z,
    heading: normalizeAngle(params.heading),
    speedMps: 0,
    steerAngle: 0,
    isDrifting: false,
    isBoosting: false,
    nitro: params.nitro ?? 100,
    sirenActive: false,
    colorHex: params.colorHex,
    accentHex: params.accentHex,
    neonHex: params.neonHex,
    airborneHeight: 0,
    verticalVelocity: 0,
    halfWidth: dims.halfWidth,
    halfLength: dims.halfLength,
    leanAngle: 0,
    wheelieAngle: 0,
    routeId: params.routeId ?? null,
    waypointIndex: params.waypointIndex ?? 0,
    baseSpeedMps: params.baseSpeedMps ?? 0,
    patrolCenterX: params.x,
    patrolCenterZ: params.z,
    patrolAxisX: Math.sin(params.heading),
    patrolAxisZ: Math.cos(params.heading),
    patrolDirection: 1,
    isHijackedByPlayer: false,
    racerSubIndex: 0,
  };
}

export function createInitialVehicles(
  map: WorldMapConfig = KINO_MAP,
  options?: CreateInitialVehiclesOptions,
): SimVehicle[] {
  const vehicles: SimVehicle[] = [];
  const playerCarKind = options?.playerCarKind ?? DEFAULT_GARAGE_CONFIG.carKind;
  const playerPaintHex = options?.playerPaintHex ?? DEFAULT_GARAGE_CONFIG.paintHex;
  const playerNeonHex = options?.playerNeonHex ?? DEFAULT_GARAGE_CONFIG.neonHex;

  vehicles.push(
    createVehicleRecord({
      id: 'player_banshee',
      kind: playerCarKind,
      role: 'player',
      x: map.playerCarSpawn.x,
      z: map.playerCarSpawn.z,
      heading: map.playerCarSpawn.heading,
      colorHex: playerPaintHex,
      accentHex: PLAYER_BANSHEE_ACCENT,
      neonHex: playerNeonHex,
      nitro: 100,
      map,
    }),
  );

  if (options?.enableRivals) {
    vehicles.push(
      createVehicleRecord({
        id: 'rival_spark_gt',
        kind: 'spark_gt_turbo',
        role: 'racer',
        x: -7,
        z: 57,
        heading: Math.PI,
        colorHex: 0x00f0ff,
        accentHex: 0x111827,
        neonHex: 0xff2e93,
        waypointIndex: 0,
        baseSpeedMps: 26,
        nitro: 100,
        map,
      }),
      createVehicleRecord({
        id: 'rival_willys_v8',
        kind: 'willys_v8',
        role: 'racer',
        x: -1,
        z: 55,
        heading: Math.PI,
        colorHex: 0xf59e0b,
        accentHex: 0x1e293b,
        neonHex: 0x00e699,
        waypointIndex: 0,
        baseSpeedMps: 24.5,
        nitro: 100,
        map,
      }),
    );
  }

  for (const route of map.trafficRoutes) {
    const count = route.waypoints.length;
    if (count === 0) {
      continue;
    }

    const startIndices = [0, Math.floor(count / 2)];
    for (const [slot, rawStartIndex] of startIndices.entries()) {
      const startIndex = rawStartIndex % count;
      const nextIndex = (startIndex + 1) % count;
      const startPoint = route.waypoints[startIndex];
      const nextPoint = route.waypoints[nextIndex];
      if (!startPoint || !nextPoint) {
        continue;
      }
      const heading = Math.atan2(
        nextPoint.x - startPoint.x,
        nextPoint.z - startPoint.z,
      );

      const trafficVehicle = createVehicleRecord({
        id: `traffic_${route.id}_${slot}`,
        kind: route.vehicleKind,
        role: 'traffic',
        x: startPoint.x,
        z: startPoint.z,
        heading,
        colorHex: route.colorHex,
        accentHex: route.accentHex,
        routeId: route.id,
        waypointIndex: nextIndex,
        baseSpeedMps: route.speedMps,
        nitro: 0,
        map,
      });
      trafficVehicle.speedMps = route.speedMps * 0.7;
      vehicles.push(trafficVehicle);
    }
  }

  for (const parked of map.parkedVehicles ?? []) {
    vehicles.push(
      createVehicleRecord({
        id: parked.id,
        kind: parked.vehicleKind,
        role: 'traffic',
        x: parked.x,
        z: parked.z,
        heading: parked.heading,
        colorHex: parked.colorHex,
        accentHex: parked.accentHex,
        nitro: 100,
        map,
      }),
    );
  }

  for (const [i, spawn] of map.policeSpawns.entries()) {
    vehicles.push(
      createVehicleRecord({
        id: `police_${i}`,
        kind: 'police',
        role: 'police',
        x: spawn.x,
        z: spawn.z,
        heading: spawn.heading,
        colorHex: POLICE_BODY_COLOR,
        accentHex: POLICE_STRIPE_COLOR,
        baseSpeedMps: POLICE_PURSUIT_SPEED_MPS,
        nitro: 100,
        map,
      }),
    );
  }

  return vehicles;
}

function getBridgeCenterZ(bridge: BridgeSpan): number {
  if (bridge.id === 'puente_ermita') {
    return -24;
  }
  return (bridge.minZ + bridge.maxZ) * 0.5;
}

function computePolicePursuitGoal(
  police: SimVehicle,
  targetX: number,
  targetZ: number,
  map: WorldMapConfig,
): Vec2 {
  if (map.hasRiver === false) {
    const dist = Math.hypot(targetX - police.x, targetZ - police.z);
    if (dist > 18) {
      const route = computeGpsRoute({ x: police.x, z: police.z }, { x: targetX, z: targetZ }, map);
      const nextPt = route.find((p) => Math.hypot(p.x - police.x, p.z - police.z) > 6);
      if (nextPt) {
        return nextPt;
      }
    }
    return { x: targetX, z: targetZ };
  }
  const { river } = map;
  const riverMidX = (river.minX + river.maxX) * 0.5;
  const needsEastCrossing = police.x < riverMidX && targetX > river.maxX;
  const needsWestCrossing = police.x > riverMidX && targetX < river.minX;

  if (!needsEastCrossing && !needsWestCrossing) {
    return { x: targetX, z: targetZ };
  }

  if (river.bridges.length === 0) {
    return { x: targetX, z: targetZ };
  }

  let bestBridge: BridgeSpan | undefined;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const bridge of river.bridges) {
    const bridgeZ = getBridgeCenterZ(bridge);
    const score =
      Math.abs(police.z - bridgeZ) + Math.abs(targetZ - bridgeZ) * 0.4;
    if (score < bestScore) {
      bestScore = score;
      bestBridge = bridge;
    }
  }

  if (!bestBridge) {
    return { x: targetX, z: targetZ };
  }

  const bridgeZ = getBridgeCenterZ(bestBridge);
  if (Math.abs(police.z - bridgeZ) > 6) {
    const approachX = needsEastCrossing ? river.minX - 6 : river.maxX + 6;
    return { x: approachX, z: bridgeZ };
  }

  const exitX = needsEastCrossing ? river.maxX + 8 : river.minX - 8;
  return { x: exitX, z: bridgeZ };
}

function steerAroundObstacles(
  vehicle: SimVehicle,
  desiredHeading: number,
  collisionRadius: number,
  map: WorldMapConfig,
): number {
  const probeDist = 5.5;
  const aheadX = vehicle.x + Math.sin(desiredHeading) * probeDist;
  const aheadZ = vehicle.z + Math.cos(desiredHeading) * probeDist;
  const directCheck = resolveCircleWorldCollision(
    aheadX,
    aheadZ,
    collisionRadius,
    map,
  );
  if (!directCheck.collided) {
    return desiredHeading;
  }

  const feelerOffset = 0.65;
  const leftHeading = normalizeAngle(desiredHeading + feelerOffset);
  const rightHeading = normalizeAngle(desiredHeading - feelerOffset);

  const leftCheck = resolveCircleWorldCollision(
    vehicle.x + Math.sin(leftHeading) * probeDist,
    vehicle.z + Math.cos(leftHeading) * probeDist,
    collisionRadius,
    map,
  );
  const rightCheck = resolveCircleWorldCollision(
    vehicle.x + Math.sin(rightHeading) * probeDist,
    vehicle.z + Math.cos(rightHeading) * probeDist,
    collisionRadius,
    map,
  );

  if (!leftCheck.collided && rightCheck.collided) {
    return leftHeading;
  }
  if (!rightCheck.collided && leftCheck.collided) {
    return rightHeading;
  }

  const leftClear = leftCheck.impactStrength <= rightCheck.impactStrength;
  return leftClear ? leftHeading : rightHeading;
}

function advanceAiVehicle(
  vehicle: SimVehicle,
  goalX: number,
  goalZ: number,
  desiredSpeedMps: number,
  accelMps2: number,
  turnRate: number,
  avoidObstacles: boolean,
  dt: number,
  map: WorldMapConfig,
): void {
  const collisionRadius = Math.max(vehicle.halfWidth, 1.25);
  const dx = goalX - vehicle.x;
  const dz = goalZ - vehicle.z;
  const rawHeading = Math.atan2(dx, dz);
  const targetHeading = avoidObstacles
    ? steerAroundObstacles(vehicle, rawHeading, collisionRadius, map)
    : rawHeading;

  const headingDiff = normalizeAngle(targetHeading - vehicle.heading);
  const maxTurn = turnRate * dt;
  const turnStep = clamp(headingDiff, -maxTurn, maxTurn);
  vehicle.heading = normalizeAngle(vehicle.heading + turnStep);
  vehicle.steerAngle = clamp(headingDiff * 0.7, -0.45, 0.45);

  const cornerSlowdown = Math.abs(headingDiff) > 0.75 ? 0.65 : 1.0;
  const targetSpeed = desiredSpeedMps * cornerSlowdown;
  const speedDelta = targetSpeed - vehicle.speedMps;
  const maxSpeedChange = accelMps2 * dt;
  vehicle.speedMps += clamp(speedDelta, -maxSpeedChange, maxSpeedChange);

  const nextX = vehicle.x + Math.sin(vehicle.heading) * vehicle.speedMps * dt;
  const nextZ = vehicle.z + Math.cos(vehicle.heading) * vehicle.speedMps * dt;
  const collision = resolveCircleWorldCollision(
    nextX,
    nextZ,
    collisionRadius,
    map,
  );

  vehicle.x = collision.x;
  vehicle.z = collision.z;
  vehicle.y = sampleMapElevation(map, collision.x, collision.z);
  if (collision.collided) {
    vehicle.speedMps *= 0.65;
  }
}

export function stepTrafficVehicle(
  vehicle: SimVehicle,
  route: TrafficRoute,
  dt: number,
  map: WorldMapConfig = KINO_MAP,
): void {
  const safeDt = clamp(dt, 0, 0.1);
  if (safeDt <= 0 || vehicle.isHijackedByPlayer || route.waypoints.length === 0) {
    return;
  }

  let target = route.waypoints[vehicle.waypointIndex % route.waypoints.length];
  if (!target) {
    return;
  }
  if (
    Math.hypot(target.x - vehicle.x, target.z - vehicle.z) <
    TRAFFIC_ARRIVAL_RADIUS
  ) {
    vehicle.waypointIndex = (vehicle.waypointIndex + 1) % route.waypoints.length;
    target = route.waypoints[vehicle.waypointIndex];
    if (!target) {
      return;
    }
  }

  vehicle.isDrifting = false;
  vehicle.isBoosting = false;
  vehicle.sirenActive = false;

  advanceAiVehicle(
    vehicle,
    target.x,
    target.z,
    route.speedMps,
    TRAFFIC_ACCEL_MPS2,
    TRAFFIC_TURN_RATE,
    true,
    safeDt,
    map,
  );
}

export function stepPoliceVehicle(
  police: SimVehicle,
  targetX: number,
  targetZ: number,
  active: boolean,
  dt: number,
  map: WorldMapConfig = KINO_MAP,
): void {
  const safeDt = clamp(dt, 0, 0.1);
  if (police.isHijackedByPlayer) {
    police.sirenActive = false;
    return;
  }
  police.sirenActive = active;
  police.isDrifting = false;
  police.isBoosting = false;

  if (safeDt <= 0) {
    return;
  }

  if (!active) {
    const goalX =
      police.patrolCenterX +
      police.patrolAxisX * POLICE_PATROL_HALF_SPAN * police.patrolDirection;
    const goalZ =
      police.patrolCenterZ +
      police.patrolAxisZ * POLICE_PATROL_HALF_SPAN * police.patrolDirection;

    if (Math.hypot(goalX - police.x, goalZ - police.z) < 3.0) {
      police.patrolDirection = police.patrolDirection === 1 ? -1 : 1;
    }

    const updatedGoalX =
      police.patrolCenterX +
      police.patrolAxisX * POLICE_PATROL_HALF_SPAN * police.patrolDirection;
    const updatedGoalZ =
      police.patrolCenterZ +
      police.patrolAxisZ * POLICE_PATROL_HALF_SPAN * police.patrolDirection;

    advanceAiVehicle(
      police,
      updatedGoalX,
      updatedGoalZ,
      POLICE_PATROL_SPEED_MPS,
      TRAFFIC_ACCEL_MPS2,
      TRAFFIC_TURN_RATE,
      true,
      safeDt,
      map,
    );
    return;
  }

  const goal = computePolicePursuitGoal(police, targetX, targetZ, map);
  const distToPlayer = Math.hypot(targetX - police.x, targetZ - police.z);
  let pursuitSpeed = police.baseSpeedMps || POLICE_PURSUIT_SPEED_MPS;
  if (distToPlayer < 3.0) {
    pursuitSpeed = 0;
  } else if (distToPlayer < 5.0) {
    pursuitSpeed = 5.5;
  } else if (distToPlayer < 12) {
    pursuitSpeed = 19;
  }

  advanceAiVehicle(
    police,
    goal.x,
    goal.z,
    pursuitSpeed,
    POLICE_PURSUIT_ACCEL_MPS2,
    POLICE_PURSUIT_TURN_RATE,
    true,
    safeDt,
    map,
  );
}

export function stepRacerVehicle(
  racer: SimVehicle,
  checkpoints: readonly MissionWaypoint[],
  dt: number,
  map: WorldMapConfig = KINO_MAP,
): void {
  const safeDt = clamp(dt, 0, 0.1);
  if (safeDt <= 0 || racer.isHijackedByPlayer || checkpoints.length === 0) {
    return;
  }

  racer.sirenActive = false;

  if (racer.waypointIndex >= checkpoints.length) {
    racer.isDrifting = false;
    racer.isBoosting = false;
    const decel = RACER_FINISH_DECEL_MPS2 * safeDt;
    racer.speedMps =
      Math.abs(racer.speedMps) <= decel
        ? 0
        : racer.speedMps - Math.sign(racer.speedMps) * decel;
    if (Math.abs(racer.speedMps) > 0.05) {
      const nextX = racer.x + Math.sin(racer.heading) * racer.speedMps * safeDt;
      const nextZ = racer.z + Math.cos(racer.heading) * racer.speedMps * safeDt;
      const col = resolveCircleWorldCollision(
        nextX,
        nextZ,
        Math.max(racer.halfWidth, 1.25),
        map,
      );
      racer.x = col.x;
      racer.z = col.z;
      racer.y = sampleMapElevation(map, col.x, col.z);
    }
    return;
  }

  let checkpoint = checkpoints[racer.waypointIndex];
  if (!checkpoint) {
    return;
  }

  const arrivalRadius = Math.max(checkpoint.radius * 0.75, 8);
  if (Math.hypot(checkpoint.x - racer.x, checkpoint.z - racer.z) <= arrivalRadius) {
    racer.waypointIndex += 1;
    racer.racerSubWaypoints = undefined;
    racer.racerSubIndex = 0;
    if (racer.waypointIndex >= checkpoints.length) {
      racer.racerFinished = true;
      return;
    }
    checkpoint = checkpoints[racer.waypointIndex];
    if (!checkpoint) {
      return;
    }
  }

  if (!racer.racerSubWaypoints || racer.racerSubWaypoints.length === 0) {
    const route = computeGpsRoute(
      { x: racer.x, z: racer.z },
      { x: checkpoint.x, z: checkpoint.z },
      map,
    );
    racer.racerSubWaypoints =
      route.length > 1 ? route.slice(1) : [{ x: checkpoint.x, z: checkpoint.z }];
    racer.racerSubIndex = 0;
  }

  while (
    racer.racerSubIndex < racer.racerSubWaypoints.length - 1 &&
    Math.hypot(
      (racer.racerSubWaypoints[racer.racerSubIndex]?.x ?? checkpoint.x) - racer.x,
      (racer.racerSubWaypoints[racer.racerSubIndex]?.z ?? checkpoint.z) - racer.z,
    ) <= RACER_SUBWAYPOINT_ARRIVAL_RADIUS
  ) {
    racer.racerSubIndex += 1;
  }

  const goal =
    racer.racerSubWaypoints[racer.racerSubIndex] ?? {
      x: checkpoint.x,
      z: checkpoint.z,
    };

  const targetAngle = Math.atan2(goal.x - racer.x, goal.z - racer.z);
  const headingDiff = Math.abs(normalizeAngle(targetAngle - racer.heading));
  const isCornering = headingDiff > 0.65;
  racer.isDrifting = isCornering && Math.abs(racer.speedMps) > 12;
  racer.isBoosting = !isCornering && racer.speedMps > racer.baseSpeedMps * 0.85;

  advanceAiVehicle(
    racer,
    goal.x,
    goal.z,
    racer.baseSpeedMps || 26,
    RACER_ACCEL_MPS2,
    RACER_TURN_RATE,
    true,
    safeDt,
    map,
  );
}

interface PedestrianCorridorDef {
  readonly id: string;
  readonly startX: number;
  readonly startZ: number;
  readonly endX: number;
  readonly endZ: number;
  readonly initialFraction: number;
  readonly walkSpeedMps: number;
}

const PEDESTRIAN_COLLISION_RADIUS = 0.45;
const PEDESTRIAN_THREAT_SPEED_MPS = 8.0;
const PEDESTRIAN_THREAT_RADIUS_METERS = 9.5;
const PEDESTRIAN_HORN_SCARE_RADIUS_METERS = 18;
const PEDESTRIAN_HORN_FLEE_DURATION_SECONDS = 3.6;
const PEDESTRIAN_FLEE_SPEED_MPS = 4.6;
const PEDESTRIAN_FLEE_DURATION_SECONDS = 2.5;
const PEDESTRIAN_WAYPOINT_RADIUS = 1.1;
const PEDESTRIAN_PLAYER_AVOID_RADIUS = 1.25;

const SHIRT_PALETTE: readonly number[] = [
  0xff5e7e, // hibiscus coral
  0xffb800, // mango gold
  0x00d2d3, // tropical turquoise
  0xf8fafc, // crisp Sonoran linen
  0xe63946, // salsa red
  0x10b981, // palm emerald
  0xf97316, // sunset tangerine
  0x9b5de5, // vice violet
  0xff2e93, // neon pink
];

const PANTS_PALETTE: readonly number[] = [
  0x1e3a5f, // denim navy
  0x2b2d42, // charcoal
  0xd4a373, // khaki linen
  0x334155, // slate indigo
  0x3d2c2e, // espresso
  0x1d4e56, // deep teal
];

/**
 * Safe sidewalk patrol corridors across Bahía de Kino (Kino Viejo, Malecón, Plaza Eusebio Kino,
 * Av. Mar de Cortés, and Blvr. Océano Pacífico), outside building colliders and sea water.
 */
const PEDESTRIAN_CORRIDORS: readonly PedestrianCorridorDef[] = [
  // Muelle Bahía de Kino & Waterfront Plaza (right around player spawn -167, 530)
  { id: 'ped_muelle_0', startX: -195, startZ: 515, endX: -135, endZ: 555, initialFraction: 0.25, walkSpeedMps: 1.45 },
  { id: 'ped_muelle_1', startX: -180, startZ: 505, endX: -145, endZ: 540, initialFraction: 0.65, walkSpeedMps: 1.5 },
  { id: 'ped_muelle_2', startX: -210, startZ: 495, endX: -155, endZ: 530, initialFraction: 0.4, walkSpeedMps: 1.4 },
  { id: 'ped_muelle_3', startX: -165, startZ: 545, endX: -120, endZ: 575, initialFraction: 0.5, walkSpeedMps: 1.55 },
  { id: 'ped_muelle_4', startX: -230, startZ: 460, endX: -170, endZ: 510, initialFraction: 0.3, walkSpeedMps: 1.5 },
  { id: 'ped_muelle_5', startX: -140, startZ: 515, endX: -95, endZ: 480, initialFraction: 0.6, walkSpeedMps: 1.45 },
  // Plaza Municipal Eusebio Kino (-11, 130) & Centro
  { id: 'ped_plaza_0', startX: -45, startZ: 105, endX: 25, endZ: 105, initialFraction: 0.3, walkSpeedMps: 1.45 },
  { id: 'ped_plaza_1', startX: -45, startZ: 155, endX: 25, endZ: 155, initialFraction: 0.7, walkSpeedMps: 1.5 },
  { id: 'ped_plaza_2', startX: -45, startZ: 105, endX: -45, endZ: 155, initialFraction: 0.5, walkSpeedMps: 1.4 },
  { id: 'ped_plaza_3', startX: 25, startZ: 105, endX: 25, endZ: 155, initialFraction: 0.4, walkSpeedMps: 1.55 },
  { id: 'ped_centro_0', startX: -110, startZ: 240, endX: -20, endZ: 170, initialFraction: 0.35, walkSpeedMps: 1.5 },
  { id: 'ped_centro_1', startX: -130, startZ: 320, endX: -60, endZ: 260, initialFraction: 0.6, walkSpeedMps: 1.55 },
  { id: 'ped_centro_2', startX: 40, startZ: 210, endX: 120, endZ: 280, initialFraction: 0.45, walkSpeedMps: 1.5 },
  { id: 'ped_centro_3', startX: -60, startZ: 60, endX: 40, endZ: 40, initialFraction: 0.55, walkSpeedMps: 1.45 },
  // Av. Mar de Cortés / Carr. 100 & Artesanos (Aroma y Caffe Kino)
  { id: 'ped_cortes_0', startX: -490, startZ: -315, endX: -360, endZ: -315, initialFraction: 0.25, walkSpeedMps: 1.55 },
  { id: 'ped_cortes_1', startX: -470, startZ: -332, endX: -330, endZ: -332, initialFraction: 0.65, walkSpeedMps: 1.6 },
  { id: 'ped_cortes_2', startX: -260, startZ: -315, endX: -120, endZ: -315, initialFraction: 0.4, walkSpeedMps: 1.55 },
  { id: 'ped_cortes_3', startX: -80, startZ: -315, endX: 80, endZ: -315, initialFraction: 0.5, walkSpeedMps: 1.5 },
  { id: 'ped_artesanos_0', startX: -180, startZ: -120, endX: -60, endZ: -40, initialFraction: 0.35, walkSpeedMps: 1.5 },
  { id: 'ped_artesanos_1', startX: 60, startZ: -110, endX: 190, endZ: -30, initialFraction: 0.6, walkSpeedMps: 1.55 },
  // Alcatraz (Luigi's Pizza & Rest. Brisa del Mar)
  { id: 'ped_alcatraz_0', startX: -545, startZ: -85, endX: -460, endZ: -135, initialFraction: 0.4, walkSpeedMps: 1.5 },
  { id: 'ped_alcatraz_1', startX: -690, startZ: 215, endX: -600, endZ: 265, initialFraction: 0.55, walkSpeedMps: 1.45 },
  { id: 'ped_alcatraz_2', startX: -440, startZ: 80, endX: -340, endZ: 150, initialFraction: 0.3, walkSpeedMps: 1.55 },
  { id: 'ped_alcatraz_3', startX: -360, startZ: 260, endX: -260, endZ: 340, initialFraction: 0.7, walkSpeedMps: 1.5 },
  // Colisio & Blvr. Océano Pacífico (Campo de Beisbol / Futbol)
  { id: 'ped_colisio_0', startX: -320, startZ: -400, endX: -210, endZ: -450, initialFraction: 0.45, walkSpeedMps: 1.6 },
  { id: 'ped_colisio_1', startX: -430, startZ: -440, endX: -350, endZ: -380, initialFraction: 0.6, walkSpeedMps: 1.55 },
  { id: 'ped_colisio_2', startX: -160, startZ: -490, endX: -40, endZ: -420, initialFraction: 0.35, walkSpeedMps: 1.5 },
  // Las Fuentes & La Cruz
  { id: 'ped_fuentes_0', startX: 640, startZ: -120, endX: 760, endZ: -40, initialFraction: 0.5, walkSpeedMps: 1.5 },
  { id: 'ped_fuentes_1', startX: 700, startZ: 60, endX: 820, endZ: 140, initialFraction: 0.4, walkSpeedMps: 1.55 },
  { id: 'ped_lacruz_0', startX: 120, startZ: 560, endX: 240, endZ: 640, initialFraction: 0.55, walkSpeedMps: 1.45 },
  { id: 'ped_lacruz_1', startX: 520, startZ: 1020, endX: 620, endZ: 1080, initialFraction: 0.35, walkSpeedMps: 1.5 },
  // Kino Nuevo (Playa Hotel)
  { id: 'ped_kinonuevo_0', startX: -1360, startZ: -410, endX: -1280, endZ: -450, initialFraction: 0.5, walkSpeedMps: 1.45 },
  // Extra dense street life around Billares Brenda, Restaurant Dorita, Centro & Artesanos
  { id: 'ped_billares_0', startX: -175, startZ: 295, endX: -120, endZ: 335, initialFraction: 0.3, walkSpeedMps: 1.45 },
  { id: 'ped_billares_1', startX: -160, startZ: 340, endX: -110, endZ: 290, initialFraction: 0.7, walkSpeedMps: 1.5 },
  { id: 'ped_dorita_0', startX: -90, startZ: 170, endX: -20, endZ: 210, initialFraction: 0.4, walkSpeedMps: 1.5 },
  { id: 'ped_dorita_1', startX: -75, startZ: 225, endX: -10, endZ: 185, initialFraction: 0.6, walkSpeedMps: 1.45 },
  { id: 'ped_centro_4', startX: -180, startZ: 420, endX: -100, endZ: 360, initialFraction: 0.45, walkSpeedMps: 1.5 },
  { id: 'ped_centro_5', startX: -40, startZ: 300, endX: 40, endZ: 360, initialFraction: 0.55, walkSpeedMps: 1.55 },
  { id: 'ped_centro_6', startX: 80, startZ: 120, endX: 170, endZ: 180, initialFraction: 0.35, walkSpeedMps: 1.5 },
  { id: 'ped_centro_7', startX: -120, startZ: 140, endX: -40, endZ: 80, initialFraction: 0.65, walkSpeedMps: 1.45 },
  { id: 'ped_artesanos_2', startX: -320, startZ: -210, endX: -210, endZ: -150, initialFraction: 0.4, walkSpeedMps: 1.5 },
  { id: 'ped_artesanos_3', startX: -140, startZ: -240, endX: -30, endZ: -180, initialFraction: 0.6, walkSpeedMps: 1.55 },
  { id: 'ped_artesanos_4', startX: 120, startZ: -220, endX: 240, endZ: -150, initialFraction: 0.3, walkSpeedMps: 1.5 },
  { id: 'ped_alcatraz_4', startX: -580, startZ: 20, endX: -480, endZ: 90, initialFraction: 0.5, walkSpeedMps: 1.45 },
  { id: 'ped_alcatraz_5', startX: -460, startZ: 190, endX: -350, endZ: 250, initialFraction: 0.4, walkSpeedMps: 1.5 },
  { id: 'ped_colisio_3', startX: -520, startZ: -540, endX: -400, endZ: -480, initialFraction: 0.55, walkSpeedMps: 1.55 },
  { id: 'ped_colisio_4', startX: -260, startZ: -540, endX: -140, endZ: -490, initialFraction: 0.35, walkSpeedMps: 1.5 },
  { id: 'ped_fuentes_2', startX: 560, startZ: -220, endX: 680, endZ: -150, initialFraction: 0.5, walkSpeedMps: 1.5 },
  { id: 'ped_fuentes_3', startX: 740, startZ: -20, endX: 860, endZ: 60, initialFraction: 0.6, walkSpeedMps: 1.55 },
  { id: 'ped_lacruz_2', startX: 260, startZ: 720, endX: 380, endZ: 820, initialFraction: 0.4, walkSpeedMps: 1.45 },
  // Costa Agrícola: Carretera 100, cotton corridor and Calle 12 station
  { id: 'ped_costa_0', startX: 1350, startZ: 780, endX: 1650, endZ: 780, initialFraction: 0.3, walkSpeedMps: 1.5 },
  { id: 'ped_costa_1', startX: 1900, startZ: 760, endX: 2150, endZ: 760, initialFraction: 0.6, walkSpeedMps: 1.55 },
  { id: 'ped_costa_2', startX: 2450, startZ: 780, endX: 2700, endZ: 780, initialFraction: 0.4, walkSpeedMps: 1.5 },
  { id: 'ped_calle12_0', startX: 2160, startZ: 585, endX: 2260, endZ: 585, initialFraction: 0.5, walkSpeedMps: 1.45 },
  { id: 'ped_calle12_1', startX: 2170, startZ: 620, endX: 2240, endZ: 620, initialFraction: 0.2, walkSpeedMps: 1.5 },
  // Hermosillo: Estación Central, avenidas and Plaza Zaragoza
  { id: 'ped_estacion_0', startX: 3000, startZ: 575, endX: 3080, endZ: 575, initialFraction: 0.4, walkSpeedMps: 1.5 },
  { id: 'ped_estacion_1', startX: 3010, startZ: 645, endX: 3090, endZ: 665, initialFraction: 0.6, walkSpeedMps: 1.45 },
  { id: 'ped_hermosillo_0', startX: 3420, startZ: 760, endX: 3580, endZ: 760, initialFraction: 0.3, walkSpeedMps: 1.5 },
  { id: 'ped_hermosillo_1', startX: 3420, startZ: 840, endX: 3580, endZ: 840, initialFraction: 0.7, walkSpeedMps: 1.55 },
  { id: 'ped_hermosillo_2', startX: 3440, startZ: 745, endX: 3440, endZ: 865, initialFraction: 0.5, walkSpeedMps: 1.45 },
  { id: 'ped_hermosillo_3', startX: 3560, startZ: 745, endX: 3560, endZ: 865, initialFraction: 0.4, walkSpeedMps: 1.5 },
  { id: 'ped_hermosillo_4', startX: 3300, startZ: 390, endX: 3300, endZ: 1210, initialFraction: 0.55, walkSpeedMps: 1.5 },
  { id: 'ped_hermosillo_5', startX: 3700, startZ: 390, endX: 3700, endZ: 1210, initialFraction: 0.35, walkSpeedMps: 1.55 },
];

export function toPedestrianSnapshot(ped: SimPedestrian): PedestrianSnapshot {
  return {
    id: ped.id,
    x: ped.x,
    y: ped.y,
    z: ped.z,
    heading: ped.heading,
    speedMps: ped.speedMps,
    fleeing: ped.fleeing,
    shirtColorHex: ped.shirtColorHex,
    pantsColorHex: ped.pantsColorHex,
  };
}

export function createInitialPedestrians(
  map: WorldMapConfig = KINO_MAP,
): SimPedestrian[] {
  const corridors = PEDESTRIAN_CORRIDORS;
  return corridors.map((corridor, index) => {
    const rawX =
      corridor.startX + (corridor.endX - corridor.startX) * corridor.initialFraction;
    const rawZ =
      corridor.startZ + (corridor.endZ - corridor.startZ) * corridor.initialFraction;
    const safePos = resolveCircleWorldCollision(
      rawX,
      rawZ,
      PEDESTRIAN_COLLISION_RADIUS,
      map,
    );
    const patrolTargetEnd = index % 2 === 0;
    const targetX = patrolTargetEnd ? corridor.endX : corridor.startX;
    const targetZ = patrolTargetEnd ? corridor.endZ : corridor.startZ;
    const heading = normalizeAngle(
      Math.atan2(targetX - safePos.x, targetZ - safePos.z),
    );
    const shirtColorHex =
      SHIRT_PALETTE[index % SHIRT_PALETTE.length] ?? 0xff5e7e;
    const pantsColorHex =
      PANTS_PALETTE[index % PANTS_PALETTE.length] ?? 0x1e3a5f;

    return {
      id: corridor.id,
      x: safePos.x,
      y: sampleMapElevation(map, safePos.x, safePos.z),
      z: safePos.z,
      heading,
      speedMps: corridor.walkSpeedMps,
      fleeing: false,
      fleeTimerSeconds: 0,
      fleeHeading: heading,
      shirtColorHex,
      pantsColorHex,
      patrolStartX: corridor.startX,
      patrolStartZ: corridor.startZ,
      patrolEndX: corridor.endX,
      patrolEndZ: corridor.endZ,
      patrolTargetEnd,
      walkSpeedMps: corridor.walkSpeedMps,
    };
  });
}

function findNearestThreatVehicle(
  ped: SimPedestrian,
  vehicles: readonly SimVehicle[],
): SimVehicle | null {
  let closest: SimVehicle | null = null;
  let closestDistSq =
    PEDESTRIAN_THREAT_RADIUS_METERS * PEDESTRIAN_THREAT_RADIUS_METERS;

  for (const vehicle of vehicles) {
    if (Math.abs(vehicle.speedMps) <= PEDESTRIAN_THREAT_SPEED_MPS) {
      continue;
    }
    const dx = ped.x - vehicle.x;
    const dz = ped.z - vehicle.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < closestDistSq) {
      closestDistSq = distSq;
      closest = vehicle;
    }
  }
  return closest;
}

function computeLateralEscapeHeading(
  ped: SimPedestrian,
  threat: SimVehicle,
): number {
  const dx = ped.x - threat.x;
  const dz = ped.z - threat.z;
  const dist = Math.hypot(dx, dz);
  const awayX = dist > 1e-4 ? dx / dist : 1;
  const awayZ = dist > 1e-4 ? dz / dist : 0;

  const rightX = -Math.cos(threat.heading);
  const rightZ = Math.sin(threat.heading);
  const sideSign = dx * rightX + dz * rightZ >= 0 ? 1 : -1;

  const escapeX = rightX * sideSign * 0.65 + awayX * 0.35;
  const escapeZ = rightZ * sideSign * 0.65 + awayZ * 0.35;
  return normalizeAngle(Math.atan2(escapeX, escapeZ));
}

export function stepPedestrians(
  pedestrians: SimPedestrian[],
  vehicles: readonly SimVehicle[],
  playerX: number,
  playerZ: number,
  dt: number,
  map: WorldMapConfig = KINO_MAP,
  hornPressed = false,
): void {
  const safeDt = clamp(dt, 0, 0.1);
  if (safeDt <= 0) {
    return;
  }

  const hornRadiusSq =
    PEDESTRIAN_HORN_SCARE_RADIUS_METERS * PEDESTRIAN_HORN_SCARE_RADIUS_METERS;

  for (const ped of pedestrians) {
    if (hornPressed) {
      const dxHorn = ped.x - playerX;
      const dzHorn = ped.z - playerZ;
      if (dxHorn * dxHorn + dzHorn * dzHorn <= hornRadiusSq) {
        ped.fleeing = true;
        ped.fleeTimerSeconds = Math.max(
          ped.fleeTimerSeconds,
          PEDESTRIAN_HORN_FLEE_DURATION_SECONDS + safeDt,
        );
        const dist = Math.hypot(dxHorn, dzHorn);
        ped.fleeHeading =
          dist > 1e-4
            ? normalizeAngle(Math.atan2(dxHorn, dzHorn))
            : normalizeAngle(ped.heading + Math.PI);
      }
    }

    const threat = findNearestThreatVehicle(ped, vehicles);
    if (threat) {
      ped.fleeing = true;
      ped.fleeTimerSeconds = Math.max(
        ped.fleeTimerSeconds,
        PEDESTRIAN_FLEE_DURATION_SECONDS,
      );
      ped.fleeHeading = computeLateralEscapeHeading(ped, threat);
    }

    if (ped.fleeing) {
      ped.fleeTimerSeconds = Math.max(0, ped.fleeTimerSeconds - safeDt);
      ped.heading = ped.fleeHeading;
      ped.speedMps = PEDESTRIAN_FLEE_SPEED_MPS;

      const nextX = ped.x + Math.sin(ped.heading) * ped.speedMps * safeDt;
      const nextZ = ped.z + Math.cos(ped.heading) * ped.speedMps * safeDt;
      const col = resolveCircleWorldCollision(
        nextX,
        nextZ,
        PEDESTRIAN_COLLISION_RADIUS,
        map,
      );
      ped.x = col.x;
      ped.z = col.z;
      ped.y = sampleMapElevation(map, col.x, col.z);

      if (col.collided) {
        ped.fleeHeading = normalizeAngle(ped.fleeHeading + Math.PI * 0.5);
      }
      if (ped.fleeTimerSeconds <= 0 && !threat) {
        ped.fleeing = false;
        ped.speedMps = ped.walkSpeedMps;
      }
      continue;
    }

    let targetX = ped.patrolTargetEnd ? ped.patrolEndX : ped.patrolStartX;
    let targetZ = ped.patrolTargetEnd ? ped.patrolEndZ : ped.patrolStartZ;
    if (
      Math.hypot(targetX - ped.x, targetZ - ped.z) < PEDESTRIAN_WAYPOINT_RADIUS
    ) {
      ped.patrolTargetEnd = !ped.patrolTargetEnd;
      targetX = ped.patrolTargetEnd ? ped.patrolEndX : ped.patrolStartX;
      targetZ = ped.patrolTargetEnd ? ped.patrolEndZ : ped.patrolStartZ;
    }

    let walkHeading = normalizeAngle(
      Math.atan2(targetX - ped.x, targetZ - ped.z),
    );
    const dxPlayer = ped.x - playerX;
    const dzPlayer = ped.z - playerZ;
    if (
      dxPlayer * dxPlayer + dzPlayer * dzPlayer <
      PEDESTRIAN_PLAYER_AVOID_RADIUS * PEDESTRIAN_PLAYER_AVOID_RADIUS
    ) {
      const awayPlayer = Math.atan2(dxPlayer, dzPlayer);
      const diff = normalizeAngle(awayPlayer - walkHeading);
      walkHeading = normalizeAngle(walkHeading + clamp(diff, -0.35, 0.35));
    }

    ped.heading = walkHeading;
    ped.speedMps = ped.walkSpeedMps;

    const nextX = ped.x + Math.sin(ped.heading) * ped.speedMps * safeDt;
    const nextZ = ped.z + Math.cos(ped.heading) * ped.speedMps * safeDt;
    const col = resolveCircleWorldCollision(
      nextX,
      nextZ,
      PEDESTRIAN_COLLISION_RADIUS,
      map,
    );
    ped.x = col.x;
    ped.z = col.z;
    ped.y = sampleMapElevation(map, col.x, col.z);
  }
}
