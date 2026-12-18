# ADR-004 — Local-only save, no backend

- **Status:** accepted
- **Date:** 2026-12-13

## Context

The inherited game ships a Firebase Firestore leaderboard (“Reto AcaDevHack”)
with anonymous auth, emulators and online ranking. KINO VICE is a single-player
offline game; the leaderboard adds a network dependency, a privacy surface,
maintenance cost and content that is not part of the fiction.

## Decision

- **No backend.** Delete Firebase, Firestore rules, the leaderboard port and the
  Reto challenge.
- **Local save only:** `localStorage` under `kino_vice_save_v1`, with a
  versioned schema and migrations.
- **Autosave** on mission pass, business day tick, purchase and page hide.
- **Corrupt/missing save** falls back to a fresh game; boot never throws.
- **No telemetry, analytics, cookies or external requests.**

## Alternatives considered

1. **Keep the leaderboard as an optional mode.** Contradicts “pure game, no
   online ranking”; adds maintenance and moderation.
2. **IndexedDB for larger saves.** Not needed yet; localStorage is enough for a
   single save and simpler to test. Revisit if saves exceed ~1 MB.
3. **File export/import.** Useful later for backups; not required for VS.

## Consequences

**Positive:** fully offline, private, simple; tests use a fake storage adapter;
no server bills or keys.

**Negative:** no cloud sync or cross-device progress; a user clearing browser
data loses progress; save corruption must be handled carefully.

**Mitigation:** versioned schema, migrations, round-trip tests, optional
export/import in a later milestone, visible “saved” indicator.
