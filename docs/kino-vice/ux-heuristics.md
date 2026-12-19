# KINO VICE — 12 UI/UX rules

> Applied to every screen (title, HUD, pause, garage, overlays) and to all four
> input methods: keyboard, mouse, gamepad and touch. Verified manually per
> release; automated checks where noted.

| # | Rule | How KINO VICE applies it | Evidence |
|---|---|---|---|
| 1 | **Visibility of system status** | Wanted stars, cash, clock, speed, nitro, race position, objective step and distance are always on screen. | `kv-hud` panels in `hudController.ts` |
| 2 | **Match to the real world** | Sonoran Spanish, 1958 vocabulary, peso amounts, 24 h clock and AM radio labels. | `localeEs.ts`, `localeCity.ts` |
| 3 | **User control and freedom** | Pause (`Esc`), resume, restart, return to title, close garage, language reload. | `buildPauseOverlay`, `buildGarageOverlay` |
| 4 | **Consistency and standards** | One `kv-` design-token system, one button family, one overlay pattern. | `theme.css`, `kinoTheme.css` |
| 5 | **Error prevention** | Actions validate first: buying a business checks cash and era; unavailable missions are disabled; saves sanitize corrupt JSON. | `EconomyRuntime.buyBusiness`, `StorageAdapter`, `saveManager.ts` |
| 6 | **Recognition over recall** | Every action shows its key or button (`[F]`, `[G]`, `[R]`, `[Esc]`), including on the touch pad. | HUD hints, `localeEs.ts` controls |
| 7 | **Flexibility and efficiency** | Four input methods: keyboard, mouse/pointer-lock, gamepad (polled with edges) and on-screen touch joystick + buttons. | `inputManager.ts`, `buildTouchControls` |
| 8 | **Aesthetic and minimalist design** | Paper-ledger 1958 palette, limited hue set, no neon by default, one objective card at a time. | `kinoTheme.css`, `DESIGN.md` |
| 9 | **Help users recover from errors** | WebGL failure overlay with retry, corrupt save fallback, mission retry/time-up screens. | `buildWebglErrorOverlay`, `loadGame`, `busted` overlay |
| 10 | **Help and documentation** | Controls list on the title screen, in the pause menu and in `README.md`; each doc gate is reproducible. | `titleScreen.controlsTitle`, `README.md` |
| 11 | **Accessibility (WCAG AA)** | AA contrast, 44 px minimum touch targets, focus-visible rings, `aria-label` on icon/touch buttons, reduced-motion detection, ES/EN toggle. | `sceneSetup.detectReducedMotion`, `theme.css` focus styles, touch buttons with `aria-label` |
| 12 | **Performance as UX** | Quality governor with dynamic resolution, capped frame delta, batched static geometry, lazy asset loading, playable on integrated GPUs. | `qualityGovernor.ts`, `staticBatcher.ts`, `renderStats.ts` |

## Input matrix

| Action | Keyboard | Mouse | Gamepad | Touch |
|---|---|---|---|---|
| Move / drive | WASD / arrows | — | Left stick | Joystick |
| Look / camera | C to cycle | Drag / pointer lock | Right stick | Drag on canvas |
| Interact | F | — | Y / Triangle | `F` button |
| Brake / jump | Space | — | A / Cross | `␣` button |
| Boost | Shift | — | B / Circle | `⇧` button |
| Horn | H | — | L3 | `H` button |
| Pause | Esc | — | Start | `[Esc]` HUD hint |

Touch controls appear only on coarse pointers (`@media (pointer: coarse)`) and
only while a mission is running; every button has an `aria-label` and a 56 px
target, the joystick 112 px.
