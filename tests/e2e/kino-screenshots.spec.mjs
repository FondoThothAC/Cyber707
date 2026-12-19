/* global process, window */
/**
 * Gameplay screenshot tour: title, garage, mission on foot, driving and pause.
 * Saved to docs/kino-vice/evidence/gameplay/ for the UI polish review.
 */
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const EVIDENCE_DIR = resolve(process.cwd(), 'docs/kino-vice/evidence/gameplay');

async function waitForTitle(page) {
  await page.waitForFunction(
    () => window.__KINO_VICE__?.mode === 'title' && window.__KINO_VICE__?.assetsLoaded === true,
    undefined,
    { timeout: 180_000 },
  );
}

async function shot(page, name) {
  await page.screenshot({ path: resolve(EVIDENCE_DIR, name) });
}

test.describe('KINO VICE gameplay screens', () => {
  test.beforeAll(() => mkdirSync(EVIDENCE_DIR, { recursive: true }));

  test('captures the main gameplay states', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForTitle(page);
    await page.waitForTimeout(800);
    await shot(page, '01-title.png');

    // Garage from the title screen.
    await page.keyboard.press('KeyG');
    await page.waitForTimeout(900);
    await shot(page, '02-garage.png');
    await page.keyboard.press('KeyG');
    await page.waitForTimeout(500);

    // Sol de Plomo tutorial starts at Hermosillo Central Station.
    await page.getByTestId('btn-mission-0').click();
    await page.waitForFunction(
      () =>
        window.__KINO_VICE__?.mode === 'playing' &&
        window.__KINO_VICE__?.mission.activeMission === 'sd_m01_tutorial',
      undefined,
      { timeout: 60_000 },
    );
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(3000);
    await page.keyboard.up('ArrowUp');
    await page.waitForTimeout(1500);
    await shot(page, '06-tutorial-hermosillo.png');
    await page.evaluate(() => window.__KINO_DEBUG__?.teleport(3480, 780));
    await page.waitForTimeout(1800);
    await shot(page, '07-plaza-hermosillo.png');
    await page.keyboard.press('Escape');
    await page.getByTestId('btn-pause-title').click();
    await page.waitForFunction(() => window.__KINO_VICE__?.mode === 'title', undefined, {
      timeout: 30_000,
    });

    // Mission 1 on foot.
    await page.getByTestId('btn-mission-1').click();
    await page.waitForFunction(() => window.__KINO_VICE__?.mode === 'playing', undefined, {
      timeout: 60_000,
    });
    await page.waitForTimeout(1500);
    await shot(page, '03-mission-on-foot.png');

    // Walk to the car spawn (behind-left of the player), board and drive into town.
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(2500);
    await page.keyboard.up('ArrowDown');
    await page.keyboard.press('KeyF');
    await page.waitForTimeout(600);
    const driving = await page.evaluate(() => window.__KINO_VICE__?.world.player.mode === 'driving');
    if (driving) {
      await page.keyboard.down('ArrowUp');
      await page.waitForTimeout(5000);
      await page.keyboard.up('ArrowUp');
    }
    await shot(page, '04-driving.png');
    expect(driving, 'player boarded the car near the spawn').toBe(true);

    // Pause overlay.
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    await shot(page, '05-pause.png');
    expect(await page.evaluate(() => window.__KINO_VICE__?.mode)).toBe('paused');
  });
});
