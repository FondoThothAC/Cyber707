/**
 * Orbital City 3D scene (Three.js).
 *
 * Projects the generated cube-sphere city onto the mini planet, with instanced
 * towers, neon, trees, wandering NPCs and orbiting ships. The far side of the
 * sphere is hidden by the planet itself (depth), so only the horizon matters.
 */
import * as THREE from 'three';
import {
  ORBITAL_BIOMES,
  ORBITAL_SHAFT_RADIUS,
  ORBITAL_SUBLEVEL_FLOOR,
  biomeById,
  biomeForDirection,
  groundOffsetAt,
  orbitalBiomeAt,
  type OrbitalCity,
  type OrbitalShipLane,
  type Vec3,
} from './orbitalCity';
import { normalizeVec } from './sphericalNav';
import { createFacadeTextures, createGroundTexture } from './orbitalTextures';

export interface OrbitalNpc {
  dir: THREE.Vector3;
  yaw: number;
  speed: number;
  turnTimer: number;
}

export interface OrbitalScene {
  readonly scene: THREE.Scene;
  readonly city: OrbitalCity;
  readonly npcs: OrbitalNpc[];
  update(dt: number, elapsed: number, playerUp?: THREE.Vector3): void;
  dispose(): void;
}

function toVector(v: Vec3): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.y, v.z);
}

function quaternionFromUp(up: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  const reference = Math.abs(up.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(reference, up).normalize();
  const forward = new THREE.Vector3().crossVectors(up, right).normalize();
  const matrix = new THREE.Matrix4().makeBasis(right, up, forward);
  return out.setFromRotationMatrix(matrix);
}

export function createOrbitalScene(city: OrbitalCity): OrbitalScene {
  const scene = new THREE.Scene();
  const radius = city.radiusMeters;
  const disposables: { dispose(): void }[] = [];

  // --- Ground sphere with per-biome vertex colours ---
  const groundGeo = new THREE.SphereGeometry(radius, 192, 128);
  const position = groundGeo.attributes.position;
  if (!position) {
    throw new Error('orbital ground geometry without positions');
  }
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const dir = normalizeVec({ x: position.getX(i), y: position.getY(i), z: position.getZ(i) });
    const biome = biomeForDirection(dir);
    // Sublevels: each biome sits at its own ground height (undercity sinks, jungle rises).
    const surfaceRadius = radius + groundOffsetAt(dir);
    position.setXYZ(i, dir.x * surfaceRadius, dir.y * surfaceRadius, dir.z * surfaceRadius);
    color.setHex(biomeById(biome).groundHex);
    const shade = 0.88 + ((i * 2654435761) % 1000) / 1000 * 0.24;
    colors[i * 3] = color.r * shade;
    colors[i * 3 + 1] = color.g * shade;
    colors[i * 3 + 2] = color.b * shade;
  }
  position.needsUpdate = true;
  groundGeo.computeVertexNormals();
  groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const groundMap = createGroundTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: groundMap,
    roughness: 0.95,
    metalness: 0.05,
    // Double sided: from the undercity this surface is the ceiling and must occlude the city above.
    side: THREE.DoubleSide,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.name = 'orbital_planet';
  scene.add(ground);
  disposables.push(groundGeo, groundMat, groundMap);

  // --- Sub-level shell: undercity floor, shafts and lower towers ---
  const sublevelRadius = radius - ORBITAL_SUBLEVEL_FLOOR;
  const subGeo = new THREE.SphereGeometry(sublevelRadius, 96, 64);
  const subMat = new THREE.MeshStandardMaterial({
    color: 0x16121c,
    roughness: 0.92,
    metalness: 0.12,
    side: THREE.BackSide,
  });
  const subShell = new THREE.Mesh(subGeo, subMat);
  subShell.name = 'orbital_sublevel_shell';
  scene.add(subShell);
  disposables.push(subGeo, subMat);

  // Shafts connecting the surface with the undercity.
  const shaftGeo = new THREE.CylinderGeometry(
    ORBITAL_SHAFT_RADIUS,
    ORBITAL_SHAFT_RADIUS,
    ORBITAL_SUBLEVEL_FLOOR,
    16,
    1,
    true,
  );
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0x7cfcff,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  for (const shaft of city.shafts) {
    const mesh = new THREE.Mesh(shaftGeo, shaftMat);
    const dir = new THREE.Vector3(shaft.x, shaft.y, shaft.z).normalize();
    mesh.position.copy(dir).multiplyScalar(radius - ORBITAL_SUBLEVEL_FLOOR / 2);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    mesh.name = 'orbital_shaft';
    scene.add(mesh);
  }
  disposables.push(shaftGeo, shaftMat);

  // Sparse towers rising from the undercity floor.
  const lowerCells = city.cells.filter((_, index) => index % 3 === 0);
  const lowerBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const lowerMat = new THREE.MeshStandardMaterial({
    color: 0x2c2432,
    roughness: 0.8,
    emissive: 0x1a1024,
    emissiveIntensity: 0.7,
  });
  const lowerMesh = new THREE.InstancedMesh(lowerBoxGeo, lowerMat, lowerCells.length);
  lowerMesh.name = 'orbital_undercity_towers';
  const lowerUp = new THREE.Vector3();
  const lowerQuat = new THREE.Quaternion();
  const lowerPos = new THREE.Vector3();
  const lowerScale = new THREE.Vector3();
  const lowerMatrix = new THREE.Matrix4();
  lowerCells.forEach((cell, index) => {
    lowerUp.set(cell.center.x, cell.center.y, cell.center.z).normalize();
    quaternionFromUp(lowerUp, lowerQuat);
    const height = 18 + ((index * 37) % 24);
    lowerPos.copy(lowerUp).multiplyScalar(sublevelRadius + height / 2);
    lowerScale.set(12, height, 12);
    lowerMatrix.compose(lowerPos, lowerQuat, lowerScale);
    lowerMesh.setMatrixAt(index, lowerMatrix);
  });
  lowerMesh.instanceMatrix.needsUpdate = true;
  scene.add(lowerMesh);
  disposables.push(lowerBoxGeo, lowerMat);

  // --- Buildings (one instanced draw call) and neon strips ---
  const buildings = city.cells.flatMap((cell) =>
    cell.buildings.map((b) => ({ cell, b })),
  );
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const facade = createFacadeTextures();
  const buildingMat = new THREE.MeshStandardMaterial({
    map: facade.map,
    emissiveMap: facade.emissiveMap,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.62,
    metalness: 0.25,
  });
  const buildingMesh = new THREE.InstancedMesh(boxGeo, buildingMat, buildings.length);
  buildingMesh.name = 'orbital_buildings';
  const neonCount = buildings.filter(({ b }) => b.neonHex !== null).length;
  const neonGeo = new THREE.BoxGeometry(1, 1, 1);
  const neonMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const neonMesh = new THREE.InstancedMesh(neonGeo, neonMat, Math.max(1, neonCount));
  neonMesh.name = 'orbital_neon';

  const up = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const tangentZ = new THREE.Vector3();
  const instanceColor = new THREE.Color();
  let neonIndex = 0;

  for (const [index, { cell, b }] of buildings.entries()) {
    up.set(cell.center.x, cell.center.y, cell.center.z).normalize();
    quaternionFromUp(up, quat);
    // Local tangent axes for the offset.
    tangent.set(1, 0, 0).applyQuaternion(quat);
    tangentZ.set(0, 0, 1).applyQuaternion(quat);
    const surface = radius + groundOffsetAt(cell.center);
    pos.copy(up).multiplyScalar(surface + b.h / 2).addScaledVector(tangent, b.x).addScaledVector(tangentZ, b.z);
    scale.set(b.w, b.h, b.d);
    matrix.compose(pos, quat, scale);
    buildingMesh.setMatrixAt(index, matrix);
    buildingMesh.setColorAt(index, instanceColor.setHex(b.colorHex));

    if (b.neonHex !== null && neonIndex < neonCount) {
      const neonPos = pos.clone().addScaledVector(up, b.h / 2 + 0.6);
      scale.set(b.w * 1.02, 0.7, b.d * 1.02);
      matrix.compose(neonPos, quat, scale);
      neonMesh.setMatrixAt(neonIndex, matrix);
      neonMesh.setColorAt(neonIndex, instanceColor.setHex(b.neonHex));
      neonIndex += 1;
    }
  }
  buildingMesh.instanceMatrix.needsUpdate = true;
  if (buildingMesh.instanceColor) buildingMesh.instanceColor.needsUpdate = true;
  neonMesh.instanceMatrix.needsUpdate = true;
  if (neonMesh.instanceColor) neonMesh.instanceColor.needsUpdate = true;
  scene.add(buildingMesh, neonMesh);
  disposables.push(boxGeo, buildingMat, neonGeo, neonMat);

  // --- Trees ---
  const treeTotal = city.cells.reduce((sum, cell) => sum + cell.treeCount, 0);
  const treeGeo = new THREE.ConeGeometry(1, 1, 6);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x2f7d3c, roughness: 0.9 });
  const treeMesh = new THREE.InstancedMesh(treeGeo, treeMat, Math.max(1, treeTotal));
  treeMesh.name = 'orbital_trees';
  let treeIndex = 0;
  for (const cell of city.cells) {
    up.set(cell.center.x, cell.center.y, cell.center.z).normalize();
    quaternionFromUp(up, quat);
    for (let t = 0; t < cell.treeCount; t += 1) {
      const angle = (t / Math.max(1, cell.treeCount)) * Math.PI * 2;
      pos
        .copy(up)
        .multiplyScalar(radius + groundOffsetAt({ x: up.x, y: up.y, z: up.z }) + 2.6)
        .addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(quat), Math.cos(angle) * 8)
        .addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(quat), Math.sin(angle) * 8);
      scale.set(2.2, 5.2, 2.2);
      matrix.compose(pos, quat, scale);
      treeMesh.setMatrixAt(treeIndex, matrix);
      treeIndex += 1;
    }
  }
  treeMesh.instanceMatrix.needsUpdate = true;
  scene.add(treeMesh);
  disposables.push(treeGeo, treeMat);

  // --- NPCs (instanced capsules wandering the surface) ---
  const npcs: OrbitalNpc[] = [];
  for (const cell of city.cells) {
    up.set(cell.center.x, cell.center.y, cell.center.z).normalize();
    quaternionFromUp(up, quat);
    for (const spawn of cell.npcSpawns) {
      const dir = up
        .clone()
        .addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(quat), spawn.x)
        .addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(quat), spawn.z)
        .normalize();
      npcs.push({ dir, yaw: spawn.yaw, speed: 1.2 + Math.random() * 0.8, turnTimer: Math.random() * 3 });
    }
  }
  const npcGeo = new THREE.CapsuleGeometry(0.35, 1.1, 4, 8);
  const npcMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.7 });
  const npcMesh = new THREE.InstancedMesh(npcGeo, npcMat, Math.max(1, npcs.length));
  npcMesh.name = 'orbital_npcs';
  scene.add(npcMesh);
  disposables.push(npcGeo, npcMat);

  // --- Ships on great-circle lanes ---
  const shipGeo = new THREE.ConeGeometry(1.4, 6, 6);
  const shipMeshes: { mesh: THREE.Mesh; lane: OrbitalShipLane; base: THREE.Vector3; quat: THREE.Quaternion }[] = [];
  for (const lane of city.shipLanes) {
    const mat = new THREE.MeshStandardMaterial({
      color: lane.colorHex,
      emissive: lane.colorHex,
      emissiveIntensity: 0.7,
      roughness: 0.4,
    });
    const mesh = new THREE.Mesh(shipGeo, mat);
    const axis = toVector(lane.axis).normalize();
    const ref = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const base = new THREE.Vector3().crossVectors(axis, ref).normalize().multiplyScalar(radius + lane.altitude);
    shipMeshes.push({ mesh, lane, base, quat: new THREE.Quaternion() });
    scene.add(mesh);
    disposables.push(mat);
  }
  disposables.push(shipGeo);

  // --- Space backdrop: stars and a distant planet ---
  const starCount = 2600;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);
    const r = 9000;
    starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPositions[i * 3 + 1] = Math.cos(phi) * r;
    starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 14, sizeAttenuation: true });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);
  disposables.push(starGeo, starMat);

  const farPlanetGeo = new THREE.SphereGeometry(900, 48, 32);
  const farPlanetMat = new THREE.MeshStandardMaterial({
    color: 0x7b5bd6,
    emissive: 0x2a1d5e,
    emissiveIntensity: 0.6,
    roughness: 1,
  });
  const farPlanet = new THREE.Mesh(farPlanetGeo, farPlanetMat);
  farPlanet.position.set(-4200, 1800, -5200);
  scene.add(farPlanet);
  disposables.push(farPlanetGeo, farPlanetMat);

  // --- Lights ---
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  sun.position.set(600, 900, 400);
  scene.add(sun);
  const ambient = new THREE.AmbientLight(0x5a6a9a, 1.15);
  scene.add(ambient);
  const hemisphere = new THREE.HemisphereLight(0x8fb8ff, 0x30251c, 0.85);
  scene.add(hemisphere);
  scene.background = new THREE.Color(0x05050d);

  const npcQuat = new THREE.Quaternion();
  const npcScale = new THREE.Vector3(1, 1, 1);
  const npcPos = new THREE.Vector3();
  const npcMatrix = new THREE.Matrix4();

  function update(dt: number, elapsed: number, playerUp?: THREE.Vector3): void {
    if (playerUp) {
      // Keep the sun on the player's side of the planet so the city is never in permanent night.
      sun.position.copy(playerUp).multiplyScalar(900);
      sun.position.x += 300;
      sun.position.z -= 250;
    }
    // NPCs wander: walk forward on the sphere, occasionally turn.
    for (const [index, npc] of npcs.entries()) {
      npc.turnTimer -= dt;
      if (npc.turnTimer <= 0) {
        npc.yaw += (Math.random() - 0.5) * 1.6;
        npc.turnTimer = 1.5 + Math.random() * 3;
      }
      const upVec = npc.dir;
      const ref = Math.abs(upVec.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(ref, upVec).normalize();
      const forward = new THREE.Vector3().crossVectors(upVec, right).normalize();
      const step = forward
        .clone()
        .multiplyScalar(Math.cos(npc.yaw))
        .addScaledVector(right, Math.sin(npc.yaw))
        .multiplyScalar(npc.speed * dt);
      npc.dir.add(step).normalize();
      npcPos.copy(npc.dir).multiplyScalar(radius + groundOffsetAt({ x: npc.dir.x, y: npc.dir.y, z: npc.dir.z }) + 1.0);
      quaternionFromUp(npc.dir, npcQuat);
      npcMatrix.compose(npcPos, npcQuat, npcScale);
      npcMesh.setMatrixAt(index, npcMatrix);
    }
    npcMesh.instanceMatrix.needsUpdate = true;

    // Ships orbit their great circles.
    const axisQuat = new THREE.Quaternion();
    const offset = new THREE.Vector3();
    for (const ship of shipMeshes) {
      const axis = toVector(ship.lane.axis).normalize();
      const angle = ship.lane.phase + elapsed * ship.lane.speedRadPerSec;
      axisQuat.setFromAxisAngle(axis, angle);
      offset.copy(ship.base).applyQuaternion(axisQuat);
      ship.mesh.position.copy(offset);
      const tangent = new THREE.Vector3().crossVectors(axis, offset).normalize();
      ship.quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      ship.mesh.quaternion.copy(ship.quat);
    }
  }

  function dispose(): void {
    for (const item of disposables) {
      item.dispose();
    }
  }

  return { scene, city, npcs, update, dispose };
}

/** Human-readable biome under a position, for the HUD. */
export function biomeNameAt(position: THREE.Vector3): string {
  return orbitalBiomeAt({ x: position.x, y: position.y, z: position.z }).nameEs;
}

export const ORBITAL_BIOME_NAMES: readonly string[] = ORBITAL_BIOMES.map((biome) => biome.nameEs);
