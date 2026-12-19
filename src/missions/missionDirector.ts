/**
 * Mission session and localStorage persistence for KINO VICE.
 * Pure state machine on top of `MissionRunner`: no Three.js, DOM, simulation, world, audio or UI.
 */

import {
  advanceClockHour,
  DEFAULT_START_HOUR,
  evaluateDayNightLighting,
  formatClockHour,
} from '../simulation/dayNightCycle';
import { CAR_PRICES, DEFAULT_GARAGE_CONFIG, KINO_MAP, PLAYER_CAR_KINDS, STARTER_CAR_KINDS } from '../config/maps/kino';
import { LOCALE_KINO } from '../config/localeKino';
import type {
  CharacterAvatarId,
  FailureReason,
  GameMode,
  GarageConfig,
  LandmarkId,
  MissionId,
  MissionSnapshot,
  ObjectiveKind,
  ObjectiveSnapshot,
  OutfitId,
  PlayerCarKind,
  RadioStationId,
  StorageRecords,
  TimeOfDay,
  Vec2,
  WantedLevel,
  WorldMapConfig,
  WorldSnapshot,
} from '../types/game';
import { MissionRunner } from './runner';
import { SEASON_1_VERTICAL_SLICE_MISSIONS } from './defs/season-1/verticalSlice';
import { SOL_DE_PLOMO_MISSIONS } from './defs/sol-de-plomo/m01Tutorial';
import type { MissionDef, ObjectiveDef } from '../types/mission';

export const STORAGE_KEY = 'kino_vice_records_v1';

const VALID_MISSIONS: ReadonlySet<string> = new Set<MissionId>([
  'sd_m01_tutorial',
  's1_m01_muelle',
  's1_m02_corredor',
  's1_m03_mina',
  'free_roam',
]);

const VALID_PLAYER_CAR_KINDS: ReadonlySet<string> = new Set<PlayerCarKind>(PLAYER_CAR_KINDS);

const VALID_AVATARS: ReadonlySet<string> = new Set<CharacterAvatarId>(['tomas', 'rosa']);

const VALID_OUTFITS: ReadonlySet<string> = new Set<OutfitId>([
  'norteno',
  'marinero',
  'minero',
  'vaquero',
  'dominguero',
  'cantinero',
  'mariachi',
  'traje_blanco',
]);

const VALID_LANDMARKS: ReadonlySet<string> = new Set<LandmarkId>([
  'muelle_de_kino',
  'plaza_municipal',
  'aroma_y_caffe',
  'pizzeria_luigi',
  'campo_colisio',
  'playa_kino_nuevo',
]);

const VALID_STATIONS: ReadonlySet<string> = new Set<RadioStationId>([
  'radio_kino',
  'voz_hillo',
  'kino_fm',
  'off',
]);

const BEACON_GOLD = 0xffb800;
const TICKER_ROTATION_SECONDS = 10;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SaveBestTimeResult {
  readonly records: StorageRecords;
  readonly isNewRecord: boolean;
}

function createDefaultRecords(): StorageRecords {
  return {
    version: 1,
    bestTimes: {},
    completedMissions: [],
    discoveredLandmarks: [],
    totalCashCop: 0,
    preferredStation: 'radio_kino',
    muted: false,
    ownedCars: [...STARTER_CAR_KINDS],
  };
}

function cloneRecords(records: StorageRecords): StorageRecords {
  return {
    version: 1,
    bestTimes: { ...records.bestTimes },
    completedMissions: [...records.completedMissions],
    discoveredLandmarks: [...records.discoveredLandmarks],
    totalCashCop: records.totalCashCop,
    preferredStation: records.preferredStation,
    muted: records.muted,
    ...(typeof records.voicesEnabled === 'boolean'
      ? { voicesEnabled: records.voicesEnabled }
      : {}),
    ...(records.garage ? { garage: { ...records.garage } } : {}),
    ...(records.ownedCars ? { ownedCars: [...records.ownedCars] } : {}),
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeHexColor(value: unknown, fallback: number): number {
  if (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 0xffffff
  ) {
    return Math.floor(value);
  }
  return fallback;
}

function sanitizeGarageConfig(raw: unknown): GarageConfig {
  if (!isPlainObject(raw)) {
    return { ...DEFAULT_GARAGE_CONFIG };
  }
  const carKind: PlayerCarKind =
    typeof raw.carKind === 'string' && VALID_PLAYER_CAR_KINDS.has(raw.carKind)
      ? (raw.carKind as PlayerCarKind)
      : DEFAULT_GARAGE_CONFIG.carKind;
  const avatar: CharacterAvatarId =
    typeof raw.avatar === 'string' && VALID_AVATARS.has(raw.avatar)
      ? (raw.avatar as CharacterAvatarId)
      : DEFAULT_GARAGE_CONFIG.avatar;
  const outfit: OutfitId =
    typeof raw.outfit === 'string' && VALID_OUTFITS.has(raw.outfit)
      ? (raw.outfit as OutfitId)
      : DEFAULT_GARAGE_CONFIG.outfit;
  return {
    carKind,
    paintHex: sanitizeHexColor(raw.paintHex, DEFAULT_GARAGE_CONFIG.paintHex),
    neonHex: sanitizeHexColor(raw.neonHex, DEFAULT_GARAGE_CONFIG.neonHex),
    avatar,
    outfit,
  };
}

function sanitizeRecords(raw: unknown): StorageRecords {
  if (!isPlainObject(raw) || raw.version !== 1) {
    return createDefaultRecords();
  }

  const bestTimes: Partial<Record<MissionId, number>> = {};
  if (isPlainObject(raw.bestTimes)) {
    for (const [key, val] of Object.entries(raw.bestTimes)) {
      if (VALID_MISSIONS.has(key) && typeof val === 'number' && Number.isFinite(val) && val > 0) {
        bestTimes[key as MissionId] = val;
      }
    }
  }

  const completedMissions: MissionId[] = [];
  if (Array.isArray(raw.completedMissions)) {
    for (const entry of raw.completedMissions) {
      if (
        typeof entry === 'string' &&
        VALID_MISSIONS.has(entry) &&
        !completedMissions.includes(entry as MissionId)
      ) {
        completedMissions.push(entry as MissionId);
      }
    }
  }

  const discoveredLandmarks: LandmarkId[] = [];
  if (Array.isArray(raw.discoveredLandmarks)) {
    for (const entry of raw.discoveredLandmarks) {
      if (
        typeof entry === 'string' &&
        VALID_LANDMARKS.has(entry) &&
        !discoveredLandmarks.includes(entry as LandmarkId)
      ) {
        discoveredLandmarks.push(entry as LandmarkId);
      }
    }
  }

  const totalCashCop =
    typeof raw.totalCashCop === 'number' && Number.isFinite(raw.totalCashCop) && raw.totalCashCop >= 0
      ? Math.floor(raw.totalCashCop)
      : 0;

  const preferredStation: RadioStationId =
    typeof raw.preferredStation === 'string' && VALID_STATIONS.has(raw.preferredStation)
      ? (raw.preferredStation as RadioStationId)
      : 'radio_kino';

  const muted = typeof raw.muted === 'boolean' ? raw.muted : false;
  const voicesEnabled = typeof raw.voicesEnabled === 'boolean' ? raw.voicesEnabled : undefined;
  const garage = isPlainObject(raw.garage) ? sanitizeGarageConfig(raw.garage) : undefined;

  const ownedCars: PlayerCarKind[] = [];
  if (Array.isArray(raw.ownedCars)) {
    for (const entry of raw.ownedCars) {
      if (
        typeof entry === 'string' &&
        VALID_PLAYER_CAR_KINDS.has(entry) &&
        !ownedCars.includes(entry as PlayerCarKind)
      ) {
        ownedCars.push(entry as PlayerCarKind);
      }
    }
  }
  if (ownedCars.length === 0) {
    ownedCars.push(...STARTER_CAR_KINDS);
  }

  return {
    version: 1,
    bestTimes,
    completedMissions,
    discoveredLandmarks,
    totalCashCop,
    preferredStation,
    muted,
    ...(voicesEnabled !== undefined ? { voicesEnabled } : {}),
    ...(garage !== undefined ? { garage } : {}),
    ownedCars,
  };
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    const scope = globalThis as { localStorage?: unknown };
    const candidate = scope.localStorage;
    if (
      candidate !== null &&
      typeof candidate === 'object' &&
      typeof (candidate as StorageLike).getItem === 'function' &&
      typeof (candidate as StorageLike).setItem === 'function'
    ) {
      return candidate as StorageLike;
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeTimeSeconds(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 0.01;
  }
  return Math.max(0.01, Math.round(seconds * 1000) / 1000);
}

/**
 * Validated persistence adapter with silent in-memory fallback when localStorage is unavailable or throws.
 */
export class StorageAdapter {
  private readonly storage: StorageLike | null;
  private readonly storageKey: string;
  private memoryFallback: StorageRecords;
  private usingFallback: boolean;

  public constructor(storage?: StorageLike | null, storageKey: string = STORAGE_KEY) {
    this.storage = storage === undefined ? resolveDefaultStorage() : storage;
    this.storageKey = storageKey;
    this.memoryFallback = createDefaultRecords();
    this.usingFallback = this.storage === null;
  }

  public isUsingFallback(): boolean {
    return this.usingFallback;
  }

  public loadRecords(): StorageRecords {
    if (!this.storage || this.usingFallback) {
      return cloneRecords(this.memoryFallback);
    }

    let serialized: string | null;
    try {
      serialized = this.storage.getItem(this.storageKey);
    } catch {
      this.usingFallback = true;
      return cloneRecords(this.memoryFallback);
    }

    if (serialized === null) {
      return cloneRecords(this.memoryFallback);
    }

    try {
      const parsed: unknown = JSON.parse(serialized);
      const sanitized = sanitizeRecords(parsed);
      this.memoryFallback = cloneRecords(sanitized);
      return cloneRecords(sanitized);
    } catch {
      this.memoryFallback = createDefaultRecords();
      return createDefaultRecords();
    }
  }

  public saveRecords(records: StorageRecords): StorageRecords {
    const sanitized = sanitizeRecords(records);
    this.memoryFallback = cloneRecords(sanitized);

    if (this.storage) {
      try {
        this.storage.setItem(this.storageKey, JSON.stringify(sanitized));
        this.usingFallback = false;
      } catch {
        this.usingFallback = true;
      }
    }

    return cloneRecords(sanitized);
  }

  public saveBestTime(missionId: MissionId, seconds: number): SaveBestTimeResult {
    const current = this.loadRecords();
    const normalized = normalizeTimeSeconds(seconds);
    const existingBest = current.bestTimes[missionId];
    const isNewRecord = existingBest === undefined || normalized < existingBest;

    const updated: StorageRecords = {
      ...current,
      bestTimes: isNewRecord
        ? { ...current.bestTimes, [missionId]: normalized }
        : { ...current.bestTimes },
    };

    return {
      records: this.saveRecords(updated),
      isNewRecord,
    };
  }
}

const ALL_MISSION_DEFS: readonly MissionDef[] = [
  ...SOL_DE_PLOMO_MISSIONS,
  ...SEASON_1_VERTICAL_SLICE_MISSIONS,
];

function findMissionDef(missionId: MissionId): MissionDef | null {
  return ALL_MISSION_DEFS.find((def) => def.id === missionId) ?? null;
}

function objectiveKind(type: ObjectiveDef['type']): ObjectiveKind {
  switch (type) {
    case 'escape':
      return 'escape_police';
    case 'interact':
    case 'hijack':
      return 'enter_vehicle';
    case 'minigame':
    case 'defeat':
      return 'explore';
    case 'goto':
    case 'deliver':
    case 'race':
      return 'reach_point';
  }
}

/**
 * Playable mission session: drives the pure `MissionRunner` with world snapshots and keeps the
 * HUD-facing `MissionSnapshot` plus the persisted records.
 */
export class MissionDirector {
  private map: WorldMapConfig;
  private readonly storage: StorageAdapter;
  private records: StorageRecords;

  private mode: GameMode = 'title';
  private activeMission: MissionId = 'free_roam';
  private runner = new MissionRunner();
  private activeDef: MissionDef | null = null;
  private elapsedSeconds = 0;
  private rewardCop = 0;
  private lastCompletedTimeSeconds: number | null = null;
  private isNewRecord = false;
  private failureReason: FailureReason | null = null;
  private challengeRun = false;
  private timeOfDay: TimeOfDay = 'golden_hour';
  private clockHour = DEFAULT_START_HOUR;
  private targetWantedStars: WantedLevel = 0;
  private lastPlayerPos: Vec2 = { x: 0, z: 0 };
  private minigameCompleted = false;
  private lastEnemiesDefeated = 0;

  public constructor(map: WorldMapConfig = KINO_MAP, storage?: StorageAdapter) {
    this.map = map;
    this.storage = storage ?? new StorageAdapter();
    this.records = this.storage.loadRecords();
  }

  public setMap(map: WorldMapConfig): void {
    this.map = map;
  }

  public toggleTimeOfDay(): Readonly<MissionSnapshot> {
    this.timeOfDay = this.timeOfDay === 'night' ? 'golden_hour' : 'night';
    this.clockHour = this.timeOfDay === 'night' ? 21 : DEFAULT_START_HOUR;
    return this.getSnapshot();
  }

  /** Marks the current `minigame` objective as completed on the next update tick. */
  public completeMinigame(): void {
    this.minigameCompleted = true;
  }

  public startMission(
    missionId: MissionId,
    options: { readonly challengeRun?: boolean } = {},
  ): Readonly<MissionSnapshot> {
    this.activeMission = missionId;
    this.challengeRun = options.challengeRun === true;
    this.mode = 'playing';
    this.elapsedSeconds = 0;
    this.rewardCop = 0;
    this.lastCompletedTimeSeconds = null;
    this.isNewRecord = false;
    this.failureReason = null;
    this.minigameCompleted = false;
    this.targetWantedStars = this.map.missionStarts[missionId]?.initialWantedStars ?? 0;
    this.timeOfDay = this.map.missionStarts[missionId]?.defaultTimeOfDay ?? 'golden_hour';

    this.activeDef = findMissionDef(missionId);
    this.runner = new MissionRunner();
    if (this.activeDef) {
      this.runner.start(this.activeDef);
    }
    return this.getSnapshot();
  }

  public setPaused(paused: boolean): Readonly<MissionSnapshot> {
    if (paused && this.mode === 'playing') {
      this.mode = 'paused';
    } else if (!paused && this.mode === 'paused') {
      this.mode = 'playing';
    }
    return this.getSnapshot();
  }

  public returnToTitle(): Readonly<MissionSnapshot> {
    this.mode = 'title';
    this.activeMission = 'free_roam';
    this.activeDef = null;
    this.runner = new MissionRunner();
    this.rewardCop = 0;
    this.failureReason = null;
    this.lastCompletedTimeSeconds = null;
    this.isNewRecord = false;
    this.elapsedSeconds = 0;
    return this.getSnapshot();
  }

  public getGarageConfig(): GarageConfig {
    return { ...(this.records.garage ?? DEFAULT_GARAGE_CONFIG) };
  }

  public getOwnedCars(): readonly PlayerCarKind[] {
    return [...(this.records.ownedCars ?? STARTER_CAR_KINDS)];
  }

  /** Buys a car from the ledger. Returns false when it is already owned or too expensive. */
  public purchaseCar(kind: PlayerCarKind): boolean {
    const owned = this.records.ownedCars ?? [...STARTER_CAR_KINDS];
    if (owned.includes(kind)) {
      return true;
    }
    const price = CAR_PRICES[kind] ?? 0;
    if (this.records.totalCashCop < price) {
      return false;
    }
    this.records = this.storage.saveRecords({
      ...this.records,
      totalCashCop: this.records.totalCashCop - price,
      ownedCars: [...owned, kind],
    });
    return true;
  }

  public saveGarageConfig(garage: GarageConfig): GarageConfig {
    const sanitized = sanitizeGarageConfig(garage);
    this.records = this.storage.saveRecords({ ...this.records, garage: sanitized });
    return { ...sanitized };
  }

  public saveAudioPreferences(
    station: RadioStationId,
    muted: boolean,
    voicesEnabled?: boolean,
  ): void {
    const resolvedVoicesEnabled =
      typeof voicesEnabled === 'boolean' ? voicesEnabled : (this.records.voicesEnabled ?? true);
    this.records = this.storage.saveRecords({
      ...this.records,
      preferredStation: station,
      muted,
      voicesEnabled: resolvedVoicesEnabled,
    });
  }

  public update(
    world: WorldSnapshot,
    dt: number,
    interactPressed = false,
  ): Readonly<MissionSnapshot> {
    if (this.mode !== 'playing') {
      return this.getSnapshot();
    }

    const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    this.elapsedSeconds += safeDt;
    this.clockHour = advanceClockHour(this.clockHour, safeDt);
    this.timeOfDay = evaluateDayNightLighting(this.clockHour).timeOfDay;
    this.lastPlayerPos = { x: world.player.x, z: world.player.z };
    this.targetWantedStars = world.wantedStars;
    this.discoverLandmarks(world);

    if (world.isBusted) {
      this.failMission('busted');
      return this.getSnapshot();
    }

    if (!this.activeDef) {
      return this.getSnapshot();
    }

    this.lastEnemiesDefeated = world.thugs?.filter((thug) => !thug.alive).length ?? 0;
    const state = this.runner.step({
      dtSeconds: safeDt,
      playerPos: this.lastPlayerPos,
      interactPressed,
      escapedPolice: world.wantedStars === 0,
      minigameCompleted: this.minigameCompleted,
      enemiesDefeated: this.lastEnemiesDefeated,
      hijackedVehicleId: world.lastHijackedVehicleId ?? null,
    });
    this.minigameCompleted = false;

    if (state.status === 'passed') {
      this.completeMission();
    } else if (state.status === 'failed') {
      this.failMission('time_up');
    }

    return this.getSnapshot();
  }

  public getSnapshot(): Readonly<MissionSnapshot> {
    const runnerState = this.runner.getState();
    const objective = this.runner.getCurrentObjective();
    const activeObjective = objective
      ? this.buildObjectiveSnapshot(objective, runnerState.objectiveIndex)
      : null;
    const tickerList = LOCALE_KINO.viralTicker;
    const tickerIndex = Math.floor(this.elapsedSeconds / TICKER_ROTATION_SECONDS) % Math.max(1, tickerList.length);

    return {
      mode: this.mode,
      activeMission: this.activeMission,
      missionTitle: this.activeDef?.title ?? '',
      activeObjective,
      targetWantedStars: this.targetWantedStars,
      completedMissions: [...this.records.completedMissions],
      bestTimes: { ...this.records.bestTimes },
      discoveredLandmarks: [...this.records.discoveredLandmarks],
      dialogue: null,
      banner: null,
      viralTicker: tickerList[tickerIndex] ?? '',
      rewardCop: this.rewardCop,
      cashCop: this.records.totalCashCop,
      timerSeconds: this.elapsedSeconds,
      elapsedSeconds: this.elapsedSeconds,
      lastCompletedTimeSeconds: this.lastCompletedTimeSeconds,
      isNewRecord: this.isNewRecord,
      timeOfDay: this.timeOfDay,
      clockHour: this.clockHour,
      clockLabel: formatClockHour(this.clockHour),
      isCountdown: false,
      failureReason: this.failureReason,
      isChallengeRun: this.challengeRun,
    };
  }

  public getRecords(): Readonly<StorageRecords> {
    return cloneRecords(this.records);
  }

  /** Calendar year of the active mission (1958 when roaming). */
  public getActiveYear(): number {
    return this.activeDef?.year ?? 1958;
  }

  public addCash(amountPesos: number): void {
    if (!Number.isFinite(amountPesos) || amountPesos === 0) return;
    this.setCash(this.records.totalCashCop + Math.floor(amountPesos));
  }

  public setCash(totalPesos: number): void {
    const total = Number.isFinite(totalPesos) ? Math.max(0, Math.floor(totalPesos)) : 0;
    this.records = this.storage.saveRecords({ ...this.records, totalCashCop: total });
  }

  private buildObjectiveSnapshot(
    objective: ObjectiveDef,
    stepIndex: number,
  ): ObjectiveSnapshot {
    const target = objective.target ? { ...objective.target } : null;
    const distanceMeters = target
      ? Math.hypot(target.x - this.lastPlayerPos.x, target.z - this.lastPlayerPos.z)
      : null;
    return {
      id: objective.id,
      kind: objectiveKind(objective.type),
      label: objective.label,
      detail: '',
      target,
      radius: objective.radius ?? 8,
      landmarkId: null,
      stepIndex,
      totalSteps: this.activeDef?.objectives.length ?? 1,
      beaconColorHex: BEACON_GOLD,
      distanceMeters,
      bearingDeltaRad: null,
      propKind: 'none',
    };
  }

  private discoverLandmarks(world: WorldSnapshot): void {
    const discovered = new Set(this.records.discoveredLandmarks);
    let changed = false;
    for (const landmark of this.map.landmarks) {
      if (discovered.has(landmark.id)) continue;
      const dist = Math.hypot(world.player.x - landmark.position.x, world.player.z - landmark.position.z);
      if (dist <= landmark.discoveryRadius) {
        discovered.add(landmark.id);
        changed = true;
      }
    }
    if (changed) {
      this.records = this.storage.saveRecords({
        ...this.records,
        discoveredLandmarks: [...discovered],
      });
    }
  }

  private completeMission(): void {
    if (!this.activeDef) return;
    const missionId = this.activeMission;
    this.mode = 'mission_passed';
    this.rewardCop = this.activeDef.rewardPesos;
    this.lastCompletedTimeSeconds = this.elapsedSeconds;

    const completed = this.records.completedMissions.includes(missionId)
      ? [...this.records.completedMissions]
      : [...this.records.completedMissions, missionId];

    const saved = this.storage.saveBestTime(missionId, this.elapsedSeconds);
    this.isNewRecord = saved.isNewRecord;
    this.records = this.storage.saveRecords({
      ...saved.records,
      completedMissions: completed,
      totalCashCop: saved.records.totalCashCop + this.activeDef.rewardPesos,
    });
  }

  private failMission(reason: FailureReason): void {
    this.mode = 'busted';
    this.failureReason = reason;
    this.targetWantedStars = 0;
  }
}
