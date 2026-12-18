/**
 * Offline neural voice clip manifest (es-MX).
 * Paths resolve through publicAssetUrl() so subpath deployments work identically to root dev.
 */

import { publicAssetUrl } from '../config/publicPaths';

export interface VoiceClipSpec {
  readonly file: string;
  readonly voiceLabel: string;
}

/** Empty until Kino voice lines are recorded: the engine then uses Web Speech synthesis. */
export const VOICE_CLIPS: Readonly<Record<string, VoiceClipSpec>> = {};

export function resolveVoiceClipSpec(
  clipId: string | undefined,
): { readonly url: string; readonly voiceLabel: string } | null {
  if (!clipId) {
    return null;
  }
  const spec = VOICE_CLIPS[clipId];
  if (!spec) {
    return null;
  }
  return {
    url: publicAssetUrl(spec.file),
    voiceLabel: spec.voiceLabel,
  };
}
