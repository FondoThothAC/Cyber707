/**
 * Procedural 3D walkable interiors & exterior doorway entry markers for KINO VICE.
 * Each interior sits in a dedicated indoor space at y = INTERIOR_ELEVATION_Y (-120)
 * with floor, walls, warm lighting, custom furniture, host NPC, and glowing exit mat.
 */

import * as THREE from 'three';
import {
  KINO_INTERACTIVE_ZONES,
  type KinoInteractiveZone,
} from '../config/maps/kinoInteriors';

export const INTERIOR_ELEVATION_Y = -120;
export const INTERIOR_HALF_W = 6.8;
export const INTERIOR_HALF_D = 4.8;

export function createInteriorDoorMarkers(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'kino_interior_door_markers';

  for (const zone of KINO_INTERACTIVE_ZONES) {
    const color = zone.kind === 'safehouse' ? 0xffb800 : 0x00f0ff;
    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.55, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(zone.x, 0.08, zone.z);
    group.add(ring);

    const beamMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.6, 16, 1, true), beamMat);
    beam.position.set(zone.x, 1.35, zone.z);
    group.add(beam);
  }

  return group;
}

function createHostNpc(shirtHex: number): THREE.Group {
  const npc = new THREE.Group();
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.72, 0.3),
    new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.8 }),
  );
  torso.position.y = 1.1;
  npc.add(torso);
  const legs = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.75, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.85 }),
  );
  legs.position.y = 0.38;
  npc.add(legs);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.75 }),
  );
  head.position.y = 1.65;
  npc.add(head);
  return npc;
}

export function buildKinoInteriorRoom(zone: KinoInteractiveZone): THREE.Group {
  const room = new THREE.Group();
  room.name = `interior_room_${zone.id}`;
  room.position.set(0, INTERIOR_ELEVATION_Y, 0);

  const W = INTERIOR_HALF_W * 2 + 1.2;
  const D = INTERIOR_HALF_D * 2 + 1.2;
  const H = 4.2;

  // Floor & Ceiling
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ color: zone.interiorFloorColorHex, roughness: 0.82 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.9, side: THREE.DoubleSide }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  room.add(ceiling);

  // 4 Warm stucco walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8d5b7, roughness: 0.88 });
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.3), wallMat);
  northWall.position.set(0, H / 2, -D / 2);
  room.add(northWall);
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.3), wallMat);
  southWall.position.set(0, H / 2, D / 2);
  room.add(southWall);
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, D), wallMat);
  westWall.position.set(-W / 2, H / 2, 0);
  room.add(westWall);
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, D), wallMat);
  eastWall.position.set(W / 2, H / 2, 0);
  room.add(eastWall);

  // Warm interior ceiling light
  const light = new THREE.PointLight(0xffdfb0, 2.4, 24);
  light.position.set(0, H - 0.5, 0);
  room.add(light);

  // Glowing Exit Door Mat at South Wall (z = +4.1)
  const exitMat = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xffb800, transparent: true, opacity: 0.78 }),
  );
  exitMat.rotation.x = -Math.PI / 2;
  exitMat.position.set(0, 0.03, INTERIOR_HALF_D - 0.5);
  room.add(exitMat);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.75 });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x1b7a43, roughness: 0.85 });

  // Custom furniture by interior kind
  if (zone.kind === 'minigame_billar') {
    // 2 Green-felt pool tables + bar counter + Doña Brenda
    for (const tx of [-3.2, 2.6]) {
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 1.6), woodMat);
      table.position.set(tx, 0.42, -0.4);
      room.add(table);
      const felt = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 1.38), feltMat);
      felt.position.set(tx, 0.88, -0.4);
      room.add(felt);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.1, 1.0), woodMat);
    bar.position.set(0, 0.55, -3.6);
    room.add(bar);
    const npc = createHostNpc(0xd81b60);
    npc.position.set(0, 0, -4.3);
    room.add(npc);
  } else if (zone.kind === 'safehouse') {
    // Bed + wardrobe closet + kitchen table
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 2.6), woodMat);
    bed.position.set(-4.2, 0.32, -2.5);
    room.add(bed);
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.18, 2.0),
      new THREE.MeshStandardMaterial({ color: 0xc26d38, roughness: 0.9 }),
    );
    blanket.position.set(-4.2, 0.72, -2.2);
    room.add(blanket);
    const closet = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.9), woodMat);
    closet.position.set(4.5, 1.2, -3.8);
    room.add(closet);
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.8, 1.4), woodMat);
    table.position.set(0.5, 0.4, -1.5);
    room.add(table);
  } else {
    // Restaurant / Cafe / Shop / Dockhouse counter + tables + host NPC
    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.05, 1.0), woodMat);
    counter.position.set(0, 0.52, -3.2);
    room.add(counter);
    for (const tx of [-3.8, 3.8]) {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.78, 1.6), woodMat);
      tbl.position.set(tx, 0.39, 0.4);
      room.add(tbl);
    }
    const npc = createHostNpc(0x1e5f74);
    npc.position.set(0, 0, -4.0);
    room.add(npc);
  }

  return room;
}
