/**
 * Animation clip utilities. Pure clip data transforms (no rendering).
 */
import * as THREE from 'three';

const ROOT_BONE_PATTERN = /(hips|root)/i;

function trackTargetName(trackName: string): string {
  const bracket = /^\.bones\[([^\]]+)\]\./.exec(trackName);
  if (bracket?.[1]) {
    return bracket[1];
  }
  const dot = trackName.lastIndexOf('.');
  return dot > 0 ? trackName.slice(0, dot) : trackName;
}

/**
 * Returns a copy of the clip with the horizontal displacement of the root bone
 * (Hips in Mixamo rigs, root in Kenney rigs) removed. Root-motion clips bake the
 * character's forward travel into that track; zeroing X/Z makes the character
 * play in place so the simulation owns movement and nothing moves twice. The
 * vertical component is kept: it is the hip bob that keeps the feet planted.
 */
export function stripRootMotion(clip: THREE.AnimationClip): THREE.AnimationClip {
  const stripped = clip.clone();
  for (const track of stripped.tracks) {
    if (!track.name.endsWith('.position') || !ROOT_BONE_PATTERN.test(trackTargetName(track.name))) {
      continue;
    }
    const values = track.values;
    for (let i = 0; i + 2 < values.length; i += 3) {
      values[i] = 0;
      values[i + 2] = 0;
    }
  }
  return stripped;
}
