/**
 * Orbital City prototype entry: mini planet (3x3 km), 8 biomes, third-person
 * player with radial gravity, wandering NPCs, orbiting ships and standard
 * gamepad support (left stick moves, right stick looks, A jumps, X sprints).
 */
import * as THREE from 'three';
import { generateOrbitalCity, orbitalBiomeAt } from './orbitalCity';
import { createOrbitalScene } from './orbitalScene';
import { readStandardGamepad, type StandardGamepadState } from './sphericalNav';

const canvas = document.getElementById('orbital-canvas') as HTMLCanvasElement;
const hudBiome = document.getElementById('hud-biome');
const hudPad = document.getElementById('hud-pad');
const hudSpeed = document.getElementById('hud-speed');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;

const city = generateOrbitalCity({ seed: 'kino-vice-orbital' });
const orbital = createOrbitalScene(city);
const { scene } = orbital;
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 20000);
const RADIUS = city.radiusMeters;

// --- Player state (radial gravity on the mini planet) ---
const player = {
  dir: new THREE.Vector3(0, 0.35, -0.94).normalize(),
  altitude: 0,
  verticalVel: 0,
  yaw: 0,
  camYaw: 0,
  camPitch: 0.4,
};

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
});
window.addEventListener('keyup', (event) => keys.delete(event.code));

let padBaseline: number[] | null = null;

function readInput(): InputState {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = [...pads].find((candidate): candidate is Gamepad => candidate !== null);
  if (pad && padBaseline === null) {
    padBaseline = [...pad.axes];
    console.info('gamepad baseline', pad.id, padBaseline.map((value) => Math.round(value * 100) / 100));
  }
  const gamepad: StandardGamepadState = readStandardGamepad(pad, padBaseline ?? undefined);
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
    player.yaw = Math.atan2(move.dot(camRight), move.dot(camForward));
    const step = move.multiplyScalar((speed * dt) / RADIUS);
    player.dir.add(step).normalize();
  }

  // Jump and radial gravity.
  if (input.jump && player.altitude <= 0.001 && player.verticalVel === 0) {
    player.verticalVel = 8;
  }
  player.verticalVel -= 9.8 * dt;
  player.altitude = Math.max(0, player.altitude + player.verticalVel * dt);
  if (player.altitude === 0 && player.verticalVel < 0) {
    player.verticalVel = 0;
  }

  const playerPos = player.dir.clone().multiplyScalar(RADIUS + player.altitude);
  avatar.position.copy(playerPos).addScaledVector(up, 1.05);
  avatar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  orbital.update(dt, elapsed, up);

  // Third-person camera with the planet's up.
  const camDistance = 9;
  const camHeight = 3.1 + player.camPitch * 6;
  const cameraPos = playerPos
    .clone()
    .addScaledVector(up, camHeight)
    .addScaledVector(camForward, -camDistance);
  camera.up.copy(up);
  camera.position.lerp(cameraPos, 1 - Math.exp(-10 * dt));
  camera.lookAt(playerPos.clone().addScaledVector(up, 1.4).addScaledVector(camForward, 2.5));

  // HUD.
  if (hudBiome) {
    hudBiome.textContent = orbitalBiomeAt({ x: player.dir.x, y: player.dir.y, z: player.dir.z }).nameEs;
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
  (window as unknown as { __ORBITAL__: unknown }).__ORBITAL__ = { scene, player, orbital, renderer };
}

requestAnimationFrame(frame);
