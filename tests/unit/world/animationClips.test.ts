import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stripRootMotion } from '../../../src/world/animationClips';

function makeClip(): THREE.AnimationClip {
  const times = [0, 1];
  const values = [1, 2, 3, 4, 5, 6];
  return new THREE.AnimationClip('walk', 1, [
    new THREE.VectorKeyframeTrack('mixamorigHips.position', times, values),
    new THREE.QuaternionKeyframeTrack('mixamorigHips.quaternion', times, [0, 0, 0, 1, 0, 0, 0, 1]),
    new THREE.VectorKeyframeTrack('mixamorigSpine.position', times, values),
    new THREE.VectorKeyframeTrack('root.position', times, values),
  ]);
}

describe('stripRootMotion', () => {
  it('zeros horizontal root translation, keeps the hip bob and every other track', () => {
    const stripped = stripRootMotion(makeClip());
    const byName = new Map(stripped.tracks.map((track) => [track.name, Array.from(track.values)]));

    // Hips: X/Z zeroed, Y kept -> (0, 2, 0), (0, 5, 0)
    expect(byName.get('mixamorigHips.position')).toEqual([0, 2, 0, 0, 5, 0]);
    expect(byName.get('root.position')).toEqual([0, 2, 0, 0, 5, 0]);
    // Non-root position tracks and rotations are untouched.
    expect(byName.get('mixamorigSpine.position')).toEqual([1, 2, 3, 4, 5, 6]);
    expect(byName.get('mixamorigHips.quaternion')).toEqual([0, 0, 0, 1, 0, 0, 0, 1]);
  });

  it('does not mutate the original clip', () => {
    const original = makeClip();
    stripRootMotion(original);
    const hips = original.tracks.find((track) => track.name === 'mixamorigHips.position');
    expect(Array.from(hips?.values ?? [])).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
