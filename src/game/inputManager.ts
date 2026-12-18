/**
 * Keyboard and canvas mouse/pointer input manager translating browser events into
 * frame-ready InputState and CameraLookInput snapshots plus edge-triggered action callbacks.
 */

import type { CameraLookInput, InputState } from '../types/game';

export interface InputActionCallbacks {
  readonly onCycleRadio?: () => void;
  readonly onCycleCamera?: () => void;
  readonly onToggleMute?: () => void;
  readonly onToggleVoices?: () => void;
  readonly onTogglePause?: () => void;
  readonly onToggleTimeOfDay?: () => void;
  readonly onToggleGarage?: () => void;
  readonly onCycleQuality?: () => void;
  /** Buys the next affordable business when a ledger is available. */
  readonly onBuyBusiness?: () => void;
  readonly onFireWeapon?: () => void;
  /** `/rewind` power. */
  readonly onRewind?: () => void;
  /** Digit/Numpad 1-3, passed as a 0-based index (police-hack answers). */
  readonly onNumberKey?: (index: number) => void;
  readonly onHorn?: () => void;
  readonly onAnyUserGesture?: () => void;
  readonly isPlaying?: () => boolean;
}

export interface InputTargetLike {
  addEventListener(
    type: string,
    listener: EventListener,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListener,
    options?: boolean | EventListenerOptions,
  ): void;
}

export interface CanvasInputTargetLike extends InputTargetLike {
  requestPointerLock?(): Promise<void> | void;
  setPointerCapture?(pointerId: number): void;
  releasePointerCapture?(pointerId: number): void;
}

const SCROLL_PREVENT_CODES: ReadonlySet<string> = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

const PRIMARY_MOUSE_BUTTON = 0;
const SECONDARY_MOUSE_BUTTON = 2;
const MOUSE_LOOK_YAW_SENSITIVITY = 0.005;
const MOUSE_LOOK_PITCH_SENSITIVITY = 0.004;
const WHEEL_ZOOM_SENSITIVITY = 0.004;
const WHEEL_LINE_TO_PX = 16;
const WHEEL_PAGE_TO_PX = 400;
const MAX_PENDING_LOOK_DELTA = Math.PI;
const MAX_WHEEL_STEP_DELTA = 1.5;
const MAX_PENDING_ZOOM_DELTA = 4;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') {
    return false;
  }
  const candidate = target as { tagName?: unknown; isContentEditable?: unknown };
  return (
    candidate.tagName === 'INPUT' ||
    candidate.tagName === 'TEXTAREA' ||
    candidate.tagName === 'SELECT' ||
    candidate.isContentEditable === true
  );
}

function finiteOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function hasFiniteClientCoords(event: PointerEvent): boolean {
  return (
    typeof event.clientX === 'number' &&
    Number.isFinite(event.clientX) &&
    typeof event.clientY === 'number' &&
    Number.isFinite(event.clientY)
  );
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

export class InputManager {
  private readonly callbacks: InputActionCallbacks;
  private readonly target: InputTargetLike;
  private readonly canvas: CanvasInputTargetLike | null;
  private readonly pressedKeys = new Set<string>();
  private interactQueued = false;
  private useItemQueued = false;
  private cycleItemQueued = false;
  private prevGamepadButtons = new Set<number>();
  private disposed = false;

  private isDragging = false;
  private activePointerId: number | null = null;
  private capturedPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private hasLastPointerPos = false;
  private pendingYawDelta = 0;
  private pendingPitchDelta = 0;
  private pendingZoomDelta = 0;

  // Virtual (on-screen touch) input merged with keyboard/gamepad in consumeInputState.
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualHandbrake = false;
  private virtualBoost = false;
  private virtualInteractQueued = false;
  private virtualHornQueued = false;

  private readonly handleKeyDownListener: EventListener;
  private readonly handleKeyUpListener: EventListener;
  private readonly handleBlurListener: EventListener;
  private readonly handlePointerDownListener: EventListener;
  private readonly handlePointerMoveListener: EventListener;
  private readonly handlePointerEndListener: EventListener;
  private readonly handleWheelListener: EventListener;
  private readonly handleDoubleClickListener: EventListener;
  private readonly handleContextMenuListener: EventListener;

  public constructor(
    callbacks: InputActionCallbacks = {},
    target: InputTargetLike = window,
    canvas: CanvasInputTargetLike | null = null,
  ) {
    this.callbacks = callbacks;
    this.target = target;
    this.canvas = canvas;

    this.handleKeyDownListener = (event) => {
      this.onKeyDown(event as KeyboardEvent);
    };
    this.handleKeyUpListener = (event) => {
      this.onKeyUp(event as KeyboardEvent);
    };
    this.handleBlurListener = () => {
      this.clearKeys();
    };
    this.handlePointerDownListener = (event) => {
      this.onPointerDown(event as PointerEvent);
    };
    this.handlePointerMoveListener = (event) => {
      this.onPointerMove(event as PointerEvent);
    };
    this.handlePointerEndListener = (event) => {
      this.onPointerEnd(event as PointerEvent);
    };
    this.handleWheelListener = (event) => {
      this.onWheel(event as WheelEvent);
    };
    this.handleDoubleClickListener = () => {
      this.onCanvasDoubleClick();
    };
    this.handleContextMenuListener = (event) => {
      this.onContextMenu(event);
    };

    this.target.addEventListener('keydown', this.handleKeyDownListener);
    this.target.addEventListener('keyup', this.handleKeyUpListener);
    this.target.addEventListener('blur', this.handleBlurListener);
    this.attachCanvasListeners();
  }

  private pollGamepad(): {
    forward: boolean;
    backward: boolean;
    left: boolean;
    right: boolean;
    handbrake: boolean;
    boost: boolean;
    interactEdge: boolean;
    jump: boolean;
    useItemEdge: boolean;
    cycleItemEdge: boolean;
    horn: boolean;
  } {
    const empty = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      handbrake: false,
      boost: false,
      interactEdge: false,
      jump: false,
      useItemEdge: false,
      cycleItemEdge: false,
      horn: false,
    };
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return empty;
    }
    const pads = navigator.getGamepads();
    let pad: Gamepad | null = null;
    for (const p of pads) {
      if (p && p.connected) {
        pad = p;
        break;
      }
    }
    if (!pad) {
      this.prevGamepadButtons.clear();
      return empty;
    }

    const DEADZONE = 0.18;
    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    const rx = pad.axes[2] ?? 0;
    const ry = pad.axes[3] ?? 0;

    // Right stick camera look
    if (Math.abs(rx) > DEADZONE) {
      this.pendingYawDelta = clamp(this.pendingYawDelta - rx * 0.045, -MAX_PENDING_LOOK_DELTA, MAX_PENDING_LOOK_DELTA);
    }
    if (Math.abs(ry) > DEADZONE) {
      this.pendingPitchDelta = clamp(this.pendingPitchDelta - ry * 0.032, -MAX_PENDING_LOOK_DELTA, MAX_PENDING_LOOK_DELTA);
    }

    const pressed = (idx: number): boolean => Boolean(pad?.buttons[idx]?.pressed || (pad?.buttons[idx]?.value ?? 0) > 0.35);
    const edge = (idx: number): boolean => pressed(idx) && !this.prevGamepadButtons.has(idx);

    const interactEdge = edge(3); // Y / Triangle
    const useItemEdge = edge(2); // X / Square
    const cycleItemEdge = edge(5); // RB / R1
    if (edge(4)) this.callbacks.onCycleCamera?.(); // LB / L1
    if (edge(9)) this.callbacks.onTogglePause?.(); // Start
    if (edge(8)) this.callbacks.onCycleRadio?.(); // Select / Back

    this.prevGamepadButtons.clear();
    for (let i = 0; i < pad.buttons.length; i += 1) {
      if (pressed(i)) this.prevGamepadButtons.add(i);
    }

    return {
      forward: ly < -DEADZONE || pressed(7) || pressed(12), // Left stick up / RT / D-pad up
      backward: ly > DEADZONE || pressed(6) || pressed(13), // Left stick down / LT / D-pad down
      left: lx < -DEADZONE || pressed(14),
      right: lx > DEADZONE || pressed(15),
      handbrake: pressed(0), // A / Cross
      boost: pressed(1), // B / Circle
      interactEdge,
      jump: pressed(0), // A / Cross
      useItemEdge,
      cycleItemEdge,
      horn: pressed(10), // L3
    };
  }

  public consumeInputState(): InputState {
    const gp = this.pollGamepad();
    const interactPressed = this.interactQueued || gp.interactEdge || this.virtualInteractQueued;
    const useItemPressed = this.useItemQueued || gp.useItemEdge;
    const cycleItemPressed = this.cycleItemQueued || gp.cycleItemEdge;
    this.interactQueued = false;
    this.useItemQueued = false;
    this.cycleItemQueued = false;
    this.virtualInteractQueued = false;
    const hornPressed =
      this.pressedKeys.has('KeyH') || gp.horn || this.virtualHornQueued;
    this.virtualHornQueued = false;

    return {
      forward:
        this.pressedKeys.has('KeyW') ||
        this.pressedKeys.has('ArrowUp') ||
        gp.forward ||
        this.virtualMoveY < -0.3,
      backward:
        this.pressedKeys.has('KeyS') ||
        this.pressedKeys.has('ArrowDown') ||
        gp.backward ||
        this.virtualMoveY > 0.3,
      left:
        this.pressedKeys.has('KeyA') ||
        this.pressedKeys.has('ArrowLeft') ||
        gp.left ||
        this.virtualMoveX < -0.3,
      right:
        this.pressedKeys.has('KeyD') ||
        this.pressedKeys.has('ArrowRight') ||
        gp.right ||
        this.virtualMoveX > 0.3,
      handbrake: this.pressedKeys.has('Space') || gp.handbrake || this.virtualHandbrake,
      boost:
        this.pressedKeys.has('ShiftLeft') ||
        this.pressedKeys.has('ShiftRight') ||
        gp.boost ||
        this.virtualBoost,
      interactPressed,
      hornPressed,
      jumpPressed: this.pressedKeys.has('Space') || gp.jump || this.virtualHandbrake,
      useItemPressed,
      cycleItemPressed,
    };
  }

  /** On-screen joystick (touch): -1..1 on each axis, up/forward is negative Y. */
  public setVirtualMove(x: number, y: number): void {
    const deadzone = 0.2;
    this.virtualMoveX = Math.abs(x) > deadzone ? Math.max(-1, Math.min(1, x)) : 0;
    this.virtualMoveY = Math.abs(y) > deadzone ? Math.max(-1, Math.min(1, y)) : 0;
  }

  /** Held touch buttons (handbrake / boost). */
  public setVirtualAction(action: 'handbrake' | 'boost', pressed: boolean): void {
    if (action === 'handbrake') {
      this.virtualHandbrake = pressed;
    } else {
      this.virtualBoost = pressed;
    }
  }

  /** Edge-triggered touch buttons (interact / horn), consumed on the next input read. */
  public queueVirtualAction(action: 'interact' | 'horn'): void {
    if (action === 'interact') {
      this.virtualInteractQueued = true;
    } else {
      this.virtualHornQueued = true;
    }
  }

  public consumeCameraLook(): CameraLookInput {
    const yawDelta = this.pendingYawDelta || 0;
    const pitchDelta = this.pendingPitchDelta || 0;
    const zoomDelta = this.pendingZoomDelta || 0;

    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.pendingZoomDelta = 0;

    return { yawDelta, pitchDelta, zoomDelta };
  }

  public clearKeys(): void {
    this.pressedKeys.clear();
    this.interactQueued = false;
    this.clearCameraLook();
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.target.removeEventListener('keydown', this.handleKeyDownListener);
    this.target.removeEventListener('keyup', this.handleKeyUpListener);
    this.target.removeEventListener('blur', this.handleBlurListener);
    this.detachCanvasListeners();
    this.clearKeys();
  }

  private attachCanvasListeners(): void {
    if (!this.canvas) {
      return;
    }
    this.canvas.addEventListener('pointerdown', this.handlePointerDownListener);
    this.canvas.addEventListener('pointermove', this.handlePointerMoveListener);
    this.canvas.addEventListener('pointerup', this.handlePointerEndListener);
    this.canvas.addEventListener('pointercancel', this.handlePointerEndListener);
    this.canvas.addEventListener('wheel', this.handleWheelListener, { passive: false });
    this.canvas.addEventListener('dblclick', this.handleDoubleClickListener);
    this.canvas.addEventListener('contextmenu', this.handleContextMenuListener);

    if (this.target !== this.canvas) {
      this.target.addEventListener('pointerup', this.handlePointerEndListener);
      this.target.addEventListener('pointercancel', this.handlePointerEndListener);
    }
  }

  private detachCanvasListeners(): void {
    if (!this.canvas) {
      return;
    }
    this.canvas.removeEventListener('pointerdown', this.handlePointerDownListener);
    this.canvas.removeEventListener('pointermove', this.handlePointerMoveListener);
    this.canvas.removeEventListener('pointerup', this.handlePointerEndListener);
    this.canvas.removeEventListener('pointercancel', this.handlePointerEndListener);
    this.canvas.removeEventListener('wheel', this.handleWheelListener);
    this.canvas.removeEventListener('dblclick', this.handleDoubleClickListener);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenuListener);

    if (this.target !== this.canvas) {
      this.target.removeEventListener('pointerup', this.handlePointerEndListener);
      this.target.removeEventListener('pointercancel', this.handlePointerEndListener);
    }
  }

  private isMismatchedPointer(event: PointerEvent): boolean {
    return (
      this.activePointerId !== null &&
      typeof event.pointerId === 'number' &&
      event.pointerId !== this.activePointerId
    );
  }

  private isGameplayActive(): boolean {
    return this.callbacks.isPlaying ? this.callbacks.isPlaying() : true;
  }

  private isCanvasPointerLocked(): boolean {
    if (!this.canvas || typeof document === 'undefined') {
      return false;
    }
    return document.pointerLockElement === (this.canvas as unknown);
  }

  private clearCameraLook(): void {
    this.resetPointerDrag();
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.pendingZoomDelta = 0;
  }

  private resetPointerDrag(): void {
    if (
      this.capturedPointerId !== null &&
      typeof this.canvas?.releasePointerCapture === 'function'
    ) {
      try {
        this.canvas.releasePointerCapture(this.capturedPointerId);
      } catch {
        this.capturedPointerId = null;
      }
    }
    this.isDragging = false;
    this.activePointerId = null;
    this.capturedPointerId = null;
    this.hasLastPointerPos = false;
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.disposed || isEditableTarget(event.target)) {
      return;
    }

    const code = event.code;
    const isPlaying = this.isGameplayActive();

    if (isPlaying && SCROLL_PREVENT_CODES.has(code)) {
      event.preventDefault();
    }

    const isFreshPress = !event.repeat && !this.pressedKeys.has(code);
    this.pressedKeys.add(code);

    if (!isFreshPress) {
      return;
    }

    this.callbacks.onAnyUserGesture?.();

    switch (code) {
      case 'KeyF':
      case 'KeyE':
        this.interactQueued = true;
        break;
      case 'KeyX':
        this.useItemQueued = true;
        break;
      case 'Tab':
        event.preventDefault();
        this.cycleItemQueued = true;
        break;
      case 'KeyR':
        this.callbacks.onCycleRadio?.();
        break;
      case 'KeyC':
        this.callbacks.onCycleCamera?.();
        break;
      case 'KeyM':
        this.callbacks.onToggleMute?.();
        break;
      case 'KeyV':
        this.callbacks.onToggleVoices?.();
        break;
      case 'KeyT':
        if (isPlaying) {
          this.callbacks.onToggleTimeOfDay?.();
        }
        break;
      case 'KeyJ':
        if (isPlaying) {
          this.callbacks.onFireWeapon?.();
        }
        break;
      case 'KeyG':
        this.callbacks.onToggleGarage?.();
        break;
      case 'KeyH':
        this.callbacks.onHorn?.();
        break;
      case 'KeyQ':
        this.callbacks.onCycleQuality?.();
        break;
      case 'KeyB':
        if (isPlaying) {
          this.callbacks.onBuyBusiness?.();
        }
        break;
      case 'KeyZ':
        if (isPlaying) {
          this.callbacks.onRewind?.();
        }
        break;
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Numpad1':
      case 'Numpad2':
      case 'Numpad3':
        this.callbacks.onNumberKey?.(Number(code.slice(-1)) - 1);
        break;
      case 'Escape':
      case 'KeyP':
        this.callbacks.onTogglePause?.();
        break;
      default:
        break;
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    if (this.disposed) {
      return;
    }
    this.pressedKeys.delete(event.code);
  }

  private onPointerDown(event: PointerEvent): void {
    if (this.disposed || !this.isGameplayActive() || event.isPrimary === false) {
      return;
    }
    if (event.button !== PRIMARY_MOUSE_BUTTON && event.button !== SECONDARY_MOUSE_BUTTON) {
      return;
    }

    this.callbacks.onAnyUserGesture?.();
    this.isDragging = true;
    this.activePointerId = typeof event.pointerId === 'number' ? event.pointerId : null;

    if (hasFiniteClientCoords(event)) {
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
      this.hasLastPointerPos = true;
    } else {
      this.hasLastPointerPos = false;
    }

    if (this.activePointerId !== null && typeof this.canvas?.setPointerCapture === 'function') {
      try {
        this.canvas.setPointerCapture(this.activePointerId);
        this.capturedPointerId = this.activePointerId;
      } catch {
        this.capturedPointerId = null;
      }
    }
  }

  private onPointerMove(event: PointerEvent): void {
    if (this.disposed || !this.isGameplayActive()) {
      return;
    }

    const pointerLocked = this.isCanvasPointerLocked();
    if (!pointerLocked && (!this.isDragging || this.isMismatchedPointer(event))) {
      return;
    }

    const { dx, dy } = this.resolvePointerDelta(event, pointerLocked);
    if (dx !== 0) {
      this.pendingYawDelta = clamp(
        this.pendingYawDelta - dx * MOUSE_LOOK_YAW_SENSITIVITY,
        -MAX_PENDING_LOOK_DELTA,
        MAX_PENDING_LOOK_DELTA,
      );
    }
    if (dy !== 0) {
      this.pendingPitchDelta = clamp(
        this.pendingPitchDelta + dy * MOUSE_LOOK_PITCH_SENSITIVITY,
        -MAX_PENDING_LOOK_DELTA,
        MAX_PENDING_LOOK_DELTA,
      );
    }
  }

  private resolvePointerDelta(
    event: PointerEvent,
    pointerLocked: boolean,
  ): { readonly dx: number; readonly dy: number } {
    if (pointerLocked) {
      return {
        dx: finiteOrZero(event.movementX),
        dy: finiteOrZero(event.movementY),
      };
    }

    const hasClientCoords = hasFiniteClientCoords(event);

    if (this.hasLastPointerPos && hasClientCoords) {
      const dx = event.clientX - this.lastPointerX;
      const dy = event.clientY - this.lastPointerY;
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
      return { dx, dy };
    }

    if (hasClientCoords) {
      this.lastPointerX = event.clientX;
      this.lastPointerY = event.clientY;
      this.hasLastPointerPos = true;
    }

    return {
      dx: finiteOrZero(event.movementX),
      dy: finiteOrZero(event.movementY),
    };
  }

  private onPointerEnd(event: PointerEvent): void {
    if (!this.isDragging || this.isMismatchedPointer(event)) {
      return;
    }
    this.resetPointerDrag();
  }

  private onWheel(event: WheelEvent): void {
    if (this.disposed || !this.isGameplayActive()) {
      return;
    }

    event.preventDefault();
    const rawDelta = finiteOrZero(event.deltaY);
    if (rawDelta === 0) {
      return;
    }

    const modeMultiplier =
      event.deltaMode === 1
        ? WHEEL_LINE_TO_PX
        : event.deltaMode === 2
          ? WHEEL_PAGE_TO_PX
          : 1;
    const step = clamp(
      rawDelta * modeMultiplier * WHEEL_ZOOM_SENSITIVITY,
      -MAX_WHEEL_STEP_DELTA,
      MAX_WHEEL_STEP_DELTA,
    );
    this.pendingZoomDelta = clamp(
      this.pendingZoomDelta + step,
      -MAX_PENDING_ZOOM_DELTA,
      MAX_PENDING_ZOOM_DELTA,
    );
  }

  private onCanvasDoubleClick(): void {
    if (this.disposed || !this.canvas || !this.isGameplayActive()) {
      return;
    }
    this.callbacks.onAnyUserGesture?.();
    if (typeof this.canvas.requestPointerLock !== 'function') {
      return;
    }
    try {
      const result = this.canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') {
        void result.catch(() => {
          this.resetPointerDrag();
        });
      }
    } catch {
      this.resetPointerDrag();
    }
  }

  private onContextMenu(event: Event): void {
    if (this.disposed || !this.isGameplayActive()) {
      return;
    }
    event.preventDefault();
  }
}
