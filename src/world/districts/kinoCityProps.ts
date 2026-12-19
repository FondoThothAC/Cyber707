/**
 * Modular 1958 street furniture for Bahía de Kino, inspired by Kenney's city-kit approach:
 * small, reusable, shared-material props placed deterministically along the baked roads and parks.
 * Pure Three.js, no DOM.
 */

import * as THREE from 'three';
import { KINO_BAKED_PARKS, KINO_BAKED_PIER, KINO_MAP } from '../../config/maps/kino';

export interface KinoCityPropsSummary {
  readonly lamps: number;
  readonly powerPoles: number;
  readonly benches: number;
  readonly trashCans: number;
  readonly marketStalls: number;
  readonly bicycles: number;
  readonly bulletinBoards: number;
}

interface PropsMaterials {
  readonly iron: THREE.MeshStandardMaterial;
  readonly lampGlass: THREE.MeshStandardMaterial;
  readonly wood: THREE.MeshStandardMaterial;
  readonly tin: THREE.MeshStandardMaterial;
  readonly awning: THREE.MeshStandardMaterial;
  readonly paper: THREE.MeshStandardMaterial;
}

function createMaterials(): PropsMaterials {
  return {
    iron: new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.55, metalness: 0.45 }),
    lampGlass: new THREE.MeshStandardMaterial({
      color: 0xffd98a,
      emissive: 0xffb800,
      emissiveIntensity: 0.7,
      roughness: 0.35,
    }),
    wood: new THREE.MeshStandardMaterial({ color: 0x8b6343, roughness: 0.9 }),
    tin: new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.6, metalness: 0.3 }),
    awning: new THREE.MeshStandardMaterial({ color: 0xb3282b, roughness: 0.8 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xf5ecd9, roughness: 0.95 }),
  };
}

function addLamp(parent: THREE.Group, x: number, z: number, mats: PropsMaterials): void {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.4, 5), mats.iron);
  post.position.set(x, 2.2, z);
  parent.add(post);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), mats.lampGlass);
  glass.position.set(x, 4.45, z);
  parent.add(glass);
}

function addPowerPole(parent: THREE.Group, x: number, z: number, yaw: number, mats: PropsMaterials): void {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.2, 5), mats.wood);
  pole.position.set(x, 3.6, z);
  parent.add(pole);
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.14), mats.wood);
  crossbar.position.set(x, 6.6, z);
  crossbar.rotation.y = yaw;
  parent.add(crossbar);
}

function addBench(parent: THREE.Group, x: number, z: number, yaw: number, mats: PropsMaterials): void {
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.5), mats.wood);
  seat.position.set(x, 0.5, z);
  seat.rotation.y = yaw;
  parent.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.08), mats.wood);
  back.position.set(x, 0.85, z);
  back.rotation.y = yaw;
  parent.add(back);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.4), mats.iron);
    leg.position.set(x + Math.cos(yaw) * side * 0.75, 0.25, z - Math.sin(yaw) * side * 0.75);
    parent.add(leg);
  }
}

function addTrashCan(parent: THREE.Group, x: number, z: number, mats: PropsMaterials): void {
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.8, 8), mats.tin);
  can.position.set(x, 0.4, z);
  parent.add(can);
}

function addMarketStall(parent: THREE.Group, x: number, z: number, yaw: number, mats: PropsMaterials): void {
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.1), mats.wood);
  table.position.set(x, 0.9, z);
  table.rotation.y = yaw;
  parent.add(table);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 4), mats.wood);
    post.position.set(x + Math.cos(yaw) * side * 1.0, 1.15, z - Math.sin(yaw) * side * 1.0);
    parent.add(post);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.6), mats.awning);
  awning.position.set(x, 2.35, z);
  awning.rotation.y = yaw;
  parent.add(awning);
}

function addBicycle(parent: THREE.Group, x: number, z: number, yaw: number, mats: PropsMaterials): void {
  for (const side of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 5, 10), mats.iron);
    wheel.position.set(x + Math.cos(yaw) * side * 0.5, 0.32, z - Math.sin(yaw) * side * 0.5);
    wheel.rotation.y = yaw;
    parent.add(wheel);
  }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.06), mats.iron);
  frame.position.set(x, 0.55, z);
  frame.rotation.y = yaw;
  parent.add(frame);
}

function addBulletinBoard(parent: THREE.Group, x: number, z: number, yaw: number, mats: PropsMaterials): void {
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 0.1), mats.wood);
    post.position.set(x + Math.cos(yaw) * side * 0.7, 1.0, z - Math.sin(yaw) * side * 0.7);
    parent.add(post);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.08), mats.wood);
  board.position.set(x, 1.6, z);
  board.rotation.y = yaw;
  parent.add(board);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), mats.paper);
  paper.position.set(x + Math.sin(yaw) * 0.05, 1.6, z + Math.cos(yaw) * 0.05);
  paper.rotation.y = yaw;
  parent.add(paper);
}

/** Builds every street prop group and returns it with the placed counts. */
export function buildKinoCityProps(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'kino_city_props';
  const mats = createMaterials();

  const lamps = new THREE.Group();
  lamps.name = 'street_lamps';
  const powerPoles = new THREE.Group();
  powerPoles.name = 'power_poles';
  const benches = new THREE.Group();
  benches.name = 'benches';
  const trashCans = new THREE.Group();
  trashCans.name = 'trash_cans';
  const marketStalls = new THREE.Group();
  marketStalls.name = 'market_stalls';
  const bicycles = new THREE.Group();
  bicycles.name = 'bicycles';
  const bulletinBoards = new THREE.Group();
  bulletinBoards.name = 'bulletin_boards';

  KINO_MAP.roads.forEach((road, index) => {
    const dx = road.end.x - road.start.x;
    const dz = road.end.z - road.start.z;
    const length = Math.hypot(dx, dz);
    if (length < 4) return;
    const nx = -dz / length;
    const nz = dx / length;
    const side = index % 2 === 0 ? 1 : -1;
    const offset = road.width * 0.5 + 1.4;

    if (index % 7 === 0) {
      addLamp(lamps, road.start.x + nx * offset * side, road.start.z + nz * offset * side, mats);
    }
    if (index % 11 === 0) {
      addPowerPole(
        powerPoles,
        road.start.x - nx * offset * side,
        road.start.z - nz * offset * side,
        Math.atan2(dz, dx),
        mats,
      );
    }
  });

  for (const park of KINO_BAKED_PARKS) {
    const isPlaza = /plaza/i.test(park.name);
    const r = Math.min(park.w, park.d) * 0.5;
    addBench(benches, park.x + r * 0.6, park.z, 0, mats);
    addBench(benches, park.x - r * 0.6, park.z, Math.PI, mats);
    addTrashCan(trashCans, park.x + r * 0.8, park.z + 2, mats);
    addTrashCan(trashCans, park.x - r * 0.8, park.z - 2, mats);
    if (isPlaza) {
      for (let i = 0; i < 3; i += 1) {
        addMarketStall(marketStalls, park.x - 8 + i * 7, park.z + r * 0.7, i * 0.4 - 0.4, mats);
      }
      addBulletinBoard(bulletinBoards, park.x + r * 0.5, park.z - r * 0.5, 0.5, mats);
      for (let i = 0; i < 5; i += 1) {
        addBicycle(bicycles, park.x - 4 + i * 1.6, park.z + r * 0.3, Math.PI / 2, mats);
      }
    }
  }

  // Bicycles and a notice board by the pier start, where fishermen leave their bikes.
  for (let i = 0; i < 4; i += 1) {
    addBicycle(bicycles, KINO_BAKED_PIER.startX + 6 + i * 1.5, KINO_BAKED_PIER.startZ + 4, Math.PI / 2, mats);
  }
  addBulletinBoard(bulletinBoards, KINO_BAKED_PIER.startX + 8, KINO_BAKED_PIER.startZ + 8, -0.4, mats);

  group.add(lamps, powerPoles, benches, trashCans, marketStalls, bicycles, bulletinBoards);

  const summary: KinoCityPropsSummary = {
    lamps: lamps.children.length / 2,
    powerPoles: powerPoles.children.length / 2,
    benches: benches.children.length / 4,
    trashCans: trashCans.children.length,
    marketStalls: marketStalls.children.length / 4,
    bicycles: bicycles.children.length / 3,
    bulletinBoards: bulletinBoards.children.length / 4,
  };
  group.userData.summary = summary;
  return group;
}
