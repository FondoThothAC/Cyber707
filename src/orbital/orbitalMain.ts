/**
 * Orbital City prototype entry: mini planet (3x3 km), 8 biomes, third-person
 * player with radial gravity, wandering NPCs, orbiting ships and standard
 * gamepad support with an on-screen axis mapper (sticks are never assumed).
 */
import * as THREE from 'three';
import {
  generateOrbitalCity,
  groundOffsetAt,
  orbitalBiomeAt,
  resolveSublevelGround,
  type OrbitalLayer,
} from './orbitalCity';
import { createOrbitalScene } from './orbitalScene';
import { readStandardGamepad, type StandardGamepadState } from './sphericalNav';
import {
  CALIBRATION_STEPS,
  bindingFromGesture,
  detectAxis,
  loadPadMapping,
  savePadMapping,
  withBinding,
  type PadMapping,
} from './padMapper';

const canvas = document.getElementById('orbital-canvas') as HTMLCanvasElement;
const hudBiome = document.getElementById('hud-biome');
const hudPad = document.getElementById('hud-pad');
const hudSpeed = document.getElementById('hud-speed');
const hudView = document.getElementById('hud-view');
const calibrateButton = document.getElementById('btn-calibrate') as HTMLButtonElement | null;
const calibrationOverlay = document.getElementById('calibration');
const calibrationPrompt = document.getElementById('calibration-prompt');
const calibrationStep = document.getElementById('calibration-step');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;

const city = generateOrbitalCity({ seed: 'kino-vice-orbital' });
const orbital = createOrbitalScene(city);
const { scene } = orbital;
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.4, 20000);
const RADIUS = city.radiusMeters;

// --- Player state (radial gravity on the mini planet) ---
const player = {
  dir: new THREE.Vector3(0, 0.35, -0.94).normalize(),
  /** Absolute elevation above the base sphere radius (the ground varies by biome). */
  elevation: 0,
  verticalVel: 0,
  camYaw: 0,
  camPitch: 0.4,
  camMode: 'third' as 'third' | 'first',
  layer: 'surface' as OrbitalLayer,
};

const groundAt = (dir: THREE.Vector3): number => groundOffsetAt({ x: dir.x, y: dir.y, z: dir.z });

interface InputState {
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  jump: boolean;
  sprint: boolean;
  padConnected: boolean;
}

const keys = new Set<string>();
window.addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (event.code === 'Space') event.preventDefault();
  if (event.code === 'KeyC') toggleCameraMode();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));

let padBaseline: number[] | null = null;
let padMapping: PadMapping = loadPadMapping(window.localStorage);
let calibration: { step: number; rest: number[]; waitingRelease: boolean } | null = null;
let prevCameraToggle = false;

function currentPad(): Gamepad | null {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  return [...pads].find((candidate): candidate is Gamepad => candidate !== null) ?? null;
}

function toggleCameraMode(): void {
  player.camMode = player.camMode === 'third' ? 'first' : 'third';
  if (hudView) {
    hudView.textContent = player.camMode === 'third' ? 'Cámara: Tercera persona' : 'Cámara: Primera persona';
  }
}

function startCalibration(): void {
  const pad = currentPad();
  if (!pad) {
    if (calibrationPrompt) calibrationPrompt.textContent = 'No hay mando conectado. Conéctalo y vuelve a intentar.';
    calibrationOverlay?.classList.add('visible');
    return;
  }
  calibration = { step: 0, rest: [...pad.axes], waitingRelease: false };
  calibrationOverlay?.classList.add('visible');
  updateCalibrationPrompt();
}

function updateCalibrationPrompt(): void {
  if (!calibration) return;
  const step = CALIBRATION_STEPS[calibration.step];
  if (calibrationPrompt && step) calibrationPrompt.textContent = step.promptEs;
  if (calibrationStep) calibrationStep.textContent = `${calibration.step + 1} / ${CALIBRATION_STEPS.length}`;
}

calibrateButton?.addEventListener('click', startCalibration);

function readInput(): InputState {
  const pad = currentPad();
  if (pad && padBaseline === null) {
    padBaseline = [...pad.axes];
    console.info('gamepad baseline', pad.id, padBaseline.map((value) => Math.round(value * 100) / 100));
  }

  // Axis mapper: while calibrating, watch the pad and record the moving axis.
  // The rest reference is captured once, and each step waits for the stick to
  // return to rest, so a held stick cannot poison the next step.
  if (calibration && pad) {
    const detected = detectAxis(calibration.rest, pad.axes);
    if (calibration.waitingRelease) {
      if (!detected) {
        calibration.waitingRelease = false;
      }
    } else if (detected) {
      const step = CALIBRATION_STEPS[calibration.step];
      if (step) {
        padMapping = withBinding(padMapping, step.binding, bindingFromGesture(detected, step.expected));
        calibration.step += 1;
        if (calibration.step >= CALIBRATION_STEPS.length) {
          savePadMapping(window.localStorage, padMapping);
          calibration = null;
          calibrationOverlay?.classList.remove('visible');
        } else {
          calibration.waitingRelease = true;
          updateCalibrationPrompt();
        }
      }
    }
  }

  const gamepad: StandardGamepadState = calibration
    ? { connected: pad !== null, moveX: 0, moveY: 0, lookX: 0, lookY: 0, jump: false, sprint: false }
    : readStandardGamepad(pad, padBaseline ?? undefined, padMapping);

  // Camera toggle on the Y/Triangle button (edge triggered).
  const cameraToggle = pad?.buttons[3]?.pressed ?? false;
  if (cameraToggle && !prevCameraToggle) toggleCameraMode();
  prevCameraToggle = cameraToggle;

  let moveX = gamepad.moveX;
  let moveY = gamepad.moveY;
  if ((moveX === 0 && moveY === 0) || !gamepad.connected) {
    moveX = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    moveY = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
  }
  return {
    moveX,
    moveY,
    lookX: gamepad.lookX || (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0),
    lookY: gamepad.lookY || (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0),
    jump: gamepad.jump || keys.has('Space'),
    sprint: gamepad.sprint || keys.has('ShiftLeft') || keys.has('ShiftRight'),
    padConnected: gamepad.connected,
  };
}

// Visible avatar for the local player.
const avatarGeo = new THREE.CapsuleGeometry(0.45, 1.3, 4, 12);
const avatarMat = new THREE.MeshStandardMaterial({ color: 0xff2e93, emissive: 0x5a0e34, emissiveIntensity: 0.6, roughness: 0.5 });
const avatar = new THREE.Mesh(avatarGeo, avatarMat);
avatar.name = 'orbital_player_avatar';
scene.add(avatar);

const clock = new THREE.Clock();
let elapsed = 0;

function frame(): void {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const input = readInput();

  // Camera orbit from the right stick / arrow keys.
  player.camYaw += input.lookX * 2.2 * dt;
  player.camPitch = THREE.MathUtils.clamp(player.camPitch + input.lookY * 1.4 * dt, -0.2, 1.1);

  // Tangent frame at the player.
  const up = player.dir.clone().normalize();
  const reference = Math.abs(up.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(reference, up).normalize();
  const forward = new THREE.Vector3().crossVectors(up, right).normalize();
  // Camera-relative heading.
  const camForward = forward
    .clone()
    .multiplyScalar(Math.cos(player.camYaw))
    .addScaledVector(right, Math.sin(player.camYaw));
  const camRight = new THREE.Vector3().crossVectors(up, camForward).normalize();

  const move = new THREE.Vector3()
    .addScaledVector(camForward, -input.moveY)
    .addScaledVector(camRight, input.moveX);
  const moving = move.lengthSq() > 1e-4;
  const speed = input.sprint ? 18 : 8;
  if (moving) {
    move.normalize();
    const step = move.multiplyScalar((speed * dt) / RADIUS);
    player.dir.add(step).normalize();
  }

  // Two-layer ground: the surface, or the undercity through a shaft.
  const surfaceGround = groundAt(player.dir);
  const sublevel = resolveSublevelGround(
    { x: player.dir.x, y: player.dir.y, z: player.dir.z },
    { elevation: player.elevation, verticalVelocity: player.verticalVel, layer: player.layer },
    city.shafts,
    surfaceGround,
    RADIUS,
  );
  player.layer = sublevel.layer;
  const ground = sublevel.ground;
  if (input.jump && player.elevation <= ground + 0.001 && player.verticalVel <= 0) {
    player.verticalVel = 8;
  }
  // Shaft elevator: holding jump inside a shaft lifts you back to the surface.
  if (sublevel.inShaft && player.layer === 'undercity' && input.jump) {
    player.verticalVel = Math.min(player.verticalVel + 26 * dt, 12);
  }
  player.verticalVel -= 9.8 * dt;
  player.elevation += player.verticalVel * dt;
  if (player.elevation <= ground) {
    player.elevation = ground;
    player.verticalVel = 0;
  }

  const playerPos = player.dir.clone().multiplyScalar(RADIUS + player.elevation);
  avatar.position.copy(playerPos).addScaledVector(up, 1.05);
  avatar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  orbital.update(dt, elapsed, up);

  // Camera: third person (orbit) or first person.
  camera.up.copy(up);
  if (player.camMode === 'third') {
    const camDistance = 9;
    const camHeight = 3.1 + player.camPitch * 6;
    const cameraPos = playerPos
      .clone()
      .addScaledVector(up, camHeight)
      .addScaledVector(camForward, -camDistance);
    camera.position.lerp(cameraPos, 1 - Math.exp(-10 * dt));
    camera.lookAt(playerPos.clone().addScaledVector(up, 1.4).addScaledVector(camForward, 2.5));
  } else {
    const eye = playerPos.clone().addScaledVector(up, 1.65);
    const pitch = THREE.MathUtils.clamp(player.camPitch - 0.4, -0.6, 0.9);
    const lookDir = camForward
      .clone()
      .multiplyScalar(Math.cos(pitch))
      .addScaledVector(up, Math.sin(pitch));
    camera.position.copy(eye);
    camera.lookAt(eye.clone().add(lookDir));
  }

  // HUD.
  if (hudBiome) {
    hudBiome.textContent = orbitalBiomeAt({ x: player.dir.x, y: player.dir.y, z: player.dir.z }).nameEs + (player.layer === 'undercity' ? ' · Subnivel' : '');
  }
  if (hudSpeed) {
    hudSpeed.textContent = moving ? `${Math.round(speed * 3.6)} km/h` : '0 km/h';
  }
  if (hudPad) {
    hudPad.textContent = input.padConnected ? 'Mando conectado' : 'Mando no detectado (usa teclado)';
    hudPad.className = input.padConnected ? 'pad ok' : 'pad';
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

if (import.meta.env.DEV) {
  (window as unknown as { __ORBITAL__: unknown }).__ORBITAL__ = { scene, player, orbital, renderer, padMapping: () => padMapping };
}

requestAnimationFrame(frame);
