---
name: "KINO VICE — Desierto y Mar (1958)"
version: "0.1.0"
colors:
  primary: "#8C2F1B"
  primary_accent: "#C24A2C"
  primary_hover: "#A63A22"
  secondary: "#0E6B73"
  secondary_hover: "#0B555C"
  surface: "#101B2D"
  surface_glass: "rgba(16, 27, 45, 0.82)"
  paper: "#F4E9D8"
  paper_alt: "#E8D8BE"
  ink: "#1C1A17"
  text: "#F8F3E7"
  text_muted: "#CDBFA6"
  text_on_accent: "#FFFFFF"
  border: "rgba(232, 201, 160, 0.35)"
  brass: "#B8892B"
  success: "#2F6B4F"
  warning: "#8A5600"
  error: "#A32626"
  police_red: "#A32626"
  police_blue: "#2E5F8A"
typography:
  font_display: "\"Arial Narrow\", \"Impact\", \"Bahnschrift Condensed\", system-ui, sans-serif"
  font_body: "Georgia, \"Times New Roman\", serif"
  font_sans: "\"Segoe UI\", system-ui, -apple-system, sans-serif"
  font_mono: "\"Courier New\", ui-monospace, monospace"
  scale:
    display: "clamp(2.25rem, 6vw, 4.5rem)/0.95"
    h1: "1.875rem/1.15"
    h2: "1.25rem/1.25"
    body: "0.9375rem/1.5"
    caption: "0.75rem/1.3"
rounded:
  sm: "2px"
  md: "4px"
  lg: "8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button_primary:
    background: "{colors.primary_accent}"
    hover_background: "{colors.primary_hover}"
    color: "{colors.text_on_accent}"
    radius: "{rounded.md}"
    padding: "{spacing.sm} {spacing.lg}"
  button_secondary:
    background: "{colors.secondary}"
    hover_background: "{colors.secondary_hover}"
    color: "{colors.text_on_accent}"
    radius: "{rounded.md}"
    padding: "{spacing.sm} {spacing.lg}"
  hud_panel:
    background: "{colors.surface_glass}"
    color: "{colors.text}"
    border: "1px solid {colors.border}"
    radius: "{rounded.lg}"
    padding: "{spacing.sm} {spacing.md}"
  paper_panel:
    background: "{colors.paper}"
    color: "{colors.ink}"
    border: "1px solid {colors.brass}"
    radius: "{rounded.md}"
    padding: "{spacing.md}"
  stamp_badge:
    background: "{colors.paper_alt}"
    color: "{colors.primary}"
    border: "2px solid {colors.primary}"
    radius: "{rounded.sm}"
---
# DESIGN.md — KINO VICE (Desierto y Mar, 1958)

## Overview
Paper-ledger UI over a sun-bleached Sonoran world. High-contrast, tactile, and
deliberately analog: ink, stamps, ticket stubs and analog gauges over the 3D
viewport. WCAG 2.1 AA (`>= 4.5:1` body text), 100% offline system fonts. This is
the **1958–1969** era; later seasons evolve the tokens (see §Era evolution).

## Colors
Deep night navy `{colors.surface}` with warm off-white `{colors.text}` for HUD
panels. Paper `{colors.paper}` with ink `{colors.ink}` for menus, ledgers and
dialogue cards. Terracotta `{colors.primary}` for headings and stamps; coral
`{colors.primary_accent}` only as a fill with white text (large accents). Sea
teal `{colors.secondary}` for primary actions and navigation. Brass
`{colors.brass}` for rules, frames and currency. Reserve `{colors.police_red}` /
`{colors.police_blue}` for wanted states, always paired with icon/label. Never
use color alone to convey state.

## Typography
Poster titles use `font_display` (condensed, uppercase, slight italic). Narrative
and ledger copy use `font_body` (serif) to feel printed. HUD labels and controls
use `font_sans`. Cash, dates, timers and speed use `font_mono` with
`font-variant-numeric: tabular-nums`. No external font files.

## Layout
Keep `>= 70%` of the central 3D viewport unobstructed. Five edge zones with
`{spacing.md}` inset (`{spacing.sm}` under 640px): top-left date/cash, top-right
wanted, bottom-left minimap, bottom-center objective/prompt, bottom-right
speed/vehicle. Z-index: `0` canvas, `10` passive HUD, `20` dialogue/prompts,
`30` pause/ledger, `40` title/victory. Responsive 375–1440px+, no horizontal
scroll.

## Elevation & Depth
HUD panels use `backdrop-filter: blur(8px)` and a 1px sand border. Paper panels
are opaque with a hard, short drop shadow (`0 6px 0 rgba(28,26,23,0.25)`) like a
stack of ledgers. Avoid neon glows; use warm rim light and dust motes instead.

## Shapes
2px corners for stamps/tickets, 4px for buttons, 8px for paper cards and HUD
panels. Rules and dividers are 1px brass. Keycaps look like stamped metal.

## Components
Buttons: paper/ink default, coral or teal fill for primary actions, hover shifts
one shade darker and lifts 1px, `focus-visible` 2px teal ring with 2px offset,
active presses down, disabled at 45% opacity, loading shows a fixed-width stamp.
Minimum touch target 44×44px. Passive HUD wrappers are `pointer-events: none`.
Business UI uses ledger tabs: Resumen, Inventario, Personal, Proveedor, Precios,
Seguridad; empty states read like stamped notices, not spinners.

## Do's and Don'ts
- **Do** source all player copy from `src/config/locale*.ts`; keep 1958 free of
  anachronisms (no neon signage, smartphones, modern cars or cybercafés).
- **Do** support `prefers-reduced-motion: reduce` (no pulsing markers, no camera
  shake beyond a static cue) and subtitles for every voice line.
- **Do** use sepia/teal color grading, dust, heat haze and incandescent night
  lighting to sell the decade.
- **Don't** hardcode hex colors in components, fetch external fonts/CDNs, or
  cover the driving sightline with opaque boxes.
- **Don't** use GTA/Rockstar trade dress, logos, music or assets.

## Era evolution
- **1970s:** olive/mustard, chrome, rounded rectangles, bolder sans.
- **1980s:** neon magenta/cyan, grid, VHS scanlines (tasteful).
- **1990s:** beige/teal, early digital UI, pixel icons.
- **2000s:** glass, blue gradients, modern maps.
Each era ships its own token file; the 1958 layer is the default.
