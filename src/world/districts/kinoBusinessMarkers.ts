/**
 * In-world markers for the businesses of the vertical slice: a post with an
 * illuminated sign, placed at their Kino Viejo locations.
 */

import * as THREE from 'three';
import { createNeonSignTexture } from '../pbrTextures';

export interface KinoBusinessMarkerSpec {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly accentHex: number;
}

export const KINO_BUSINESS_MARKERS: readonly KinoBusinessMarkerSpec[] = [
  { id: 'abarrotes_ortega', name: 'Abarrotes Ortega', x: -38, z: 138, accentHex: 0xc9972c },
  { id: 'taller_kino', name: 'Taller Kino', x: -124, z: 516, accentHex: 0x2b6cb0 },
  { id: 'taller_don_chema', name: 'Taller Don Chema', x: 3700, z: 900, accentHex: 0xc9972c },
];

export function buildKinoBusinessMarkers(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'kino_business_markers';

  const postMat = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.6, metalness: 0.4 });

  for (const spec of KINO_BUSINESS_MARKERS) {
    const marker = new THREE.Group();
    marker.name = `business_${spec.id}`;
    marker.position.set(spec.x, 0, spec.z);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.1, 5), postMat);
    post.position.y = 1.55;
    marker.add(post);

    const signTex = createNeonSignTexture(spec.name, spec.accentHex);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.55,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), signMat);
    sign.position.y = 2.7;
    sign.userData.surfaceRole = 'sign';
    marker.add(sign);

    group.add(marker);
  }

  return group;
}
