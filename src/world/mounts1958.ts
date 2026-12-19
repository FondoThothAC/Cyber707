import * as THREE from 'three';
import type { MountKind } from '../types/sandbox';

export function buildMountMesh(kind: MountKind): THREE.Group {
  const group = new THREE.Group();
  group.name = `mount_${kind}`;

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.88 });

  if (kind === 'bicycle' || kind === 'motorcycle') {
    const frameColor = kind === 'bicycle' ? 0x2b6cb0 : 0xb8522e;
    const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.45, metalness: 0.4 });
    const radius = kind === 'bicycle' ? 0.36 : 0.34;
    const tube = kind === 'bicycle' ? 0.05 : 0.1;

    for (const zOff of [-0.62, 0.62]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 16), wheelMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(0, radius + tube, zOff);
      wheel.castShadow = true;
      group.add(wheel);
    }

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.35, 1.15), frameMat);
    frame.position.set(0, 0.65, 0);
    frame.castShadow = true;
    group.add(frame);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), frameMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.95, 0.48);
    group.add(handlebar);
    return group;
  }

  if (kind === 'cart') {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 2.0), woodMat);
    bed.position.set(0, 0.65, 0);
    bed.castShadow = true;
    group.add(bed);

    for (const xOff of [-0.75, 0.75]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 12), woodMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(xOff, 0.45, 0);
      wheel.castShadow = true;
      group.add(wheel);
    }
    return group;
  }

  // horse
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.85 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 1.55), coatMat);
  torso.position.set(0, 1.1, 0);
  torso.castShadow = true;
  group.add(torso);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.35), coatMat);
  neck.position.set(0, 1.48, 0.68);
  neck.rotation.x = 0.35;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.52), coatMat);
  head.position.set(0, 1.72, 0.92);
  group.add(head);

  for (const [lx, lz] of [[-0.22, -0.58], [0.22, -0.58], [-0.22, 0.58], [0.22, 0.58]] as const) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.85, 6), coatMat);
    leg.position.set(lx, 0.42, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  return group;
}
