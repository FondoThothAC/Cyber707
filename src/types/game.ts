/**
 * Shared immutable domain contracts for KINO VICE (Bahía de Kino & Hillo, Sonora).
 * Zero external dependencies so simulation, missions, world, audio, and UI stay cleanly decoupled.
 */

export type GameMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'mission_passed'
  | 'busted'
  | 'victory';

export type MissionId =
  | 'sd_m01_tutorial'
  | 's1_m01_muelle'
  | 's1_m02_corredor'
  | 's1_m03_mina'
  | 'free_roam';

export type RadioStationId = 'radio_kino' | 'voz_hillo' | 'kino_fm' | 'off';

export type CameraMode = 'chase' | 'cinematic' | 'hood' | 'victory_orbit';

/** Classic fast street cars of the Kino fleet. */
export type ClassicCarKind =
  | 'mazda_323_coupe'
  | 'renault_18_gtx'
  | 'chevrolet_sprint_turbo'
  | 'chevrolet_monza'
  | 'nissan_sentra_b13'
  | 'chevette_turbo'
  | 'renault_twingo';

/** Playable two-wheelers ("motos"), common on Sonoran streets. */
export type MotorcycleKind = 'yamaha_rx115' | 'yamaha_dt125';

export type PlayerCarKind =
  | 'renault4_turbo'
  | 'spark_gt_turbo'
  | 'willys_v8'
  | 'banshee'
  | ClassicCarKind
  | MotorcycleKind;

export type VehicleKind =
  | 'horse'
  | PlayerCarKind
  | 'taxi'
  | 'mio_bus'
  | 'chiva'
  | 'police';

export type VehicleRole = 'player' | 'traffic' | 'police' | 'racer';

export type CharacterAvatarId = 'tomas' | 'rosa';

export type OutfitId =
  | 'norteno'
  | 'marinero'
  | 'minero'
  | 'vaquero'
  | 'dominguero'
  | 'cantinero'
  | 'mariachi'
  | 'traje_blanco';

export type TrafficLightPhase =
  | 'ns_green'
  | 'ns_yellow'
  | 'ew_green'
  | 'ew_yellow';

export interface GarageConfig {
  readonly carKind: PlayerCarKind;
  readonly paintHex: number;
  readonly neonHex: number;
  readonly avatar: CharacterAvatarId;
  readonly outfit: OutfitId;
}

export interface StuntJumpDef {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly length: number;
  readonly width: number;
  readonly minSpeedMps: number;
  readonly launchVy: number;
  readonly rewardCop: number;
}

export interface PayNSprayZone {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly heading: number;
}

export interface RoadblockZone {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly halfWidth: number;
}

export type PlayerMode = 'on_foot' | 'driving';

export type WantedLevel = 0 | 1 | 2 | 3 | 4 | 5;

export type TimeOfDay = 'golden_hour' | 'night';

export type FailureReason = 'busted' | 'time_up' | 'race_lost';

export type LandmarkId =
  | 'muelle_de_kino'
  | 'plaza_municipal'
  | 'aroma_y_caffe'
  | 'pizzeria_luigi'
  | 'campo_colisio'
  | 'playa_kino_nuevo'
  | 'estacion_central'
  | 'estacion_calle_12'
  | 'plaza_zaragoza'
  | 'cerro_campana';

export type ColliderKind = 'building' | 'landmark' | 'prop';

export type ObjectiveKind =
  | 'enter_vehicle'
  | 'reach_point'
  | 'escape_police'
  | 'explore';

export type ObjectivePropKind =
  | 'none'
  | 'carga_muelle'
  | 'caja_mina'
  | 'sobre_entrega';

export type BannerAccent = 'gold' | 'cyan' | 'police' | 'emerald';

export type DialogueSpeaker =
  | 'tomas'
  | 'rosa'
  | 'chava'
  | 'lupita'
  | 'marisma'
  | 'colorado'
  | 'fierro'
  | 'radio'
  | 'system';

export interface CheckpointBanner {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly accent: BannerAccent;
  readonly remainingSeconds: number;
}

export interface PedestrianSnapshot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
  readonly speedMps: number;
  readonly fleeing: boolean;
  readonly shirtColorHex: number;
  readonly pantsColorHex: number;
}

/** One car of the Salinero train (locomotive or wagon) along its loop. */
export interface SaltTrainCarSnapshot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

export interface SaltTrainSnapshot {
  readonly cars: readonly SaltTrainCarSnapshot[];
  readonly distance: number;
  readonly loopLength: number;
}

/** Hostile story NPC (e.g. Garza's thugs) with health. */
export interface ThugSnapshot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly health: number;
  readonly alive: boolean;
}

export interface Vec2 {
  readonly x: number;
  readonly z: number;
}

export interface SpawnPose {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

export interface AabbCollider {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly height: number;
  readonly kind: ColliderKind;
  readonly colorHex: number;
  readonly accentHex?: number;
  readonly label?: string;
  /** Optional Y-axis rotation in radians (Three.js convention) for oriented building colliders. */
  readonly yaw?: number;
  /** Oriented half-width along local X (required when yaw is non-zero). */
  readonly halfW?: number;
  /** Oriented half-depth along local Z (required when yaw is non-zero). */
  readonly halfD?: number;
}

export interface ParkZone {
  readonly id: string;
  readonly name: string;
  readonly kind: 'park' | 'sports' | 'water_park';
  readonly colonia: string;
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly yaw: number;
  readonly polygon: readonly Vec2[];
}

export interface RoadSegment {
  readonly id: string;
  readonly name: string;
  readonly start: Vec2;
  readonly end: Vec2;
  readonly width: number;
  readonly hasMedian?: boolean;
  readonly isRamp?: boolean;
}

export interface BridgeSpan {
  readonly id: string;
  readonly name: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly deckElevation: number;
}

export interface RiverCorridor {
  readonly id: string;
  readonly name: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly waterLevel: number;
  readonly bridges: readonly BridgeSpan[];
}

export interface LandmarkDef {
  readonly id: LandmarkId;
  readonly name: string;
  readonly district: string;
  readonly position: Vec2;
  readonly elevation: number;
  readonly discoveryRadius: number;
  readonly colorHex: number;
  readonly accentHex: number;
  readonly footprintHalfX: number;
  readonly footprintHalfZ: number;
}

export interface TrafficRoute {
  readonly id: string;
  readonly vehicleKind: Exclude<VehicleKind, 'police'>;
  readonly speedMps: number;
  readonly colorHex: number;
  readonly accentHex?: number;
  readonly waypoints: readonly Vec2[];
}

/** A parked, driverless, hijackable vehicle placed at a fixed street-side pose. */
export interface ParkedVehicleDef {
  readonly id: string;
  readonly vehicleKind: Exclude<VehicleKind, 'police'>;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly colorHex: number;
  readonly accentHex?: number;
}

export interface MissionWaypoint {
  readonly id: string;
  readonly landmarkId: LandmarkId;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly district: string;
}

export interface MissionStartConfig {
  readonly playerSpawn: SpawnPose;
  readonly carSpawn: SpawnPose;
  readonly startInVehicle: boolean;
  readonly initialWantedStars: WantedLevel;
  /** Highest wanted level the chase may escalate to in this mission (defaults to 3). */
  readonly maxWantedStars?: WantedLevel;
  /** Seconds of close low-speed police contact before a bust (defaults to the global value). */
  readonly bustDurationSeconds?: number;
  readonly defaultTimeOfDay: TimeOfDay;
}

export interface MissionWaypointsConfig {
  readonly pickup: MissionWaypoint;
  readonly escape: MissionWaypoint;
  readonly finish: MissionWaypoint;
  readonly hideout: MissionWaypoint;
  readonly stage: MissionWaypoint;
  readonly ringBridge: MissionWaypoint;
  readonly ringPlaza: MissionWaypoint;
  readonly rampEntry: MissionWaypoint;
  readonly summit: MissionWaypoint;
  readonly raceCheckpoints?: readonly MissionWaypoint[];
}

export interface RoundaboutDef {
  readonly x: number;
  readonly z: number;
  readonly innerRadius: number;
  readonly outerRadius: number;
}

export type WorldId = 'kino';

export interface WorldMapConfig {
  readonly id?: WorldId;
  readonly hasRiver?: boolean;
  readonly getTerrainElevation?: (x: number, z: number) => number;
  readonly getWalkableGroundHeight?: (x: number, z: number) => number;
  readonly getDistrictAt?: (x: number, z: number) => string;
  readonly roundaboutCenter?: RoundaboutDef;
  readonly worldHalfSize: number;
  readonly river: RiverCorridor;
  readonly landmarks: readonly LandmarkDef[];
  readonly roads: readonly RoadSegment[];
  readonly buildingColliders: readonly AabbCollider[];
  /** Optional parks, plazas, and sports fields for 3D rendering and minimap. */
  readonly parks?: readonly ParkZone[];
  /** Small solid street props (billboard posts) that block movement but are not rendered as buildings. */
  readonly propColliders?: readonly AabbCollider[];
  readonly playerStart: SpawnPose;
  readonly playerCarSpawn: SpawnPose;
  readonly missionStarts: Readonly<Record<MissionId, MissionStartConfig>>;
  readonly missionWaypoints: MissionWaypointsConfig;
  readonly policeSpawns: readonly SpawnPose[];
  readonly trafficRoutes: readonly TrafficRoute[];
  readonly parkedVehicles?: readonly ParkedVehicleDef[];
  readonly stuntJumps?: readonly StuntJumpDef[];
  readonly payNSprayZones?: readonly PayNSprayZone[];
  readonly roadblockZones?: readonly RoadblockZone[];
}

export interface InputState {
  readonly forward: boolean;
  readonly backward: boolean;
  readonly left: boolean;
  readonly right: boolean;
  readonly handbrake: boolean;
  readonly boost: boolean;
  readonly interactPressed: boolean;
  readonly hornPressed?: boolean;
  readonly jumpPressed?: boolean;
  readonly useItemPressed?: boolean;
  readonly cycleItemPressed?: boolean;
}

export interface CameraLookInput {
  readonly yawDelta: number;
  readonly pitchDelta: number;
  readonly zoomDelta: number;
}

export interface VehicleSnapshot {
  readonly id: string;
  readonly kind: VehicleKind;
  readonly role: VehicleRole;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
  readonly speedMps: number;
  readonly speedKmh: number;
  readonly steerAngle: number;
  readonly isDrifting: boolean;
  readonly isBoosting: boolean;
  /** Nitro charge percentage (0..100). */
  readonly nitro: number;
  readonly sirenActive: boolean;
  readonly colorHex: number;
  readonly accentHex?: number;
  readonly neonHex?: number;
  readonly airborneHeight?: number;
  readonly halfWidth: number;
  readonly halfLength: number;
  /** Two-wheeler body lean in radians (positive = leaning left, same sign as steer). */
  readonly leanAngle?: number;
  /** Two-wheeler nose-up wheelie pitch in radians (0 = both wheels grounded). */
  readonly wheelieAngle?: number;
  /** True while an NPC rider/driver controls this vehicle (route traffic, not parked or hijacked). */
  readonly hasNpcDriver?: boolean;
}

export interface PlayerSnapshot {
  readonly mode: PlayerMode;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
  readonly speedMps: number;
  readonly speedKmh: number;
  readonly vehicleId: string | null;
  readonly nearbyVehicleId: string | null;
  readonly nearbyVehicleKind?: VehicleKind | null;
  /** Kind of the vehicle the player is currently driving or riding (null on foot). */
  readonly activeVehicleKind?: VehicleKind | null;
  readonly canEnterVehicle: boolean;
  /** Nitro charge percentage (0..100). */
  readonly nitro: number;
  readonly isDrifting: boolean;
  readonly isBoosting: boolean;
  readonly isSprinting: boolean;
  readonly inRiverHazard: boolean;
  readonly isGrounded?: boolean;
  readonly jumpVelocity?: number;
  readonly attackProgress?: number;
  readonly equippedItem?: string;
  readonly activeInteriorId?: string | null;
  /** True while the player rides the Salinero train. */
  readonly ridingTrain?: boolean;
}

export interface WorldSnapshot {
  readonly timeSeconds: number;
  readonly player: PlayerSnapshot;
  readonly vehicles: readonly VehicleSnapshot[];
  readonly pedestrians?: readonly PedestrianSnapshot[];
  readonly wantedStars: WantedLevel;
  readonly bustProgress: number;
  readonly policeEvadeProgress?: number;
  readonly isBusted: boolean;
  readonly driftScore: number;
  readonly topSpeedKmh: number;
  readonly currentDistrict: string;
  readonly collisionImpact: number;
  readonly driftComboMultiplier?: number;
  readonly driftBankPendingCop?: number;
  readonly lastDriftCashoutCop?: number;
  readonly airborneSeconds?: number;
  readonly lastStuntJumpName?: string | null;
  readonly lastStuntJumpCop?: number;
  readonly lastStuntJumpAt?: number;
  readonly lastPayNSprayAt?: number;
  readonly lastPayNSprayName?: string | null;
  readonly roadblockActive?: boolean;
  readonly racePosition?: number | null;
  readonly raceTotalRacers?: number;
  readonly rivalFinished?: boolean;
  readonly stuntJumpCount?: number;
  readonly hasSwappedVehicle?: boolean;
  readonly glorietaDriftScore?: number;
  readonly hornActive?: boolean;
  readonly trafficLightPhase?: TrafficLightPhase;
  readonly saltTrain?: SaltTrainSnapshot;
  readonly thugs?: readonly ThugSnapshot[];
  readonly lastHijackedVehicleId?: string | null;
}

export interface ObjectiveSnapshot {
  readonly id: string;
  readonly kind: ObjectiveKind;
  readonly label: string;
  readonly detail: string;
  readonly target: Vec2 | null;
  readonly radius: number;
  readonly landmarkId: LandmarkId | null;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly beaconColorHex: number;
  readonly distanceMeters?: number | null;
  readonly bearingDeltaRad?: number | null;
  readonly gpsRoute?: readonly Vec2[];
  readonly propKind?: ObjectivePropKind;
  readonly requiresOnFoot?: boolean;
  readonly progressCurrent?: number;
  readonly progressTarget?: number;
  readonly progressUnit?: string;
}

export interface DialogueToast {
  readonly id: string;
  readonly speaker: DialogueSpeaker;
  readonly text: string;
  /** Español Sonoran line the character speaks (equals `text` when the UI is in Spanish). */
  readonly spokenText: string;
  readonly remainingSeconds: number;
}

export type BestTimesMap = Readonly<Partial<Record<MissionId, number>>>;

export interface MissionSnapshot {
  readonly mode: GameMode;
  readonly activeMission: MissionId;
  readonly missionTitle: string;
  readonly activeObjective: ObjectiveSnapshot | null;
  readonly targetWantedStars: WantedLevel;
  readonly completedMissions: readonly MissionId[];
  readonly bestTimes: BestTimesMap;
  readonly discoveredLandmarks: readonly LandmarkId[];
  readonly dialogue: DialogueToast | null;
  readonly banner?: CheckpointBanner | null;
  readonly viralTicker: string;
  readonly rewardCop: number;
  readonly cashCop: number;
  readonly timerSeconds: number;
  readonly elapsedSeconds: number;
  readonly lastCompletedTimeSeconds: number | null;
  readonly isNewRecord: boolean;
  readonly timeOfDay?: TimeOfDay;
  /** Continuous 24-hour clock (0..24), advancing 1 hour every 30 real seconds (12-min full day). */
  readonly clockHour?: number;
  /** Formatted HH:MM clock label for HUD display. */
  readonly clockLabel?: string;
  readonly isCountdown?: boolean;
  readonly failureReason?: FailureReason | null;
  /** True while this mission is part of a back-to-back challenge run. */
  readonly isChallengeRun?: boolean;
}

export interface AudioState {
  readonly station: RadioStationId;
  readonly stationLabel: string;
  readonly muted: boolean;
  readonly voicesEnabled?: boolean;
  readonly masterVolume: number;
  readonly unlocked: boolean;
}

export interface StorageRecords {
  readonly version: 1;
  readonly bestTimes: Partial<Record<MissionId, number>>;
  readonly completedMissions: MissionId[];
  readonly discoveredLandmarks: LandmarkId[];
  readonly totalCashCop: number;
  readonly preferredStation: RadioStationId;
  readonly muted: boolean;
  readonly voicesEnabled?: boolean;
  readonly garage?: GarageConfig;
  /** Cars bought or granted to the player. */
  readonly ownedCars?: readonly PlayerCarKind[];
}

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

export interface RenderPerfStats {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
  readonly programs: number;
}

export interface GamePerfSnapshot extends RenderPerfStats {
  readonly fps: number;
  readonly quality: QualityLevel;
  /** Dynamic resolution multiplier applied on top of the preset pixel ratio. */
  readonly resolutionScale: number;
  readonly pixelRatio: number;
}

export interface GameDebugSnapshot {
  readonly mode: GameMode;
  readonly cameraMode: CameraMode;
  readonly world: WorldSnapshot;
  readonly mission: MissionSnapshot;
  readonly audio: AudioState;
  readonly fps: number;
  readonly assetsLoaded?: boolean;
  readonly garage?: GarageConfig;
  readonly perf?: GamePerfSnapshot;
  /** Name of the last Web Speech voice used (null before the first spoken line). */
  readonly voice?: string | null;
}
