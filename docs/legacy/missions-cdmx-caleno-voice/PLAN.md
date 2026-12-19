# Plan: Distinct Missions, CDMX Bonus & Caleño Voices

- **Branch**: `feat/missions-cdmx-caleno-voice`
- **Goal**: Give every Cali mission a distinct GTA gameplay loop, add a standalone 3D CDMX Paseo de la Reforma / Ángel de la Independencia bonus mission, and replace chatty synthetic Web Speech with concise offline Colombian (`es-CO`) and Mexican (`es-MX`) neural voice clips.

## Scope & Milestones
1. **Multi-Map Domain & Headless Simulation**: Extend `CaliMapConfig`, `physics.ts`, `roadGraph.ts`, `trafficAi.ts`, and `gameWorld.ts` (`setMap`, `sampleMapElevation`, `stuntJumpCount`, `hasSwappedVehicle`, `glorietaDriftScore`, `rivalFinished`).
2. **CDMX Paseo de la Reforma & El Ángel 3D**: Add `src/config/cdmxMap.ts` and `src/world/cdmxLandmarks.ts`, plus `WorldRenderer.setMap` and `MinimapRenderer.setMap`.
3. **5 Distinct Missions**:
   - M1: On-foot vinyl heist + real `0★` escape (evade or Pay'n'Spray) before San Antonio hideout.
   - M2: 95s night freestyle (drift target + stunt jump + Cristo Rey climb, starting at `0★`).
   - M3: True 1st-place street race (`race_lost` failure if beaten).
   - M5: Multi-modal prompt heist (drive + vehicle swap + on-foot promenade + bank portico).
   - Bonus CDMX: 360° Ángel Glorieta drift + Reforma stunt jump + Zona Rosa police escape.
4. **Offline Caleño Voices (-75% chatter)**: Generate `public/audio/voices/*.mp3` (`es-CO-SalomeNeural`, `es-CO-GonzaloNeural`, `es-MX-JorgeNeural`), add `voiceClips.ts`, wire `VoiceEngine` clip playback + longer cooldowns, and mute minor ambient callouts/radio ads.
5. **HUD & Verification**: Add `★ BONUS · CDMX` card, objective progress bar, `race_lost` screen, unit/autopilot tests, `npm test && npm run typecheck && npm run lint && npm run build`, and live Playwright E2E evidence.
