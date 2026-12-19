/**
 * Accessible DOM HUD, Title Screen, Overlays, and Minimap controller for KINO VICE.
 * Consumes readonly snapshots and routes all user actions through HudCallbacks.
 * All player-facing Español Sonoran text is sourced strictly from LOCALE_KINO.
 */

import { getDayPhase, getPhaseLabelEs } from '../simulation/dayNightCycle';
import { resolveEquippedItem } from '../simulation/playerActions';
import { KINO_INTERACTIVE_ZONES } from '../config/maps/kinoInteriors';
import {
  KINO_BAKED_PIER,
  KINO_LAND_POLYGON,
  CAR_PRICES,
  KINO_MAP,
  DEFAULT_GARAGE_CONFIG,
  PLAYER_CAR_KINDS,
} from '../config/maps/kino';
import { ACTIVE_LANGUAGE, LOCALE_KINO } from '../config/localeKino';
import { BUSINESSES_1958 } from '../economy/catalog/businesses1958';
import type { EconomySnapshot } from '../types/economy';
import type { Language } from '../config/language';
import type {
  AudioState,
  WorldMapConfig,
  OutfitId,
  CameraMode,
  CharacterAvatarId,
  GarageConfig,
  MissionId,
  MissionSnapshot,
  PlayerCarKind,
  QualityLevel,
  WorldSnapshot,
} from '../types/game';
import { MinimapRenderer } from './minimapRenderer';
import { isTwoWheelerKind } from '../simulation/physics';

export interface HudCallbacks {
  onStartMission(id: MissionId): void;
  onResume(): void;
  onRestart(): void;
  onReturnTitle(): void;
  onCycleRadio(): void;
  onToggleMute(): void;
  onToggleVoices?: () => void;
  onCycleCamera(): void;
  onTogglePause(): void;
  /** ES | EN toggle: saves the choice and reloads into the title screen. */
  onSwitchLanguage?(language: Language): void;
  onRetryWebgl(): void;
  onToggleTimeOfDay?: () => void;
  onToggleGarage?: () => void;
  onCycleQuality?: () => void;
  onUpdateGarage?: (garage: GarageConfig) => void;
  /** Buys the business with this id from the pause ledger. */
  onBuyBusiness?: (id: string) => void;
  /** On-screen touch joystick, -1..1 (up/forward is negative Y). */
  onTouchMove?: (x: number, y: number) => void;
  /** On-screen touch buttons: held (handbrake/boost) or edge (interact/horn). */
  onTouchAction?: (action: 'interact' | 'handbrake' | 'boost' | 'horn', pressed: boolean) => void;
}

interface ListenerBinding {
  readonly target: EventTarget;
  readonly type: string;
  readonly handler: EventListener;
}

interface MissionCardRefs {
  readonly button: HTMLButtonElement;
  readonly recordBadge: HTMLSpanElement;
  readonly statusBadge: HTMLSpanElement;
}

function formatTimer(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return LOCALE_KINO.titleScreen.emptyTime;
  }
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatCop(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? Math.floor(amount) : 0;
  const formatted = String(safe).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$ ${formatted} ${LOCALE_KINO.hud.cashCurrency}`;
}

export function formatNitroPercent(nitro: number): number {
  if (!Number.isFinite(nitro)) {
    return 0;
  }
  return Math.round(Math.max(0, Math.min(100, nitro)));
}

const STRAIGHT_THRESHOLD_RAD = Math.PI / 6;
const TURN_BACK_THRESHOLD_RAD = (Math.PI * 3) / 4;
const MAX_STEP_DOTS = 6;
const VOICES_BTN_BASE_CLASS = 'kv-btn kv-btn--ghost kv-btn--compact kv-voices-pill';
const VOICES_BTN_OFF_CLASS = `${VOICES_BTN_BASE_CLASS} kv-voices-pill--off`;

const GARAGE_CAR_ORDER: readonly PlayerCarKind[] = PLAYER_CAR_KINDS;
const GARAGE_AVATAR_ORDER: readonly CharacterAvatarId[] = ['tomas', 'rosa'];
const GARAGE_OUTFIT_ORDER: readonly OutfitId[] = [
  'norteno',
  'marinero',
  'minero',
  'vaquero',
  'dominguero',
  'cantinero',
  'mariachi',
  'traje_blanco',
];

interface GaragePaintButtonRef {
  readonly button: HTMLButtonElement;
  readonly paintHex: number;
  readonly neonHex: number;
}

export function formatTurnCue(bearingDeltaRad: number | null | undefined): string {
  const rad =
    typeof bearingDeltaRad === 'number' && Number.isFinite(bearingDeltaRad)
      ? bearingDeltaRad
      : 0;
  const absRad = Math.abs(rad);
  if (absRad <= STRAIGHT_THRESHOLD_RAD) {
    return LOCALE_KINO.hud.directionStraight;
  }
  if (absRad >= TURN_BACK_THRESHOLD_RAD) {
    return LOCALE_KINO.hud.directionBack;
  }
  return rad > 0 ? LOCALE_KINO.hud.directionLeft : LOCALE_KINO.hud.directionRight;
}

function formatVehiclePrompt(world: WorldSnapshot): string | null {
  const player = world.player;
  if (player.ridingTrain) {
    return LOCALE_KINO.hud.exitTrainPrompt;
  }
  const trainNearby = world.saltTrain?.cars.some(
    (car) => Math.hypot(player.x - car.x, player.z - car.z) < 6,
  );
  if (trainNearby) {
    return LOCALE_KINO.hud.boardTrainPrompt;
  }
  if (player.mode === 'driving') {
    return player.activeVehicleKind && isTwoWheelerKind(player.activeVehicleKind)
      ? LOCALE_KINO.hud.exitMotorcyclePrompt
      : LOCALE_KINO.hud.exitVehiclePrompt;
  }
  if (!player.canEnterVehicle) {
    return null;
  }
  if (player.nearbyVehicleKind) {
    const vehicleName = LOCALE_KINO.vehicleNames[player.nearbyVehicleKind];
    const isPlayerOwnedCar =
      player.nearbyVehicleId === 'player_banshee' ||
      (player.nearbyVehicleId === null && player.nearbyVehicleKind === 'banshee');
    return isPlayerOwnedCar
      ? LOCALE_KINO.hud.enterNamedVehicle(vehicleName ?? '')
      : LOCALE_KINO.hud.hijackNamedVehicle(vehicleName ?? '');
  }
  return LOCALE_KINO.hud.enterVehiclePrompt;
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  testId?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (testId) {
    el.dataset.testid = testId;
  }
  return el;
}

function setText(el: HTMLElement, value: string): void {
  if (el.textContent !== value) {
    el.textContent = value;
  }
}

function setHidden(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) {
    el.hidden = hidden;
  }
}

/** "Siguiente misión" on the Mission Passed overlay (Mission 2 ends in the Victory screen). */
const NEXT_STORY_MISSION: Partial<Record<MissionId, MissionId>> = {
  s1_m01_muelle: 's1_m02_corredor',
  s1_m02_corredor: 's1_m03_mina',
};

export class HudController {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;
  private map: WorldMapConfig;
  private readonly listeners: ListenerBinding[] = [];

  private readonly shell: HTMLDivElement;
  private readonly minimapRenderer: MinimapRenderer;

  // Screen & overlay roots
  private readonly titleScreen: HTMLElement;
  private readonly gameplayHud: HTMLElement;
  private readonly pauseOverlay: HTMLElement;
  private readonly pauseMapCanvas: HTMLCanvasElement;
  private readonly missionPassedOverlay: HTMLElement;
  private readonly bustedOverlay: HTMLElement;
  private readonly victoryOverlay: HTMLElement;
  private readonly garageOverlay: HTMLElement;
  private readonly webglErrorOverlay: HTMLElement;

  // Title screen dynamic badges
  private readonly titleGarageSummary: HTMLElement;
  private readonly tutorialCard: MissionCardRefs;
  private readonly mission1Card: MissionCardRefs;
  private readonly mission2Card: MissionCardRefs;
  private readonly mission3Card: MissionCardRefs;
  private readonly freeRoamCard: MissionCardRefs;

  // Garage state & buttons
  private garageOpen = false;
  private garageConfig: GarageConfig = { ...DEFAULT_GARAGE_CONFIG };
  private readonly garageCarButtons: ReadonlyMap<PlayerCarKind, HTMLButtonElement>;
  private readonly garagePaintButtons: readonly GaragePaintButtonRef[];
  private readonly garageAvatarButtons: ReadonlyMap<CharacterAvatarId, HTMLButtonElement>;
  private readonly garageOutfitButtons: ReadonlyMap<OutfitId, HTMLButtonElement>;

  // Gameplay HUD dynamic nodes
  private readonly objectiveTitle: HTMLElement;
  private readonly stepRow: HTMLElement;
  private readonly stepProgress: HTMLElement;
  private readonly stepDots: readonly HTMLSpanElement[];
  private readonly objectiveLabel: HTMLElement;
  private readonly objectiveDetail: HTMLElement;
  private readonly objectiveProgressRow: HTMLElement;
  private readonly objectiveProgressLabel: HTMLElement;
  private readonly objectiveProgressFill: HTMLElement;
  private readonly districtBadge: HTMLElement;
  private readonly landmarksBadge: HTMLElement;
  private readonly tickerText: HTMLElement;

  private readonly compassPill: HTMLElement;
  private readonly compassArrow: HTMLElement;
  private readonly compassCue: HTMLElement;
  private readonly compassDest: HTMLElement;
  private readonly compassDistance: HTMLElement;

  private readonly bannerBox: HTMLElement;
  private readonly bannerHeadline: HTMLElement;
  private readonly bannerSub: HTMLElement;

  private readonly wantedContainer: HTMLElement;
  private readonly wantedStars: readonly HTMLSpanElement[];
  private readonly bustWarning: HTMLElement;
  private readonly bustBarFill: HTMLElement;
  private readonly evadeBar: HTMLElement;
  private readonly evadeBarTrack: HTMLElement;
  private readonly evadeBarFill: HTMLElement;
  private readonly racePosBadge: HTMLElement;
  private readonly cashValue: HTMLElement;
  private readonly timerValue: HTMLElement;
  private readonly timeToggleButton: HTMLButtonElement;
  private readonly cameraButton: HTMLButtonElement;
  private readonly qualityButton: HTMLButtonElement;

  private readonly vehiclePrompt: HTMLElement;
  private readonly driftComboBadge: HTMLElement;
  private readonly driftBadge: HTMLElement;
  private readonly dialogueBox: HTMLElement;
  private readonly dialogueSpeaker: HTMLElement;
  private readonly dialogueText: HTMLElement;

  private readonly speedNumber: HTMLElement;
  private readonly nitroTrack: HTMLElement;
  private readonly nitroFill: HTMLElement;
  private readonly radioButton: HTMLButtonElement;
  private readonly radioLabel: HTMLElement;
  private readonly weaponPill: HTMLElement;
  private readonly voicesButton: HTMLButtonElement;
  private readonly muteButton: HTMLButtonElement;

  // Overlay dynamic nodes
  private readonly pauseRadioBtn: HTMLButtonElement;
  private readonly pauseMuteBtn: HTMLButtonElement;
  private pauseBusinessList: HTMLElement | null = null;
  private pauseBusinessTitle: HTMLElement | null = null;
  private lastEconomySignature = '';
  private passedNextMission: MissionId | null = null;

  private readonly passedReward: HTMLElement;
  private readonly passedTime: HTMLElement;
  private readonly passedNewRecord: HTMLElement;
  private readonly passedNextBtn: HTMLButtonElement;

  private readonly bustedTitle: HTMLElement;
  private readonly bustedSubtitle: HTMLElement;
  private readonly bustedRetryBtn: HTMLButtonElement;
  private readonly bustedTitleBtn: HTMLButtonElement;

  private readonly victoryCash: HTMLElement;
  private readonly victoryM1Time: HTMLElement;
  private readonly victoryM2Time: HTMLElement;
  private readonly victoryM3Time: HTMLElement;
  private readonly victoryLandmarks: HTMLElement;

  private readonly touchControls: HTMLElement;

  public constructor(root: HTMLElement, callbacks: HudCallbacks, map: WorldMapConfig = KINO_MAP) {
    this.root = root;
    this.callbacks = callbacks;
    this.map = map;

    this.shell = createEl('div', 'kv-ui');

    // 1. Title Screen (z-40)
    const titleParts = this.buildTitleScreen();
    this.titleScreen = titleParts.section;
    this.titleGarageSummary = titleParts.titleGarageSummary;
    this.tutorialCard = titleParts.tutorial;
    this.mission1Card = titleParts.mission1;
    this.mission2Card = titleParts.mission2;
    this.mission3Card = titleParts.mission3;
    this.freeRoamCard = titleParts.freeRoam;

    // 2. Gameplay HUD (z-10 / z-20)
    const hudParts = this.buildGameplayHud();
    this.gameplayHud = hudParts.section;
    this.objectiveTitle = hudParts.objectiveTitle;
    this.stepRow = hudParts.stepRow;
    this.stepProgress = hudParts.stepProgress;
    this.stepDots = hudParts.stepDots;
    this.objectiveLabel = hudParts.objectiveLabel;
    this.objectiveDetail = hudParts.objectiveDetail;
    this.objectiveProgressRow = hudParts.objectiveProgressRow;
    this.objectiveProgressLabel = hudParts.objectiveProgressLabel;
    this.objectiveProgressFill = hudParts.objectiveProgressFill;
    this.districtBadge = hudParts.districtBadge;
    this.landmarksBadge = hudParts.landmarksBadge;
    this.tickerText = hudParts.tickerText;
    this.compassPill = hudParts.compassPill;
    this.compassArrow = hudParts.compassArrow;
    this.compassCue = hudParts.compassCue;
    this.compassDest = hudParts.compassDest;
    this.compassDistance = hudParts.compassDistance;
    this.bannerBox = hudParts.bannerBox;
    this.bannerHeadline = hudParts.bannerHeadline;
    this.bannerSub = hudParts.bannerSub;
    this.wantedContainer = hudParts.wantedContainer;
    this.wantedStars = hudParts.wantedStars;
    this.bustWarning = hudParts.bustWarning;
    this.bustBarFill = hudParts.bustBarFill;
    this.evadeBar = hudParts.evadeBar;
    this.evadeBarTrack = hudParts.evadeBarTrack;
    this.evadeBarFill = hudParts.evadeBarFill;
    this.racePosBadge = hudParts.racePosBadge;
    this.cashValue = hudParts.cashValue;
    this.timerValue = hudParts.timerValue;
    this.timeToggleButton = hudParts.timeToggleButton;
    this.cameraButton = hudParts.cameraButton;
    this.qualityButton = hudParts.qualityButton;
    this.vehiclePrompt = hudParts.vehiclePrompt;
    this.driftComboBadge = hudParts.driftComboBadge;
    this.driftBadge = hudParts.driftBadge;
    this.dialogueBox = hudParts.dialogueBox;
    this.dialogueSpeaker = hudParts.dialogueSpeaker;
    this.dialogueText = hudParts.dialogueText;
    this.speedNumber = hudParts.speedNumber;
    this.nitroTrack = hudParts.nitroTrack;
    this.nitroFill = hudParts.nitroFill;
    this.radioButton = hudParts.radioButton;
    this.radioLabel = hudParts.radioLabel;
    this.weaponPill = hudParts.weaponPill;
    this.voicesButton = hudParts.voicesButton;
    this.muteButton = hudParts.muteButton;
    this.minimapRenderer = new MinimapRenderer(hudParts.minimapCanvas, this.map);

    // 3. Overlays (z-30 / z-40 / z-45)
    const pauseParts = this.buildPauseOverlay();
    this.pauseOverlay = pauseParts.overlay;
    this.pauseMapCanvas = pauseParts.mapCanvas;
    this.pauseRadioBtn = pauseParts.radioBtn;
    this.pauseMuteBtn = pauseParts.muteBtn;

    const passedParts = this.buildMissionPassedOverlay();
    this.missionPassedOverlay = passedParts.overlay;
    this.passedReward = passedParts.reward;
    this.passedTime = passedParts.time;
    this.passedNewRecord = passedParts.newRecord;
    this.passedNextBtn = passedParts.nextBtn;

    const bustedParts = this.buildBustedOverlay();
    this.bustedOverlay = bustedParts.overlay;
    this.bustedTitle = bustedParts.title;
    this.bustedSubtitle = bustedParts.subtitle;
    this.bustedRetryBtn = bustedParts.retryBtn;
    this.bustedTitleBtn = bustedParts.titleBtn;

    const victoryParts = this.buildVictoryOverlay();
    this.victoryOverlay = victoryParts.overlay;
    this.victoryCash = victoryParts.cash;
    this.victoryM1Time = victoryParts.m1Time;
    this.victoryM2Time = victoryParts.m2Time;
    this.victoryM3Time = victoryParts.m3Time;
    this.victoryLandmarks = victoryParts.landmarks;

    const garageParts = this.buildGarageOverlay();
    this.garageOverlay = garageParts.overlay;
    this.garageCarButtons = garageParts.carButtons;
    this.garagePaintButtons = garageParts.paintButtons;
    this.garageAvatarButtons = garageParts.avatarButtons;
    this.garageOutfitButtons = garageParts.outfitButtons;

    this.webglErrorOverlay = this.buildWebglErrorOverlay();

    const touchParts = this.buildTouchControls();
    this.touchControls = touchParts.container;

    this.shell.append(
      this.gameplayHud,
      this.touchControls,
      this.pauseOverlay,
      this.missionPassedOverlay,
      this.bustedOverlay,
      this.victoryOverlay,
      this.titleScreen,
      this.garageOverlay,
      this.webglErrorOverlay,
    );
    this.root.appendChild(this.shell);
    this.syncGarageSelectionUi();
  }

  /** Title screen root, so feature panels can mount into it. */
  public getTitleScreen(): HTMLElement {
    return this.titleScreen;
  }

  public setGarageOpen(open: boolean): void {
    this.garageOpen = open;
    setHidden(this.garageOverlay, !open);
    if (open) {
      setHidden(this.pauseOverlay, true);
    }
  }

  /** Refreshes the pause-menu business ledger (cash, ownership and pending income). */
  public setEconomy(snapshot: EconomySnapshot): void {
    const signature = `${snapshot.cashPesos}|${snapshot.businesses
      .map((b) => `${b.id}:${b.owned ? Math.floor(b.pendingPesos) : 'locked'}`)
      .join(',')}`;
    if (signature === this.lastEconomySignature) {
      return;
    }
    this.lastEconomySignature = signature;
    if (this.pauseBusinessTitle) {
      setText(
        this.pauseBusinessTitle,
        `${LOCALE_KINO.overlays.pause.businesses} · ${formatCop(snapshot.cashPesos)}`,
      );
    }
    if (!this.pauseBusinessList) {
      return;
    }
    this.pauseBusinessList.replaceChildren();
    for (const state of snapshot.businesses) {
      const def = BUSINESSES_1958.find((business) => business.id === state.id);
      if (!def) continue;
      const label = state.owned
        ? `${def.name} · ${LOCALE_KINO.overlays.pause.businessOwned} · +$${Math.floor(state.pendingPesos)}`
        : `${def.name} · $${def.costPesos}`;
      const button = this.makeButton(
        label,
        'kv-btn kv-btn--ghost kv-business-btn',
        `btn-business-${def.id}`,
        () => this.callbacks.onBuyBusiness?.(def.id),
      );
      button.disabled = state.owned;
      this.pauseBusinessList.appendChild(button);
    }
  }

  public setGarageEconomy(ownedCars: readonly PlayerCarKind[], cashPesos: number): void {
    for (const [kind, button] of this.garageCarButtons) {
      const price = CAR_PRICES[kind] ?? 0;
      const owned = ownedCars.includes(kind);
      const name = LOCALE_KINO.garage.cars[kind];
      button.textContent = owned ? name : `${name} · $${price}`;
      button.disabled = !owned && cashPesos < price;
      button.dataset.owned = owned ? 'true' : 'false';
    }
  }

  public setQualityLevel(level: QualityLevel): void {
    this.qualityButton.dataset.quality = level;
    setText(this.qualityButton, `[Q] ${LOCALE_KINO.qualityLabels[level]}`);
  }

  public isGarageOpen(): boolean {
    return this.garageOpen;
  }

  public setMap(map: WorldMapConfig): void {
    this.map = map;
    this.minimapRenderer.setMap(map);
  }

  public setGarageConfig(garage: GarageConfig): void {
    this.garageConfig = { ...garage };
    this.syncGarageSelectionUi();
  }

  public render(
    world: WorldSnapshot,
    mission: MissionSnapshot,
    audio: AudioState,
    cameraMode: CameraMode,
    garage?: GarageConfig,
  ): void {
    if (garage) {
      this.setGarageConfig(garage);
    }

    const mode = mission.mode;
    const showHud = mode !== 'title';

    setHidden(this.titleScreen, mode !== 'title');
    setHidden(this.gameplayHud, !showHud);
    setHidden(this.touchControls, mode !== 'playing');
    setHidden(this.pauseOverlay, mode !== 'paused' || this.garageOpen);
    if (mode === 'paused' && !this.garageOpen) {
      this.renderPauseFullMap(world);
    }
    setHidden(this.missionPassedOverlay, mode !== 'mission_passed');
    setHidden(this.bustedOverlay, mode !== 'busted');
    setHidden(this.victoryOverlay, mode !== 'victory');
    setHidden(this.garageOverlay, !this.garageOpen);

    this.renderVoicesButton(audio);

    if (mode === 'title') {
      this.renderTitleCards(mission);
      return;
    }

    this.renderGameplayHud(world, mission, audio, cameraMode);

    if (mode === 'playing' || mode === 'paused') {
      this.minimapRenderer.render(world, mission);
    }

    if (mode === 'paused') {
      this.renderPauseOverlay(audio);
    } else if (mode === 'mission_passed') {
      this.renderMissionPassedOverlay(mission);
    } else if (mode === 'busted') {
      this.renderBustedOverlay(mission);
    } else if (mode === 'victory') {
      this.renderVictoryOverlay(mission);
    }
  }

  public showWebglError(): void {
    setHidden(this.webglErrorOverlay, false);
  }

  public hideWebglError(): void {
    setHidden(this.webglErrorOverlay, true);
  }

  public dispose(): void {
    for (const binding of this.listeners) {
      binding.target.removeEventListener(binding.type, binding.handler);
    }
    this.listeners.length = 0;
    this.shell.remove();
  }

  private onClick(el: HTMLElement, handler: () => void): void {
    const listener: EventListener = () => handler();
    el.addEventListener('click', listener);
    this.listeners.push({ target: el, type: 'click', handler: listener });
  }

  private renderTitleCards(mission: MissionSnapshot): void {
    this.updateMissionCard(this.tutorialCard, 'sd_m01_tutorial', mission);
    this.updateMissionCard(this.mission1Card, 's1_m01_muelle', mission);
    this.updateMissionCard(this.mission2Card, 's1_m02_corredor', mission);
    this.updateMissionCard(this.mission3Card, 's1_m03_mina', mission);

    const discovered = mission.discoveredLandmarks.length;
    const total = KINO_MAP.landmarks.length;
    setText(this.freeRoamCard.recordBadge, `${LOCALE_KINO.hud.landmarksLabel}: ${discovered}/${total}`);
    setHidden(this.freeRoamCard.statusBadge, discovered < total);
    setText(this.freeRoamCard.statusBadge, LOCALE_KINO.titleScreen.completedBadge);
  }

  private updateMissionCard(
    refs: MissionCardRefs,
    missionId: MissionId,
    mission: MissionSnapshot,
  ): void {
    const bestTime = mission.bestTimes[missionId];
    const completed = mission.completedMissions.includes(missionId);
    const hasRecord = bestTime !== undefined;

    setText(
      refs.recordBadge,
      hasRecord
        ? `${LOCALE_KINO.titleScreen.bestTimePrefix}: ${formatTimer(bestTime)}`
        : `${LOCALE_KINO.titleScreen.noRecord} · ${LOCALE_KINO.titleScreen.emptyTime}`,
    );
    refs.recordBadge.dataset.empty = hasRecord ? 'false' : 'true';
    setHidden(refs.statusBadge, !completed);
    setText(refs.statusBadge, LOCALE_KINO.titleScreen.completedBadge);
  }

  private renderGameplayHud(
    world: WorldSnapshot,
    mission: MissionSnapshot,
    audio: AudioState,
    cameraMode: CameraMode,
  ): void {
    const objective = mission.activeObjective;

    // Top-left: objective, step progress & ticker
    setText(this.objectiveTitle, mission.missionTitle);
    this.renderStepProgress(objective);
    setText(this.objectiveLabel, objective?.label ?? mission.missionTitle);
    setText(this.objectiveDetail, objective?.detail ?? '');
    const progTarget = objective?.progressTarget;
    const hasProgress = typeof progTarget === 'number' && progTarget > 0;
    setHidden(this.objectiveProgressRow, !hasProgress);
    if (hasProgress && objective) {
      const current = Math.max(0, Math.min(progTarget, objective.progressCurrent ?? 0));
      const pct = Math.round((current / progTarget) * 100);
      const unit = objective.progressUnit ? ` ${objective.progressUnit}` : '';
      setText(this.objectiveProgressLabel, `${current} / ${progTarget}${unit}`);
      const widthCss = `${pct}%`;
      if (this.objectiveProgressFill.style.width !== widthCss) {
        this.objectiveProgressFill.style.width = widthCss;
      }
    }
    setText(this.districtBadge, world.currentDistrict);
    setText(
      this.landmarksBadge,
      `${LOCALE_KINO.hud.landmarksLabel} ${mission.discoveredLandmarks.length}/${KINO_MAP.landmarks.length}`,
    );
    setText(this.tickerText, mission.viralTicker);

    // Top-center compass & center-screen checkpoint action banner
    this.renderCompass(world, objective);
    this.renderBanner(mission);

    // Top-right: wanted, bust/evade meters, race pos, cash, timer, time-of-day, camera
    this.renderPoliceStatus(world, mission);
    const raceTotal = world.raceTotalRacers ?? 0;
    const showRacePos = world.racePosition != null && raceTotal > 1;
    setHidden(this.racePosBadge, !showRacePos);
    if (showRacePos && world.racePosition != null) {
      setText(this.racePosBadge, LOCALE_KINO.hud.racePosLabel(world.racePosition, raceTotal));
    }

    setText(this.cashValue, formatCop(mission.cashCop));
    setText(this.timerValue, formatTimer(mission.timerSeconds));
    const isCountdown = Boolean(mission.isCountdown);
    this.timerValue.dataset.countdown = isCountdown ? 'true' : 'false';
    this.timerValue.dataset.urgent = isCountdown && mission.timerSeconds <= 20 ? 'true' : 'false';

    const timeOfDay = mission.timeOfDay ?? 'golden_hour';
    this.timeToggleButton.dataset.time = timeOfDay;
    const clockPrefix = mission.clockLabel ? `${mission.clockLabel} · ` : '';
    const phaseLabel =
      typeof mission.clockHour === 'number'
        ? getPhaseLabelEs(getDayPhase(mission.clockHour))
        : LOCALE_KINO.timeOfDayLabels[timeOfDay];
    setText(this.timeToggleButton, `[T] ${clockPrefix}${phaseLabel}`);
    setText(this.cameraButton, LOCALE_KINO.cameraLabels[cameraMode]);

    // Bottom-center: vehicle-specific [F] prompt, drift combo & score badges, dialogue
    const promptText = formatVehiclePrompt(world);
    setHidden(this.vehiclePrompt, promptText === null);
    if (promptText !== null) {
      setText(this.vehiclePrompt, promptText);
    }

    const driftMultiplier = world.driftComboMultiplier ?? 1;
    const showDriftCombo = driftMultiplier > 1;
    setHidden(this.driftComboBadge, !showDriftCombo);
    if (showDriftCombo) {
      const pendingCop = world.driftBankPendingCop ?? 0;
      const comboLabel = LOCALE_KINO.hud.driftComboLabel(driftMultiplier);
      const comboText =
        pendingCop > 0 ? `${comboLabel} · +${formatCop(pendingCop)}` : comboLabel;
      setText(this.driftComboBadge, comboText);
      this.driftComboBadge.dataset.multiplier = String(driftMultiplier);
    }

    const showDrift = world.player.isDrifting || world.driftScore >= 50;
    setHidden(this.driftBadge, !showDrift);
    if (showDrift) {
      setText(this.driftBadge, `${LOCALE_KINO.hud.driftLabel} ${Math.floor(world.driftScore)}`);
    }

    const dialogue = mission.dialogue;
    setHidden(this.dialogueBox, dialogue === null);
    if (dialogue) {
      setText(this.dialogueSpeaker, LOCALE_KINO.speakers[dialogue.speaker]);
      setText(this.dialogueText, dialogue.text);
    }

    // Bottom-right: speedometer, nitro, radio
    setText(this.speedNumber, String(Math.max(0, Math.round(world.player.speedKmh))));
    const nitroPct = formatNitroPercent(world.player.nitro);
    const nitroWidth = `${nitroPct}%`;
    if (this.nitroFill.style.width !== nitroWidth) {
      this.nitroFill.style.width = nitroWidth;
    }
    this.nitroTrack.setAttribute('aria-valuenow', String(nitroPct));
    this.nitroFill.dataset.boosting = world.player.isBoosting ? 'true' : 'false';

    const radioDisplay = audio.muted
      ? `${audio.stationLabel} (${LOCALE_KINO.hud.audioMutedBadge})`
      : audio.stationLabel;
    setText(this.radioLabel, radioDisplay);
    this.radioButton.dataset.station = audio.station;
    setText(
      this.weaponPill,
      `${LOCALE_KINO.hud.weaponLabel}: ${resolveEquippedItem(world.player.equippedItem).nameEs}`,
    );

    this.muteButton.setAttribute('aria-pressed', String(audio.muted));
    setText(
      this.muteButton,
      audio.muted ? LOCALE_KINO.overlays.pause.toggleUnmute : LOCALE_KINO.overlays.pause.toggleMute,
    );
  }

  private renderVoicesButton(audio: AudioState): void {
    const voicesEnabled = audio.voicesEnabled !== false;
    setText(
      this.voicesButton,
      voicesEnabled ? LOCALE_KINO.hud.voicesOnLabel : LOCALE_KINO.hud.voicesOffLabel,
    );
    this.voicesButton.setAttribute('aria-pressed', String(voicesEnabled));
    this.voicesButton.dataset.enabled = voicesEnabled ? 'true' : 'false';
    const nextVoicesClass = voicesEnabled ? VOICES_BTN_BASE_CLASS : VOICES_BTN_OFF_CLASS;
    if (this.voicesButton.className !== nextVoicesClass) {
      this.voicesButton.className = nextVoicesClass;
    }
  }

  private renderStepProgress(objective: MissionSnapshot['activeObjective']): void {
    const hasSteps = objective !== null && objective.totalSteps > 0;
    setHidden(this.stepRow, !hasSteps);
    if (!hasSteps) {
      return;
    }

    const currentStep = Math.max(1, Math.min(objective.totalSteps, objective.stepIndex + 1));
    setText(this.stepProgress, LOCALE_KINO.hud.stepProgress(currentStep, objective.totalSteps));
    this.stepDots.forEach((dot, idx) => {
      const outOfRange = idx >= objective.totalSteps;
      setHidden(dot, outOfRange);
      if (!outOfRange) {
        dot.dataset.state =
          objective.stepIndex >= objective.totalSteps || idx < objective.stepIndex
            ? 'done'
            : idx === objective.stepIndex
              ? 'current'
              : 'pending';
      }
    });
  }

  private renderCompass(
    world: WorldSnapshot,
    objective: MissionSnapshot['activeObjective'],
  ): void {
    const target = objective?.target ?? null;
    setHidden(this.compassPill, target === null);
    if (!objective || !target) {
      return;
    }

    const bearing =
      typeof objective.bearingDeltaRad === 'number' && Number.isFinite(objective.bearingDeltaRad)
        ? objective.bearingDeltaRad
        : 0;
    const cssRad = Object.is(-bearing, -0) ? 0 : -bearing;
    const transform = `rotate(${cssRad.toFixed(3)}rad)`;
    if (this.compassArrow.style.transform !== transform) {
      this.compassArrow.style.transform = transform;
    }

    setText(this.compassCue, formatTurnCue(bearing));
    const destination = objective.landmarkId
      ? LOCALE_KINO.landmarks[objective.landmarkId]
      : objective.label;
    setText(this.compassDest, destination);

    const rawMeters =
      typeof objective.distanceMeters === 'number' && Number.isFinite(objective.distanceMeters)
        ? objective.distanceMeters
        : Math.hypot(target.x - world.player.x, target.z - world.player.z);
    setText(
      this.compassDistance,
      `${Math.max(0, Math.round(rawMeters))} ${LOCALE_KINO.hud.metersUnit}`,
    );
  }

  private renderBanner(mission: MissionSnapshot): void {
    const activeBanner = mission.mode === 'playing' ? (mission.banner ?? null) : null;
    setHidden(this.bannerBox, activeBanner === null);
    if (!activeBanner) {
      return;
    }
    this.bannerBox.dataset.accent = activeBanner.accent;
    setText(this.bannerHeadline, activeBanner.title);
    setText(this.bannerSub, activeBanner.subtitle);
  }

  private renderPoliceStatus(world: WorldSnapshot, mission: MissionSnapshot): void {
    const stars = world.wantedStars;
    this.wantedContainer.dataset.wanted = String(stars);
    const sirenRedPhase = Math.floor(world.timeSeconds * 5) % 2 === 0;
    this.wantedStars.forEach((starEl, index) => {
      const active = index < stars;
      setText(starEl, active ? '★' : '☆');
      starEl.dataset.active = active ? 'true' : 'false';
      starEl.dataset.phase = active
        ? (index + (sirenRedPhase ? 0 : 1)) % 2 === 0
          ? 'red'
          : 'blue'
        : 'idle';
    });

    const showBust = world.bustProgress > 0.05 && mission.activeMission !== 'free_roam';
    setHidden(this.bustWarning, !showBust);
    if (showBust) {
      const pct = `${Math.round(Math.min(1, world.bustProgress) * 100)}%`;
      if (this.bustBarFill.style.width !== pct) {
        this.bustBarFill.style.width = pct;
      }
    }

    const evadeProgress = world.policeEvadeProgress ?? 0;
    const showEvade =
      world.wantedStars > 0 && evadeProgress > 0.05 && world.bustProgress <= 0.05;
    setHidden(this.evadeBar, !showEvade);
    if (showEvade) {
      const evadePct = Math.round(Math.max(0, Math.min(1, evadeProgress)) * 100);
      const evadeWidth = `${evadePct}%`;
      if (this.evadeBarFill.style.width !== evadeWidth) {
        this.evadeBarFill.style.width = evadeWidth;
      }
      this.evadeBarTrack.setAttribute('aria-valuenow', String(evadePct));
    }
  }

  private renderPauseOverlay(audio: AudioState): void {
    setText(this.pauseRadioBtn, `${LOCALE_KINO.overlays.pause.cycleRadio}: ${audio.stationLabel}`);
    setText(
      this.pauseMuteBtn,
      audio.muted ? LOCALE_KINO.overlays.pause.toggleUnmute : LOCALE_KINO.overlays.pause.toggleMute,
    );
  }

  private renderMissionPassedOverlay(mission: MissionSnapshot): void {
    setText(this.passedReward, formatCop(mission.rewardCop));
    setText(this.passedTime, formatTimer(mission.lastCompletedTimeSeconds));
    setHidden(this.passedNewRecord, !mission.isNewRecord);
    this.passedNextMission = NEXT_STORY_MISSION[mission.activeMission] ?? null;
    setHidden(this.passedNextBtn, this.passedNextMission === null || mission.isChallengeRun === true);
  }

  private renderBustedOverlay(mission: MissionSnapshot): void {
    const reason = mission.failureReason ?? 'busted';
    const copy =
      reason === 'time_up'
        ? LOCALE_KINO.overlays.timeUp
        : reason === 'race_lost'
          ? LOCALE_KINO.overlays.raceLost
          : LOCALE_KINO.overlays.busted;
    this.bustedOverlay.dataset.reason = reason;
    setText(this.bustedTitle, copy.title);
    setText(this.bustedSubtitle, copy.subtitle);
    setText(this.bustedRetryBtn, copy.retry);
    setText(this.bustedTitleBtn, copy.backToTitle);
  }

  private renderVictoryOverlay(mission: MissionSnapshot): void {
    setText(this.victoryCash, formatCop(mission.cashCop));
    setText(
      this.victoryM1Time,
      `${LOCALE_KINO.missions.s1_m01_muelle.title}: ${formatTimer(mission.bestTimes.s1_m01_muelle)}`,
    );
    setText(
      this.victoryM2Time,
      `${LOCALE_KINO.missions.s1_m02_corredor.title}: ${formatTimer(mission.bestTimes.s1_m02_corredor)}`,
    );
    setText(
      this.victoryM3Time,
      `${LOCALE_KINO.missions.s1_m03_mina.title}: ${formatTimer(mission.bestTimes.s1_m03_mina)}`,
    );
    setText(
      this.victoryLandmarks,
      `${mission.discoveredLandmarks.length}/${this.map.landmarks.length}`,
    );
  }

  private buildTitleScreen(): {
    section: HTMLElement;
    titleGarageSummary: HTMLElement;
    tutorial: MissionCardRefs;
    mission1: MissionCardRefs;
    mission2: MissionCardRefs;
    mission3: MissionCardRefs;
    freeRoam: MissionCardRefs;
  } {
    const section = createEl('section', 'kv-screen kv-title-screen', 'title-screen');
    section.setAttribute('aria-label', LOCALE_KINO.brand.title);

    const hero = createEl('header', 'kv-title-hero');
    const title = createEl('h1', 'kv-display-title');
    title.textContent = LOCALE_KINO.brand.title;
    const subtitle = createEl('p', 'kv-display-subtitle');
    subtitle.textContent = LOCALE_KINO.brand.subtitle;
    const tagline = createEl('p', 'kv-display-tagline');
    tagline.textContent = LOCALE_KINO.brand.tagline;
    hero.append(title, subtitle, tagline);

    const titleGarageBtn = createEl(
      'button',
      'kv-btn kv-btn--secondary kv-title-garage-cta',
      'btn-title-garage',
    );
    titleGarageBtn.type = 'button';
    const titleGarageLabel = createEl('span', 'kv-title-garage-label');
    titleGarageLabel.textContent = `[G] ${LOCALE_KINO.garage.title}`;
    const titleGarageSummary = createEl('span', 'kv-title-garage-summary');
    titleGarageBtn.append(titleGarageLabel, titleGarageSummary);
    this.onClick(titleGarageBtn, () => this.callbacks.onToggleGarage?.());

    const missionGrid = createEl('div', 'kv-mission-grid');
    const tutorial = this.createMissionCard('sd_m01_tutorial', 'btn-mission-0', false);
    const mission1 = this.createMissionCard('s1_m01_muelle', 'btn-mission-1', true);
    const mission2 = this.createMissionCard('s1_m02_corredor', 'btn-mission-2', false);
    const mission3 = this.createMissionCard('s1_m03_mina', 'btn-mission-3', false);
    const freeRoam = this.createMissionCard('free_roam', 'btn-free-roam', false);
    missionGrid.append(
      tutorial.button,
      mission1.button,
      mission2.button,
      mission3.button,
      freeRoam.button,
    );

    const controlsPanel = createEl('aside', 'kv-panel kv-controls-card');
    const controlsHeading = createEl('h2', 'kv-controls-title');
    controlsHeading.textContent = LOCALE_KINO.titleScreen.controlsTitle;
    const controlsList = createEl('ul', 'kv-controls-list');

    for (const item of LOCALE_KINO.controls) {
      const li = createEl('li', 'kv-control-row');
      const kbd = createEl('kbd', 'kv-keycap');
      kbd.textContent = item.keys;
      const desc = createEl('span', 'kv-control-action');
      desc.textContent = item.action;
      li.append(kbd, desc);
      controlsList.appendChild(li);
    }
    controlsPanel.append(controlsHeading, controlsList);

    section.append(hero, titleGarageBtn, missionGrid, controlsPanel);
    section.appendChild(this.buildLanguageToggle('title'));

    return { section, titleGarageSummary, tutorial, mission1, mission2, mission3, freeRoam };
  }

  private createMissionCard(
    missionId: MissionId,
    testId: string,
    isPrimary: boolean,
  ): MissionCardRefs {
    const copy = LOCALE_KINO.missions[missionId];
    const button = createEl(
      'button',
      `kv-mission-card ${isPrimary ? 'kv-btn--primary' : 'kv-btn--secondary'}`,
      testId,
    );
    button.type = 'button';

    const header = createEl('div', 'kv-mission-card-header');
    const badge = createEl('span', 'kv-badge');
    badge.textContent = copy.badge;
    const statusBadge = createEl('span', 'kv-badge kv-badge--success');
    statusBadge.hidden = true;
    header.append(badge, statusBadge);

    const heading = createEl('span', 'kv-mission-card-title');
    heading.textContent = copy.title;

    const sub = createEl('span', 'kv-mission-card-subtitle');
    sub.textContent = copy.subtitle;

    const desc = createEl('span', 'kv-mission-card-desc');
    desc.textContent = copy.description;

    const footer = createEl('div', 'kv-mission-card-footer');
    const recordBadge = createEl('span', 'kv-record-badge');
    recordBadge.textContent = `${LOCALE_KINO.titleScreen.noRecord} · ${LOCALE_KINO.titleScreen.emptyTime}`;
    const cta = createEl('span', 'kv-mission-cta');
    cta.textContent = LOCALE_KINO.titleScreen.playCta;
    footer.append(recordBadge, cta);

    button.append(header, heading, sub, desc, footer);
    this.onClick(button, () => this.callbacks.onStartMission(missionId));

    return { button, recordBadge, statusBadge };
  }

  private buildGameplayHud(): {
    section: HTMLElement;
    objectiveTitle: HTMLElement;
    stepRow: HTMLElement;
    stepProgress: HTMLElement;
    stepDots: HTMLSpanElement[];
    objectiveLabel: HTMLElement;
    objectiveDetail: HTMLElement;
    objectiveProgressRow: HTMLElement;
    objectiveProgressLabel: HTMLElement;
    objectiveProgressFill: HTMLElement;
    districtBadge: HTMLElement;
    landmarksBadge: HTMLElement;
    tickerText: HTMLElement;
    compassPill: HTMLElement;
    compassArrow: HTMLElement;
    compassCue: HTMLElement;
    compassDest: HTMLElement;
    compassDistance: HTMLElement;
    bannerBox: HTMLElement;
    bannerHeadline: HTMLElement;
    bannerSub: HTMLElement;
    wantedContainer: HTMLElement;
    wantedStars: HTMLSpanElement[];
    bustWarning: HTMLElement;
    bustBarFill: HTMLElement;
    evadeBar: HTMLElement;
    evadeBarTrack: HTMLElement;
    evadeBarFill: HTMLElement;
    racePosBadge: HTMLElement;
    cashValue: HTMLElement;
    timerValue: HTMLElement;
    timeToggleButton: HTMLButtonElement;
    cameraButton: HTMLButtonElement;
    qualityButton: HTMLButtonElement;
    minimapCanvas: HTMLCanvasElement;
    vehiclePrompt: HTMLElement;
    driftComboBadge: HTMLElement;
    driftBadge: HTMLElement;
    dialogueBox: HTMLElement;
    dialogueSpeaker: HTMLElement;
    dialogueText: HTMLElement;
    speedNumber: HTMLElement;
    nitroTrack: HTMLElement;
    nitroFill: HTMLElement;
    radioButton: HTMLButtonElement;
    radioLabel: HTMLElement;
    weaponPill: HTMLElement;
    voicesButton: HTMLButtonElement;
    muteButton: HTMLButtonElement;
  } {
    const section = createEl('div', 'kv-hud', 'gameplay-hud');
    section.hidden = true;

    // Zone 1: Top-Left (Objective + Step Progress + KinoViral Ticker)
    const topLeft = createEl('div', 'kv-hud-zone kv-hud-top-left');
    const objectivePanel = createEl('div', 'kv-panel kv-objective-panel', 'hud-objective');
    const objectiveHeader = createEl('div', 'kv-objective-header');
    const objectiveTag = createEl('span', 'kv-tag');
    objectiveTag.textContent = LOCALE_KINO.hud.objectiveTag;
    const objectiveTitle = createEl('span', 'kv-objective-mission');
    objectiveHeader.append(objectiveTag, objectiveTitle);

    const stepRow = createEl('div', 'kv-step-row');
    const stepProgress = createEl('span', 'kv-step-badge kv-mono', 'hud-step-progress');
    const stepDotsWrap = createEl('span', 'kv-step-dots');
    stepDotsWrap.setAttribute('aria-hidden', 'true');
    const stepDots: HTMLSpanElement[] = [];
    for (let i = 0; i < MAX_STEP_DOTS; i += 1) {
      const dot = createEl('span', 'kv-step-dot');
      dot.dataset.state = 'pending';
      stepDots.push(dot);
      stepDotsWrap.appendChild(dot);
    }
    stepRow.append(stepProgress, stepDotsWrap);

    const objectiveLabel = createEl('p', 'kv-objective-label');
    const objectiveDetail = createEl('p', 'kv-objective-detail');
    const objectiveProgressRow = createEl('div', 'kv-objective-progress', 'hud-objective-progress');
    objectiveProgressRow.hidden = true;
    const objectiveProgressLabel = createEl('span', 'kv-mono kv-objective-progress-label');
    const objectiveProgressTrack = createEl('div', 'kv-objective-progress-track');
    const objectiveProgressFill = createEl('div', 'kv-objective-progress-fill');
    objectiveProgressTrack.appendChild(objectiveProgressFill);
    objectiveProgressRow.append(objectiveProgressLabel, objectiveProgressTrack);

    const metaRow = createEl('div', 'kv-objective-meta');
    const districtBadge = createEl('span', 'kv-meta-pill', 'hud-district');
    const landmarksBadge = createEl('span', 'kv-meta-pill', 'hud-landmarks');
    metaRow.append(districtBadge, landmarksBadge);
    objectivePanel.append(
      objectiveHeader,
      stepRow,
      objectiveLabel,
      objectiveDetail,
      objectiveProgressRow,
      metaRow,
    );

    const tickerPill = createEl('div', 'kv-ticker-pill', 'hud-ticker');
    const tickerTag = createEl('span', 'kv-ticker-tag');
    tickerTag.textContent = LOCALE_KINO.hud.tickerTag;
    const tickerText = createEl('span', 'kv-ticker-text');
    tickerPill.append(tickerTag, tickerText);
    topLeft.append(objectivePanel, tickerPill);

    // Top-Center: GTA Navigation Compass Pill
    const topCenter = createEl('div', 'kv-hud-zone kv-hud-top-center');
    const compassPill = createEl('div', 'kv-panel kv-compass', 'hud-compass');
    compassPill.hidden = true;
    const compassArrowWrap = createEl('span', 'kv-compass-arrow-wrap');
    compassArrowWrap.setAttribute('aria-hidden', 'true');
    const compassArrow = createEl('span', 'kv-compass-arrow', 'hud-compass-arrow');
    compassArrow.textContent = '';
    compassArrowWrap.appendChild(compassArrow);

    const compassCopy = createEl('div', 'kv-compass-copy');
    const compassCue = createEl('span', 'kv-compass-cue', 'hud-compass-cue');
    const compassDest = createEl('span', 'kv-compass-dest', 'hud-compass-dest');
    compassCopy.append(compassCue, compassDest);

    const compassDistance = createEl('span', 'kv-mono kv-compass-distance', 'hud-distance');
    compassPill.append(compassArrowWrap, compassCopy, compassDistance);
    topCenter.appendChild(compassPill);

    // Center-Screen GTA Action Checkpoint Banner (passive, pointer-events: none)
    const bannerBox = createEl('div', 'kv-banner', 'hud-banner');
    bannerBox.setAttribute('role', 'status');
    bannerBox.setAttribute('aria-live', 'polite');
    bannerBox.dataset.accent = 'gold';
    bannerBox.hidden = true;
    const bannerHeadline = createEl('p', 'kv-banner-headline');
    const bannerSub = createEl('p', 'kv-banner-sub');
    bannerBox.append(bannerHeadline, bannerSub);

    // Zone 2: Top-Right (Wanted + Bust/Evade Meter + Cash + Timer + Interactive Controls)
    const topRight = createEl('div', 'kv-hud-zone kv-hud-top-right');
    const statusPanel = createEl('div', 'kv-panel kv-status-panel');

    const wantedContainer = createEl('div', 'kv-wanted-row', 'hud-wanted');
    wantedContainer.setAttribute('role', 'status');
    wantedContainer.setAttribute('aria-label', LOCALE_KINO.hud.wantedLabel);
    const wantedLabel = createEl('span', 'kv-wanted-label');
    wantedLabel.textContent = LOCALE_KINO.hud.wantedLabel;
    const starsWrap = createEl('span', 'kv-wanted-stars');
    const wantedStars: HTMLSpanElement[] = [];
    for (let i = 0; i < 5; i++) {
      const star = createEl('span', 'kv-star');
      star.textContent = '☆';
      star.dataset.active = 'false';
      wantedStars.push(star);
      starsWrap.appendChild(star);
    }
    wantedContainer.append(wantedLabel, starsWrap);

    const bustWarning = createEl('div', 'kv-bust-warning', 'hud-bust-warning');
    bustWarning.hidden = true;
    const bustText = createEl('span', 'kv-bust-text');
    bustText.textContent = LOCALE_KINO.hud.bustWarning;
    const bustBarTrack = createEl('div', 'kv-bust-track');
    const bustBarFill = createEl('div', 'kv-bust-fill');
    bustBarTrack.appendChild(bustBarFill);
    bustWarning.append(bustText, bustBarTrack);

    const evadeBar = createEl('div', 'kv-evade-bar', 'hud-evade-bar');
    evadeBar.hidden = true;
    const evadeText = createEl('span', 'kv-evade-text');
    evadeText.textContent = LOCALE_KINO.hud.evadingPoliceLabel;
    const evadeBarTrack = createEl('div', 'kv-evade-track');
    evadeBarTrack.setAttribute('role', 'progressbar');
    evadeBarTrack.setAttribute('aria-label', LOCALE_KINO.hud.evadingPoliceLabel);
    evadeBarTrack.setAttribute('aria-valuemin', '0');
    evadeBarTrack.setAttribute('aria-valuemax', '100');
    evadeBarTrack.setAttribute('aria-valuenow', '0');
    const evadeBarFill = createEl('div', 'kv-evade-fill');
    evadeBarTrack.appendChild(evadeBarFill);
    evadeBar.append(evadeText, evadeBarTrack);

    const telemetryRow = createEl('div', 'kv-telemetry-row');
    const racePosBadge = createEl('span', 'kv-mono kv-race-pos', 'hud-race-pos');
    racePosBadge.hidden = true;
    const cashValue = createEl('span', 'kv-mono kv-cash', 'hud-cash');
    const timerValue = createEl('span', 'kv-mono kv-timer', 'hud-timer');
    telemetryRow.append(racePosBadge, cashValue, timerValue);

    statusPanel.append(wantedContainer, bustWarning, evadeBar, telemetryRow);

    const quickActions = createEl('div', 'kv-quick-actions');
    const garageButton = createEl(
      'button',
      'kv-btn kv-btn--ghost kv-btn--compact kv-garage-pill',
      'btn-garage',
    );
    garageButton.type = 'button';
    garageButton.textContent = LOCALE_KINO.hud.garageHint;
    garageButton.setAttribute('aria-label', LOCALE_KINO.garage.title);
    this.onClick(garageButton, () => this.callbacks.onToggleGarage?.());

    const timeToggleButton = createEl(
      'button',
      'kv-btn kv-btn--ghost kv-btn--compact',
      'btn-time-toggle',
    );
    timeToggleButton.type = 'button';
    timeToggleButton.dataset.time = 'golden_hour';
    timeToggleButton.textContent = `[T] ${LOCALE_KINO.timeOfDayLabels.golden_hour}`;
    timeToggleButton.setAttribute('aria-label', LOCALE_KINO.hud.timeToggleHint);
    this.onClick(timeToggleButton, () => this.callbacks.onToggleTimeOfDay?.());

    const cameraButton = createEl('button', 'kv-btn kv-btn--ghost kv-btn--compact', 'btn-camera');
    cameraButton.type = 'button';
    cameraButton.textContent = LOCALE_KINO.cameraLabels.chase;
    this.onClick(cameraButton, () => this.callbacks.onCycleCamera());

    const pauseButton = createEl('button', 'kv-btn kv-btn--ghost kv-btn--compact', 'btn-pause');
    pauseButton.type = 'button';
    pauseButton.textContent = LOCALE_KINO.hud.pauseHint;
    this.onClick(pauseButton, () => this.callbacks.onTogglePause());
    const qualityButton = createEl(
      'button',
      'kv-btn kv-btn--ghost kv-btn--compact',
      'btn-quality',
    );
    qualityButton.type = 'button';
    qualityButton.setAttribute('aria-label', LOCALE_KINO.hud.qualityHint);
    this.onClick(qualityButton, () => this.callbacks.onCycleQuality?.());

    quickActions.append(garageButton, timeToggleButton, cameraButton, qualityButton, pauseButton);

    topRight.append(statusPanel, quickActions);

    // Zone 3: Bottom-Left (2D GPS Minimap)
    const bottomLeft = createEl('div', 'kv-hud-zone kv-hud-bottom-left');
    const minimapFrame = createEl('div', 'kv-panel kv-minimap-frame');
    const minimapCanvas = createEl('canvas', 'kv-minimap-canvas', 'minimap-canvas');
    minimapCanvas.width = 180;
    minimapCanvas.height = 132;
    minimapCanvas.setAttribute('aria-label', LOCALE_KINO.brand.cityName);
    minimapFrame.appendChild(minimapCanvas);
    bottomLeft.appendChild(minimapFrame);

    // Zone 4: Bottom-Center (Context Prompt + Drift Combo + Drift + Dialogue Toast)
    const bottomCenter = createEl('div', 'kv-hud-zone kv-hud-bottom-center');
    const vehiclePrompt = createEl('div', 'kv-prompt-pill', 'hud-vehicle-prompt');
    vehiclePrompt.hidden = true;
    const driftComboBadge = createEl('div', 'kv-badge kv-drift-combo', 'hud-drift-combo');
    driftComboBadge.hidden = true;
    const driftBadge = createEl('div', 'kv-badge kv-drift-badge', 'hud-drift');
    driftBadge.hidden = true;

    const dialogueBox = createEl('div', 'kv-panel kv-dialogue-toast', 'hud-dialogue');
    dialogueBox.setAttribute('aria-live', 'polite');
    dialogueBox.hidden = true;
    const dialogueSpeaker = createEl('span', 'kv-dialogue-speaker');
    const dialogueText = createEl('p', 'kv-dialogue-text');
    dialogueBox.append(dialogueSpeaker, dialogueText);
    bottomCenter.append(driftComboBadge, driftBadge, vehiclePrompt, dialogueBox);

    // Zone 5: Bottom-Right (Speedometer + Nitro + Radio FM + Hints)
    const bottomRight = createEl('div', 'kv-hud-zone kv-hud-bottom-right');
    const drivePanel = createEl('div', 'kv-panel kv-drive-panel');

    const speedWrap = createEl('div', 'kv-speed-readout', 'hud-speed');
    const speedNumber = createEl('span', 'kv-mono kv-speed-number');
    speedNumber.textContent = '0';
    const speedUnit = createEl('span', 'kv-speed-unit');
    speedUnit.textContent = LOCALE_KINO.hud.speedUnit;
    speedWrap.append(speedNumber, speedUnit);

    const nitroWrap = createEl('div', 'kv-nitro-wrap', 'hud-nitro');
    const nitroLabel = createEl('span', 'kv-nitro-label');
    nitroLabel.textContent = LOCALE_KINO.hud.nitroLabel;
    const nitroTrack = createEl('div', 'kv-nitro-track');
    nitroTrack.setAttribute('role', 'progressbar');
    nitroTrack.setAttribute('aria-label', LOCALE_KINO.hud.nitroLabel);
    nitroTrack.setAttribute('aria-valuemin', '0');
    nitroTrack.setAttribute('aria-valuemax', '100');
    nitroTrack.setAttribute('aria-valuenow', '100');
    const nitroFill = createEl('div', 'kv-nitro-fill');
    nitroFill.style.width = '100%';
    nitroTrack.appendChild(nitroFill);
    nitroWrap.append(nitroLabel, nitroTrack);

    drivePanel.append(speedWrap, nitroWrap);

    const audioRow = createEl('div', 'kv-audio-row');
    const weaponPill = createEl('div', 'kv-weapon-pill', 'hud-weapon');
    weaponPill.textContent = LOCALE_KINO.hud.weaponLabel;
    const radioButton = createEl('button', 'kv-radio-pill', 'hud-radio');
    radioButton.type = 'button';
    const radioLabel = createEl('span', 'kv-radio-label');
    radioLabel.textContent = LOCALE_KINO.radio.radio_kino;
    radioButton.appendChild(radioLabel);
    this.onClick(radioButton, () => this.callbacks.onCycleRadio());

    const voicesButton = createEl('button', VOICES_BTN_BASE_CLASS, 'btn-voices');
    voicesButton.type = 'button';
    voicesButton.textContent = LOCALE_KINO.hud.voicesOnLabel;
    voicesButton.setAttribute('aria-pressed', 'true');
    voicesButton.dataset.enabled = 'true';
    this.onClick(voicesButton, () => this.callbacks.onToggleVoices?.());

    const muteButton = createEl('button', 'kv-btn kv-btn--ghost kv-btn--compact', 'btn-mute');
    muteButton.type = 'button';
    muteButton.textContent = LOCALE_KINO.overlays.pause.toggleMute;
    this.onClick(muteButton, () => this.callbacks.onToggleMute());
    audioRow.append(radioButton, voicesButton, muteButton);

    const hints = createEl('div', 'kv-hud-hints', 'hud-hints');
    const hintTexts = [
      LOCALE_KINO.hud.hornHint,
      LOCALE_KINO.hud.garageHint,
      LOCALE_KINO.hud.radioHint,
      LOCALE_KINO.hud.cameraHint,
      LOCALE_KINO.hud.pauseHint,
    ];
    for (const text of hintTexts) {
      const span = createEl('span', 'kv-keycap');
      span.textContent = text;
      hints.appendChild(span);
    }

    bottomRight.append(drivePanel, weaponPill, audioRow, hints);
    section.append(topLeft, topCenter, topRight, bannerBox, bottomLeft, bottomCenter, bottomRight);

    return {
      section,
      objectiveTitle,
      stepRow,
      stepProgress,
      stepDots,
      objectiveLabel,
      objectiveDetail,
      objectiveProgressRow,
      objectiveProgressLabel,
      objectiveProgressFill,
      districtBadge,
      landmarksBadge,
      tickerText,
      compassPill,
      compassArrow,
      compassCue,
      compassDest,
      compassDistance,
      bannerBox,
      bannerHeadline,
      bannerSub,
      wantedContainer,
      wantedStars,
      bustWarning,
      bustBarFill,
      evadeBar,
      evadeBarTrack,
      evadeBarFill,
      racePosBadge,
      cashValue,
      timerValue,
      timeToggleButton,
      cameraButton,
      qualityButton,
      minimapCanvas,
      vehiclePrompt,
      driftComboBadge,
      driftBadge,
      dialogueBox,
      dialogueSpeaker,
      dialogueText,
      speedNumber,
      nitroTrack,
      nitroFill,
      radioButton,
      radioLabel,
      weaponPill,
      voicesButton,
      muteButton,
    };
  }

  private buildPauseOverlay(): {
    overlay: HTMLElement;
    mapCanvas: HTMLCanvasElement;
    radioBtn: HTMLButtonElement;
    muteBtn: HTMLButtonElement;
  } {
    const copy = LOCALE_KINO.overlays.pause;
    const overlay = createEl('div', 'kv-overlay kv-overlay--modal', 'pause-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    const modal = createEl('div', 'kv-panel kv-modal');
    const title = createEl('h2', 'kv-modal-title');
    title.textContent = copy.title;
    const subtitle = createEl('p', 'kv-modal-subtitle');
    subtitle.textContent = 'Mapa 1:1 de Bahía de Kino · Opciones del juego';

    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = 440;
    mapCanvas.height = 250;
    mapCanvas.style.width = '100%';
    mapCanvas.style.maxWidth = '440px';
    mapCanvas.style.height = 'auto';
    mapCanvas.style.borderRadius = '10px';
    mapCanvas.style.border = '1px solid rgba(255, 184, 0, 0.35)';
    mapCanvas.style.margin = '8px auto 12px';
    mapCanvas.style.display = 'block';
    mapCanvas.setAttribute('aria-label', 'Mapa completo de Bahía de Kino');

    const actions = createEl('div', 'kv-modal-actions');
    const resumeBtn = this.makeButton(copy.resume, 'kv-btn kv-btn--primary', 'btn-resume', () =>
      this.callbacks.onResume(),
    );
    const restartBtn = this.makeButton(copy.restart, 'kv-btn kv-btn--secondary', 'btn-restart', () =>
      this.callbacks.onRestart(),
    );
    const radioBtn = this.makeButton(
      copy.cycleRadio,
      'kv-btn kv-btn--ghost',
      'btn-pause-radio',
      () => this.callbacks.onCycleRadio(),
    );
    const muteBtn = this.makeButton(
      copy.toggleMute,
      'kv-btn kv-btn--ghost',
      'btn-pause-mute',
      () => this.callbacks.onToggleMute(),
    );
    const titleBtn = this.makeButton(
      copy.backToTitle,
      'kv-btn kv-btn--ghost',
      'btn-pause-title',
      () => this.callbacks.onReturnTitle(),
    );

    actions.append(resumeBtn, restartBtn, radioBtn, muteBtn, titleBtn);

    const businessSection = createEl('section', 'kv-pause-businesses', 'pause-businesses');
    const businessTitle = createEl('h3', 'kv-pause-businesses-title');
    businessTitle.textContent = LOCALE_KINO.overlays.pause.businesses;
    const businessList = createEl('div', 'kv-pause-business-list');
    businessSection.append(businessTitle, businessList);
    this.pauseBusinessTitle = businessTitle;
    this.pauseBusinessList = businessList;

    modal.append(title, subtitle, mapCanvas, businessSection, actions, this.buildLanguageToggle('pause'));
    overlay.appendChild(modal);

    return { overlay, mapCanvas, radioBtn, muteBtn };
  }

  private renderPauseFullMap(world: WorldSnapshot): void {
    const ctx = this.pauseMapCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.pauseMapCanvas.width;
    const h = this.pauseMapCanvas.height;
    const half = KINO_MAP.worldHalfSize;
    const toX = (wx: number): number => ((wx + half) / (half * 2)) * w;
    const toY = (wz: number): number => ((wz + half) / (half * 2)) * h;

    // Ocean background
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, w, h);

    // Dry land polygon
    if (KINO_LAND_POLYGON.length >= 3) {
      ctx.fillStyle = '#261b14';
      ctx.beginPath();
      KINO_LAND_POLYGON.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(toX(pt.x), toY(pt.z));
        else ctx.lineTo(toX(pt.x), toY(pt.z));
      });
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Inland Sonora east of the Kino coastline (Costa Agrícola + Hermosillo).
    const inlandX = toX(1490);
    ctx.fillStyle = '#261b14';
    ctx.fillRect(inlandX, 0, w - inlandX, h);

    // Parks
    for (const park of KINO_MAP.parks ?? []) {
      if (park.polygon.length < 3) continue;
      ctx.fillStyle = park.kind === 'water_park' ? 'rgba(25,167,206,0.55)' : 'rgba(77,155,86,0.6)';
      ctx.beginPath();
      park.polygon.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(toX(pt.x), toY(pt.z));
        else ctx.lineTo(toX(pt.x), toY(pt.z));
      });
      ctx.closePath();
      ctx.fill();
    }

    // All 1:1 roads
    ctx.strokeStyle = 'rgba(248, 247, 255, 0.35)';
    ctx.lineWidth = 1.1;
    for (const road of KINO_MAP.roads) {
      ctx.beginPath();
      ctx.moveTo(toX(road.start.x), toY(road.start.z));
      ctx.lineTo(toX(road.end.x), toY(road.end.z));
      ctx.stroke();
    }

    // Ferrocarril Kino <-> Hillo rail line (z = -580)
    ctx.strokeStyle = '#c9972c';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(toX(-1400), toY(-580));
    ctx.lineTo(toX(1400), toY(-580));
    ctx.stroke();
    ctx.setLineDash([]);

    // Muelle pier
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(toX(KINO_BAKED_PIER.startX), toY(KINO_BAKED_PIER.startZ));
    ctx.lineTo(toX(KINO_BAKED_PIER.endX), toY(KINO_BAKED_PIER.endZ));
    ctx.stroke();

    // Safehouse & Minigame zones
    for (const zone of KINO_INTERACTIVE_ZONES) {
      const zx = toX(zone.x);
      const zy = toY(zone.z);
      ctx.fillStyle = zone.kind === 'safehouse' ? '#ffb800' : '#00f0ff';
      ctx.beginPath();
      ctx.arc(zx, zy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player marker
    const px = toX(world.player.x);
    const py = toY(world.player.z);
    ctx.fillStyle = '#ff2e93';
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private buildMissionPassedOverlay(): {
    overlay: HTMLElement;
    reward: HTMLElement;
    time: HTMLElement;
    newRecord: HTMLElement;
    nextBtn: HTMLButtonElement;
  } {
    const copy = LOCALE_KINO.overlays.missionPassed;
    const overlay = createEl('div', 'kv-overlay kv-overlay--banner', 'mission-passed-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    const modal = createEl('div', 'kv-panel kv-modal kv-modal--success');
    const title = createEl('h2', 'kv-banner-title kv-banner-title--success');
    title.textContent = copy.title;
    const subtitle = createEl('p', 'kv-modal-subtitle');
    subtitle.textContent = copy.subtitle;

    const newRecord = createEl('span', 'kv-badge kv-badge--warning', 'badge-new-record');
    newRecord.textContent = copy.newRecordBadge;
    newRecord.hidden = true;

    const stats = createEl('dl', 'kv-stats-grid');
    const rewardLabel = createEl('dt');
    rewardLabel.textContent = copy.rewardLabel;
    const reward = createEl('dd', 'kv-mono', 'passed-reward');
    const timeLabel = createEl('dt');
    timeLabel.textContent = copy.timeLabel;
    const time = createEl('dd', 'kv-mono', 'passed-time');
    stats.append(rewardLabel, reward, timeLabel, time);

    const actions = createEl('div', 'kv-modal-actions');
    const nextBtn = this.makeButton(
      copy.nextMission,
      'kv-btn kv-btn--primary',
      'btn-next-mission',
      () => {
        const next = this.passedNextMission;
        if (next) this.callbacks.onStartMission(next);
      },
    );
    const freeRoamBtn = this.makeButton(
      copy.freeRoam,
      'kv-btn kv-btn--secondary',
      'btn-passed-free-roam',
      () => this.callbacks.onStartMission('free_roam'),
    );
    const titleBtn = this.makeButton(
      copy.backToTitle,
      'kv-btn kv-btn--ghost',
      'btn-passed-title',
      () => this.callbacks.onReturnTitle(),
    );

    actions.append(nextBtn, freeRoamBtn, titleBtn);
    modal.append(title, subtitle, newRecord, stats, actions);
    overlay.appendChild(modal);

    return { overlay, reward, time, newRecord, nextBtn };
  }

  private buildBustedOverlay(): {
    overlay: HTMLElement;
    title: HTMLElement;
    subtitle: HTMLElement;
    retryBtn: HTMLButtonElement;
    titleBtn: HTMLButtonElement;
  } {
    const copy = LOCALE_KINO.overlays.busted;
    const overlay = createEl('div', 'kv-overlay kv-overlay--modal', 'busted-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    const modal = createEl('div', 'kv-panel kv-modal kv-modal--busted');
    const title = createEl('h2', 'kv-banner-title kv-banner-title--busted');
    title.textContent = copy.title;
    const subtitle = createEl('p', 'kv-modal-subtitle');
    subtitle.textContent = copy.subtitle;

    const actions = createEl('div', 'kv-modal-actions');
    const retryBtn = this.makeButton(
      copy.retry,
      'kv-btn kv-btn--primary',
      'btn-busted-retry',
      () => this.callbacks.onRestart(),
    );
    const titleBtn = this.makeButton(
      copy.backToTitle,
      'kv-btn kv-btn--ghost',
      'btn-busted-title',
      () => this.callbacks.onReturnTitle(),
    );

    actions.append(retryBtn, titleBtn);
    modal.append(title, subtitle, actions);
    overlay.appendChild(modal);
    return { overlay, title, subtitle, retryBtn, titleBtn };
  }

  private buildVictoryOverlay(): {
    overlay: HTMLElement;
    cash: HTMLElement;
    m1Time: HTMLElement;
    m2Time: HTMLElement;
    m3Time: HTMLElement;
    landmarks: HTMLElement;
  } {
    const copy = LOCALE_KINO.overlays.victory;
    const overlay = createEl('section', 'kv-screen kv-victory-screen', 'victory-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    const modal = createEl('div', 'kv-panel kv-modal kv-modal--victory');
    const title = createEl('h2', 'kv-display-title');
    title.textContent = copy.title;
    const subtitle = createEl('p', 'kv-modal-subtitle');
    subtitle.textContent = copy.subtitle;

    const stats = createEl('dl', 'kv-stats-grid');
    const cashLabel = createEl('dt');
    cashLabel.textContent = copy.totalCashLabel;
    const cash = createEl('dd', 'kv-mono', 'victory-cash');

    const timesLabel = createEl('dt');
    timesLabel.textContent = copy.bestTimesLabel;
    const timesWrap = createEl('dd', 'kv-mono kv-victory-times');
    const m1Time = createEl('span', 'kv-victory-time-row');
    const m2Time = createEl('span', 'kv-victory-time-row');
    const m3Time = createEl('span', 'kv-victory-time-row');
    timesWrap.append(m1Time, m2Time, m3Time);

    const landmarksLabel = createEl('dt');
    landmarksLabel.textContent = copy.landmarksLabel;
    const landmarks = createEl('dd', 'kv-mono', 'victory-landmarks');
    stats.append(cashLabel, cash, timesLabel, timesWrap, landmarksLabel, landmarks);

    const actions = createEl('div', 'kv-modal-actions');
    const freeRoamBtn = this.makeButton(
      copy.freeRoamCta,
      'kv-btn kv-btn--primary',
      'btn-victory-free-roam',
      () => this.callbacks.onStartMission('free_roam'),
    );
    const replayBtn = this.makeButton(
      copy.replayCta,
      'kv-btn kv-btn--secondary',
      'btn-victory-replay',
      () => this.callbacks.onStartMission('s1_m01_muelle'),
    );
    const titleBtn = this.makeButton(
      copy.backToTitle,
      'kv-btn kv-btn--ghost',
      'btn-victory-title',
      () => this.callbacks.onReturnTitle(),
    );

    actions.append(freeRoamBtn, replayBtn, titleBtn);
    modal.append(title, subtitle, stats, actions);
    overlay.appendChild(modal);

    return { overlay, cash, m1Time, m2Time, m3Time, landmarks };
  }

  private buildGarageOverlay(): {
    overlay: HTMLElement;
    carButtons: ReadonlyMap<PlayerCarKind, HTMLButtonElement>;
    paintButtons: readonly GaragePaintButtonRef[];
    avatarButtons: ReadonlyMap<CharacterAvatarId, HTMLButtonElement>;
    outfitButtons: ReadonlyMap<OutfitId, HTMLButtonElement>;
  } {
    const copy = LOCALE_KINO.garage;
    const overlay = createEl('div', 'kv-overlay kv-overlay--garage', 'garage-panel');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', copy.title);
    overlay.hidden = true;

    const modal = createEl('div', 'kv-panel kv-modal kv-modal--garage');
    const title = createEl('h2', 'kv-modal-title');
    title.textContent = copy.title;
    const subtitle = createEl('p', 'kv-modal-subtitle');
    subtitle.textContent = copy.subtitle;

    // 1. Fast Sonoran cars, classic Kino "pique" fleet, and motos (scrollable grid)
    const carsGroup = createEl('div', 'kv-garage-group kv-garage-group--cars');
    carsGroup.setAttribute('role', 'group');
    const carButtons = new Map<PlayerCarKind, HTMLButtonElement>();
    for (const carKind of GARAGE_CAR_ORDER) {
      const btn = createEl('button', 'kv-btn kv-garage-option', `garage-car-${carKind}`);
      btn.type = 'button';
      btn.textContent = copy.cars[carKind];
      btn.setAttribute('aria-pressed', 'false');
      this.onClick(btn, () => this.selectGaragePatch({ carKind }));
      carButtons.set(carKind, btn);
      carsGroup.appendChild(btn);
    }

    // 2. Kino Paint & Neon Swatches
    const paintsGroup = createEl('div', 'kv-garage-group kv-garage-group--paints');
    paintsGroup.setAttribute('role', 'group');
    const paintButtons: GaragePaintButtonRef[] = [];
    copy.paints.forEach((preset, index) => {
      const btn = createEl('button', 'kv-btn kv-garage-swatch', `garage-paint-${index}`);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', 'false');
      const dot = createEl('span', 'kv-garage-swatch-dot');
      dot.dataset.paintId = preset.id;
      dot.style.background = `#${preset.paintHex.toString(16).padStart(6, '0')}`;
      dot.style.boxShadow = `0 0 10px #${preset.neonHex.toString(16).padStart(6, '0')}`;
      dot.setAttribute('aria-hidden', 'true');
      const label = createEl('span', 'kv-garage-swatch-label');
      label.textContent = preset.label;
      btn.append(dot, label);
      this.onClick(btn, () =>
        this.selectGaragePatch({ paintHex: preset.paintHex, neonHex: preset.neonHex }),
      );
      paintButtons.push({ button: btn, paintHex: preset.paintHex, neonHex: preset.neonHex });
      paintsGroup.appendChild(btn);
    });

    // 3. 2 Protagonists
    const avatarsGroup = createEl('div', 'kv-garage-group kv-garage-group--avatars');
    avatarsGroup.setAttribute('role', 'group');
    const avatarButtons = new Map<CharacterAvatarId, HTMLButtonElement>();
    for (const avatar of GARAGE_AVATAR_ORDER) {
      const btn = createEl('button', 'kv-btn kv-garage-option', `garage-avatar-${avatar}`);
      btn.type = 'button';
      btn.textContent = copy.avatars[avatar];
      btn.setAttribute('aria-pressed', 'false');
      this.onClick(btn, () => this.selectGaragePatch({ avatar }));
      avatarButtons.set(avatar, btn);
      avatarsGroup.appendChild(btn);
    }

    // 4. 5 Kino Outfits / Jerseys
    const outfitsGroup = createEl('div', 'kv-garage-group kv-garage-group--outfits');
    outfitsGroup.setAttribute('role', 'group');
    const outfitButtons = new Map<OutfitId, HTMLButtonElement>();
    for (const outfit of GARAGE_OUTFIT_ORDER) {
      const btn = createEl('button', 'kv-btn kv-garage-option', `garage-outfit-${outfit}`);
      btn.type = 'button';
      btn.textContent = copy.outfits[outfit];
      btn.setAttribute('aria-pressed', 'false');
      this.onClick(btn, () => this.selectGaragePatch({ outfit }));
      outfitButtons.set(outfit, btn);
      outfitsGroup.appendChild(btn);
    }

    const actions = createEl('div', 'kv-modal-actions');
    const closeBtn = this.makeButton(
      `${copy.applyCta} · ${copy.closeCta}`,
      'kv-btn kv-btn--primary',
      'btn-garage-close',
      () => {
        if (this.callbacks.onToggleGarage) {
          this.callbacks.onToggleGarage();
        } else {
          this.setGarageOpen(false);
        }
      },
    );
    actions.appendChild(closeBtn);

    modal.append(title, subtitle, carsGroup, paintsGroup, avatarsGroup, outfitsGroup, actions);
    overlay.appendChild(modal);

    return { overlay, carButtons, paintButtons, avatarButtons, outfitButtons };
  }

  private selectGaragePatch(patch: Partial<GarageConfig>): void {
    const next: GarageConfig = {
      ...this.garageConfig,
      ...patch,
    };
    this.garageConfig = next;
    this.syncGarageSelectionUi();
    this.callbacks.onUpdateGarage?.({ ...next });
  }

  private syncGarageSelectionUi(): void {
    const carLabel = LOCALE_KINO.garage.cars[this.garageConfig.carKind];
    const avatarLabel = LOCALE_KINO.speakers[this.garageConfig.avatar];
    setText(this.titleGarageSummary, `${carLabel} · ${avatarLabel}`);

    for (const [carKind, btn] of this.garageCarButtons) {
      const selected = carKind === this.garageConfig.carKind;
      btn.dataset.selected = selected ? 'true' : 'false';
      btn.setAttribute('aria-pressed', String(selected));
    }

    for (const entry of this.garagePaintButtons) {
      const selected = entry.paintHex === this.garageConfig.paintHex;
      entry.button.dataset.selected = selected ? 'true' : 'false';
      entry.button.setAttribute('aria-pressed', String(selected));
    }

    for (const [avatar, btn] of this.garageAvatarButtons) {
      const selected = avatar === this.garageConfig.avatar;
      btn.dataset.selected = selected ? 'true' : 'false';
      btn.setAttribute('aria-pressed', String(selected));
    }

    for (const [outfit, btn] of this.garageOutfitButtons) {
      const selected = outfit === this.garageConfig.outfit;
      btn.dataset.selected = selected ? 'true' : 'false';
      btn.setAttribute('aria-pressed', String(selected));
    }
  }

  private buildWebglErrorOverlay(): HTMLElement {
    const copy = LOCALE_KINO.overlays.webglError;
    const overlay = createEl('div', 'kv-overlay kv-overlay--error', 'webgl-error-overlay');
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    const card = createEl('div', 'kv-panel kv-modal kv-modal--error');
    const title = createEl('h2', 'kv-modal-title');
    title.textContent = copy.title;
    const message = createEl('p', 'kv-modal-subtitle');
    message.textContent = copy.message;
    const retryBtn = this.makeButton(
      copy.retry,
      'kv-btn kv-btn--primary',
      'btn-retry-webgl',
      () => this.callbacks.onRetryWebgl(),
    );

    card.append(title, message, retryBtn);
    overlay.appendChild(card);
    return overlay;
  }

  /** `ES | EN` segmented toggle (title corner and pause menu). City copy and voices stay Spanish. */
  private buildLanguageToggle(placement: 'title' | 'pause'): HTMLElement {
    const copy = LOCALE_KINO.languageToggle;
    const group = createEl('div', `kv-lang-toggle kv-lang-toggle--${placement}`, `lang-toggle-${placement}`);
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', copy.label);
    group.title = copy.note;
    const options: ReadonlyArray<{ lang: Language; label: string; name: string }> = [
      { lang: 'es', label: copy.es, name: copy.esName },
      { lang: 'en', label: copy.en, name: copy.enName },
    ];
    for (const option of options) {
      const suffix = placement === 'title' ? '' : `-${placement}`;
      const button = this.makeButton(option.label, 'kv-lang-option', `btn-lang-${option.lang}${suffix}`, () =>
        this.callbacks.onSwitchLanguage?.(option.lang),
      );
      button.lang = option.lang;
      button.setAttribute('aria-label', option.name);
      button.setAttribute('aria-pressed', String(option.lang === ACTIVE_LANGUAGE));
      group.appendChild(button);
    }
    return group;
  }

  private buildTouchControls(): { container: HTMLElement; knob: HTMLElement } {
    const container = createEl('div', 'kv-touch-controls', 'touch-controls');
    container.setAttribute('aria-label', 'Controles táctiles');
    container.hidden = true;

    const stick = createEl('div', 'kv-touch-stick', 'touch-stick');
    stick.setAttribute('role', 'group');
    stick.setAttribute('aria-label', 'Palanca de movimiento');
    const knob = createEl('div', 'kv-touch-stick-knob');
    knob.setAttribute('aria-hidden', 'true');
    stick.appendChild(knob);

    const radius = 44;
    let activePointer: number | null = null;

    const updateFromEvent = (event: PointerEvent): void => {
      const rect = stick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = event.clientX - cx;
      let dy = event.clientY - cy;
      const length = Math.hypot(dx, dy);
      if (length > radius) {
        dx = (dx / length) * radius;
        dy = (dy / length) * radius;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.callbacks.onTouchMove?.(dx / radius, dy / radius);
    };
    const end = (event: PointerEvent): void => {
      if (activePointer !== null && event.pointerId !== activePointer) return;
      activePointer = null;
      knob.style.transform = '';
      this.callbacks.onTouchMove?.(0, 0);
    };

    stick.addEventListener('pointerdown', (event) => {
      activePointer = event.pointerId;
      stick.setPointerCapture?.(event.pointerId);
      updateFromEvent(event);
      event.preventDefault();
    });
    stick.addEventListener('pointermove', (event) => {
      if (activePointer !== event.pointerId) return;
      updateFromEvent(event);
      event.preventDefault();
    });
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);

    const actions = createEl('div', 'kv-touch-actions');
    const addAction = (
      label: string,
      ariaLabel: string,
      action: 'interact' | 'handbrake' | 'boost' | 'horn',
      held: boolean,
    ): void => {
      const button = createEl('button', `kv-touch-btn kv-touch-btn--${action}`, `touch-${action}`);
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-label', ariaLabel);
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        button.dataset.pressed = 'true';
        this.callbacks.onTouchAction?.(action, true);
      });
      const release = (): void => {
        if (button.dataset.pressed !== 'true') return;
        delete button.dataset.pressed;
        if (held) this.callbacks.onTouchAction?.(action, false);
      };
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      actions.appendChild(button);
    };
    addAction('F', 'Interactuar', 'interact', false);
    addAction('␣', 'Freno de mano o salto', 'handbrake', true);
    addAction('⇧', 'Nitro o correr', 'boost', true);
    addAction('H', 'Claxon', 'horn', false);

    container.append(stick, actions);
    return { container, knob };
  }

  private makeButton(
    label: string,
    className: string,
    testId: string,
    onClick: () => void,
  ): HTMLButtonElement {    const button = createEl('button', className, testId);
    button.type = 'button';
    button.textContent = label;
    this.onClick(button, onClick);
    return button;
  }
}
