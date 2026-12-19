/**
 * Procedural 3D Sonoran 1958 transports for Bahía de Kino <-> Hillo:
 * - Salinero rail loop (Kino pier <-> Hermosillo) + moving locomotive & 4 wagons
 * - Quarter-horse & donkey models, wooden horse-drawn carts
 * - Wooden fishing pangas docked along Muelle Bahía de Kino
 */

import * as THREE from 'three';
import { KINO_BAKED_PIER, SALT_TRAIN_LOOP_BOUNDS } from '../config/maps/kino';
import {
  buildStadiumLoop,
  sampleSaltTrainPath,
  type SaltTrainPath,
  type SaltTrainSnapshot,
} from '../simulation/saltTrain';

export interface BuiltKinoTrain {
  readonly group: THREE.Group;
  readonly cars: readonly THREE.Group[];
  readonly path: SaltTrainPath;
}

export function buildRailLineAndTrain(): { readonly railGroup: THREE.Group; readonly train: BuiltKinoTrain } {
  const railGroup = new THREE.Group();
  railGroup.name = 'salineros_rail_line';

  const path = buildStadiumLoop(
    SALT_TRAIN_LOOP_BOUNDS.westX,
    SALT_TRAIN_LOOP_BOUNDS.eastX,
    SALT_TRAIN_LOOP_BOUNDS.midZ,
    SALT_TRAIN_LOOP_BOUNDS.radius,
  );

  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x7c746a, roughness: 0.96 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x4a5568, roughness: 0.4, metalness: 0.7 });

  // Ballast + twin rails along every segment of the loop.
  for (let i = 0; i < path.points.length; i += 1) {
    const start = path.points[i]!;
    const end = path.points[(i + 1) % path.points.length]!;
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.01) continue;
    const midX = (start.x + end.x) / 2;
    const midZ = (start.z + end.z) / 2;
    const yaw = -Math.atan2(dz, dx);
    const nx = -dz / length;
    const nz = dx / length;

    const ballast = new THREE.Mesh(new THREE.BoxGeometry(length, 0.16, 4.6), gravelMat);
    ballast.position.set(midX, 0.08, midZ);
    ballast.rotation.y = yaw;
    ballast.receiveShadow = true;
    railGroup.add(ballast);

    for (const offset of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, 0.12), steelMat);
      rail.position.set(midX + nx * offset, 0.22, midZ + nz * offset);
      rail.rotation.y = yaw;
      railGroup.add(rail);
    }
  }

  // Wooden sleepers (durmientes) instanced along the whole loop.
  const tieStep = 2.4;
  const tieCount = Math.max(1, Math.floor(path.length / tieStep));
  const tieGeo = new THREE.BoxGeometry(0.28, 0.1, 2.4);
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const ties = new THREE.InstancedMesh(tieGeo, tieMat, tieCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tieCount; i += 1) {
    const sample = sampleSaltTrainPath(path, i * tieStep);
    dummy.position.set(sample.x, 0.15, sample.z);
    dummy.rotation.set(0, sample.heading + Math.PI / 2, 0);
    dummy.updateMatrix();
    ties.setMatrixAt(i, dummy.matrix);
  }
  ties.instanceMatrix.needsUpdate = true;
  railGroup.add(ties);

  // Locomotive + 4 wagons as independent groups so each follows its own car sample.
  const trainGroup = new THREE.Group();
  trainGroup.name = 'tren_salinero';

  const locoMat = new THREE.MeshStandardMaterial({ color: 0x2f3e46, roughness: 0.55, metalness: 0.3 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc9972c, roughness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.7 });
  const carMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.8 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd166, emissiveIntensity: 0.9 });

  const cars: THREE.Group[] = [];
  for (let i = 0; i <= 4; i += 1) {
    const car = new THREE.Group();
    car.name = i === 0 ? 'salineros_locomotive' : `salineros_wagon_${i}`;

    if (i === 0) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(15, 3.6, 3.0), locoMat);
      body.position.y = 2.2;
      body.castShadow = true;
      car.add(body);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(15.1, 0.5, 3.08), stripeMat);
      stripe.position.y = 2.0;
      car.add(stripe);

      const cab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 2.9), roofMat);
      cab.position.set(-4.2, 4.4, 0);
      car.add(cab);

      const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 8), lampMat);
      headlight.rotation.z = Math.PI / 2;
      headlight.position.set(7.55, 2.8, 0);
      car.add(headlight);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.0, 2.85), i === 1 ? locoMat : carMat);
      body.position.y = 2.0;
      body.castShadow = true;
      car.add(body);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(13.7, 0.25, 3.0), roofMat);
      roof.position.y = 3.6;
      car.add(roof);
    }

    cars.push(car);
    trainGroup.add(car);
  }

  railGroup.add(trainGroup);
  return { railGroup, train: { group: trainGroup, cars, path } };
}

/** Places every car of the train on its sample of the loop. */
export function stepSaltTrainVisual(
  train: BuiltKinoTrain,
  snapshot: SaltTrainSnapshot | undefined,
): void {
  if (!snapshot) {
    return;
  }
  snapshot.cars.forEach((car, index) => {
    const group = train.cars[index];
    if (!group) {
      return;
    }
    group.position.set(car.x, 0.25, car.z);
    group.rotation.y = car.heading - Math.PI / 2;
  });
}

function buildHorseOrDonkey(colorHex: number, scale: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x261810, roughness: 0.92 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 0.62 * scale, 1.55 * scale), bodyMat);
  torso.position.y = 1.15 * scale;
  torso.castShadow = true;
  g.add(torso);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.72 * scale, 0.36 * scale), bodyMat);
  neck.position.set(0, 1.55 * scale, 0.68 * scale);
  neck.rotation.x = 0.35;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3 * scale, 0.32 * scale, 0.62 * scale), bodyMat);
  head.position.set(0, 1.85 * scale, 0.92 * scale);
  g.add(head);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12 * scale, 0.65 * scale, 0.14 * scale), maneMat);
  tail.position.set(0, 1.0 * scale, -0.82 * scale);
  g.add(tail);

  for (const [lx, lz] of [[-0.22, 0.55], [0.22, 0.55], [-0.22, -0.55], [0.22, -0.55]] as const) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.9 * scale, 0.14 * scale), bodyMat);
    leg.position.set(lx * scale, 0.45 * scale, lz * scale);
    g.add(leg);
  }
  return g;
}

function buildWoodenCart(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b6343, roughness: 0.9 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x4a311e, roughness: 0.85 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 2.8), woodMat);
  bed.position.y = 0.85;
  bed.castShadow = true;
  g.add(bed);

  for (const side of [-0.8, 0.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 2.8), woodMat);
    rail.position.set(side, 1.25, 0);
    g.add(rail);
  }

  for (const [wx, wz] of [[-0.95, 0.7], [0.95, 0.7], [-0.95, -0.8], [0.95, -0.8]] as const) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 10), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.55, wz);
    g.add(wheel);
  }

  const horse = buildHorseOrDonkey(0x6f4e37, 1.0);
  horse.position.set(0, 0, 2.4);
  g.add(horse);
  return g;
}

function buildPangaBoat(accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.6 });
  const motorMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.5 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 5.8), hullMat);
  hull.position.y = 0.25;
  hull.castShadow = true;
  g.add(hull);

  const gunwale = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.18, 5.9), trimMat);
  gunwale.position.y = 0.65;
  g.add(gunwale);

  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.55), motorMat);
  motor.position.set(0, 0.6, -2.9);
  g.add(motor);
  return g;
}

export function buildKinoTraditionalTransports(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'kino_traditional_transports';

  // Horses & donkeys in Colisio, Centro & Artesanos
  const animals: readonly { readonly x: number; readonly z: number; readonly yaw: number; readonly color: number; readonly scale: number }[] = [
    { x: -135, z: 505, yaw: 0.8, color: 0x6f4e37, scale: 1.0 }, // Horse near Muelle
    { x: -35, z: 118, yaw: -0.5, color: 0x8d8780, scale: 0.76 }, // Donkey near Plaza Municipal
    { x: -245, z: -410, yaw: 1.2, color: 0x5c3a21, scale: 1.0 }, // Horse in Colisio
    { x: -410, z: -340, yaw: 0.4, color: 0x8d8780, scale: 0.76 }, // Donkey near Artesanos
  ];
  for (const a of animals) {
    const mesh = buildHorseOrDonkey(a.color, a.scale);
    mesh.position.set(a.x, 0, a.z);
    mesh.rotation.y = a.yaw;
    root.add(mesh);
  }

  // Wooden horse-drawn carts in Centro & Colisio
  for (const [cx, cz, yaw] of [[-125, 495, -0.7], [-50, 175, 0.5], [-270, -395, 1.1]] as const) {
    const cart = buildWoodenCart();
    cart.position.set(cx, 0, cz);
    cart.rotation.y = yaw;
    root.add(cart);
  }

  // Wooden fishing pangas bobbing beside Muelle Bahía de Kino
  const px = KINO_BAKED_PIER.endX;
  const pz = KINO_BAKED_PIER.endZ;
  for (const [ox, oz, yaw, accent] of [
    [-10, -8, -0.7, 0x1e5f74],
    [12, 8, -0.7, 0xc26d38],
    [-22, 12, -0.4, 0xd81b60],
  ] as const) {
    const panga = buildPangaBoat(accent);
    panga.position.set(px + ox, -0.55, pz + oz);
    panga.rotation.y = yaw;
    root.add(panga);
  }

  return root;
}
