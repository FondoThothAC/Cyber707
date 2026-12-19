/* global process, window */
/**
 * Aerial comparison captures for the three connected zones
 * (Kino / Costa Agrícola / Hermosillo) so density can be compared at a glance.
 */
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const EVIDENCE_DIR = resolve(process.cwd(), 'docs/kino-vice/evidence/aerial');

const ZONES = [
  { id: 'kino', x: 0, z: 300, height: 420 },
  { id: 'kino_wide', x: 0, z: 550, height: 700 },
  { id: 'kino_norte', x: -200, z: -450, height: 380 },
  { id: 'kino_playa', x: -200, z: 500, height: 380 },
  { id: 'kino_este', x: 650, z: 100, height: 380 },
  { id: 'costa', x: 2100, z: 700, height: 380 },
  { id: 'hermosillo', x: 3500, z: 0, height: 480 },
  { id: 'sierra_norte', x: 2400, z: -1500, height: 320 },
  { id: 'cdmx', x: 7000, z: 0, height: 380 },
];

test.describe('KINO VICE aerial views', () => {
  test.beforeAll(() => mkdirSync(EVIDENCE_DIR, { recursive: true }));

  test('captures an aerial view of each zone', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => window.__KINO_VICE__?.mode === 'title' && window.__KINO_VICE__?.assetsLoaded === true,
      undefined,
      { timeout: 180_000 },
    );
    await page.getByTestId('btn-free-roam').click();
    await page.waitForFunction(() => window.__KINO_VICE__?.mode === 'playing', undefined, {
      timeout: 60_000,
    });

    for (const zone of ZONES) {
      await page.evaluate(
        ({ x, z, height }) => window.__KINO_DEBUG__?.aerial(x, z, height),
        zone,
      );
      await page.waitForTimeout(1200);
      await page.screenshot({ path: resolve(EVIDENCE_DIR, `${zone.id}.png`) });
    }

    expect(ZONES).toHaveLength(9);
  });
});
