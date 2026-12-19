/* global window */
/**
 * Plays M01 "Bienvenido al Infierno" end to end in the browser:
 * shoot both Garza thugs, hijack the parked classic, shake the 2-star patrol,
 * drive to Don Chema's taller and assert the mission passed + saved progress.
 */
import { expect, test } from '@playwright/test';

async function waitForTitle(page) {
  await page.waitForFunction(
    () => window.__KINO_VICE__?.mode === 'title' && window.__KINO_VICE__?.assetsLoaded === true,
    undefined,
    { timeout: 180_000 },
  );
}

test('plays M01 tutorial end to end and persists progress', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/', { waitUntil: 'networkidle' });
  await waitForTitle(page);

  await page.getByTestId('btn-mission-0').click();
  await page.waitForFunction(
    () =>
      window.__KINO_VICE__?.mode === 'playing' &&
      window.__KINO_VICE__?.mission.activeMission === 'sd_m01_tutorial',
    undefined,
    { timeout: 60_000 },
  );

  // 1. Talk to the station master (interact objective at the station).
  await page.evaluate(() => window.__KINO_DEBUG__.teleport(3040, 600));
  await page.waitForTimeout(300);
  await page.keyboard.press('KeyF');
  await page.waitForFunction(
    () => window.__KINO_VICE__?.mission.activeObjective?.id === 'm01_thugs',
    undefined,
    { timeout: 20_000 },
  );

  // 2. Defeat both thugs with the revolver.
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const alive = await page.evaluate(
      () => (window.__KINO_VICE__.world.thugs ?? []).filter((thug) => thug.alive),
    );
    if (alive.length === 0) break;
    const target = alive[0];
    await page.evaluate(
      ({ x, z }) => window.__KINO_DEBUG__.teleport(x, z + 1.2),
      target,
    );
    await page.waitForTimeout(420);
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(120);
  }
  await page.waitForFunction(
    () =>
      (window.__KINO_VICE__?.world.thugs ?? []).every((thug) => !thug.alive) &&
      window.__KINO_VICE__?.mission.activeObjective?.id === 'm01_steal',
    undefined,
    { timeout: 20_000 },
  );

  // 3. Hijack the parked classic next to the station.
  await page.evaluate(() => window.__KINO_DEBUG__.teleport(3010, 645));
  await page.waitForTimeout(400);
  await page.keyboard.press('KeyF');
  await page.waitForFunction(
    () => window.__KINO_VICE__?.world.lastHijackedVehicleId === 'parked_station_classic',
    undefined,
    { timeout: 20_000 },
  );
  await page.waitForFunction(
    () => window.__KINO_VICE__?.mission.activeObjective?.id === 'm01_escape',
    undefined,
    { timeout: 20_000 },
  );

  // 4. Shake the 2-star patrol: drive far out of the city and wait for the heat to drop.
  await page.evaluate(() => window.__KINO_DEBUG__.teleport(3090, 2400));
  await page.waitForFunction(
    () => window.__KINO_VICE__?.world.wantedStars === 0,
    undefined,
    { timeout: 120_000 },
  );
  await page.waitForFunction(
    () => window.__KINO_VICE__?.mission.activeObjective?.id === 'm01_taller',
    undefined,
    { timeout: 20_000 },
  );

  // 5. Reach Don Chema's taller at the Cerro de la Campana.
  await page.evaluate(() => window.__KINO_DEBUG__.teleport(3700, 900));
  await page.waitForFunction(
    () => window.__KINO_VICE__?.mission.mode === 'mission_passed',
    undefined,
    { timeout: 20_000 },
  );

  const snapshot = await page.evaluate(() => window.__KINO_VICE__);
  expect(snapshot?.mission.mode).toBe('mission_passed');
  expect(snapshot?.mission.rewardCop).toBe(150);

  const records = await page.evaluate(() => window.localStorage.getItem('kino_vice_records_v1'));
  expect(records).toBeTruthy();
  expect(records).toContain('sd_m01_tutorial');
});
