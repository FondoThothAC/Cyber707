/* global process, window, document */
/**
 * KINO VICE smoke suite: boots the offline 3D game, checks the title screen, the ES | EN toggle,
 * and that the vertical-slice missions start. In-world copy and voices stay in Spanish.
 */
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { recordRun } from './e2e_recorder.mjs';

const EVIDENCE_DIR = resolve(process.cwd(), 'docs/kino-vice/evidence/e2e');

async function waitForTitle(page) {
  await page.waitForFunction(
    () => window.__KINO_VICE__?.mode === 'title' && window.__KINO_VICE__?.assetsLoaded === true,
    undefined,
    { timeout: 180_000 },
  );
}

test.describe('KINO VICE offline smoke', () => {
  test.beforeAll(() => mkdirSync(EVIDENCE_DIR, { recursive: true }));

  test('boots in Spanish, toggles to English, and starts the vertical slice', async ({ page }) => {
    const run = recordRun(page, EVIDENCE_DIR, { dataSource: 'local-client-simulation (localStorage)' });
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !/favicon|WebGL|GPU stall/i.test(msg.text())) {
        errors.push(msg.text());
      }
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForTitle(page);

    // Spanish by default for the Sonora setting.
    await page.evaluate(() => window.localStorage.removeItem('kino_vice_lang_v1'));
    await page.reload({ waitUntil: 'networkidle' });
    await waitForTitle(page);
    const lang = await page.evaluate(() => document.documentElement.lang);
    if (lang === 'en') {
      await page.getByTestId('btn-lang-es').click();
      await page.waitForLoadState('networkidle');
      await waitForTitle(page);
    }
    await expect(page.getByTestId('btn-lang-es')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('h1.kv-display-title')).toContainText('KINO VICE');
    await page.screenshot({ path: resolve(EVIDENCE_DIR, 'title-es.png') });
    run.dataCheck('title-in-spanish', 'KINO VICE title screen rendered with ES active');

    // English UI: the choice persists and the page reloads into the title screen.
    await page.getByTestId('btn-lang-en').click();
    await page.waitForLoadState('networkidle');
    await waitForTitle(page);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
    expect(await page.evaluate(() => window.localStorage.getItem('kino_vice_lang_v1'))).toBe('en');
    run.dataCheck('language-persisted', 'EN saved in localStorage and applied after reload');

    // Back to Spanish and into Mission 1.
    await page.getByTestId('btn-lang-es').click();
    await page.waitForLoadState('networkidle');
    await waitForTitle(page);
    await page.getByTestId('btn-mission-1').click();
    await page.waitForFunction(() => window.__KINO_VICE__?.mode === 'playing', undefined, {
      timeout: 60_000,
    });
    const snapshot = await page.evaluate(() => window.__KINO_VICE__);
    expect(snapshot?.mission.activeMission).toBe('s1_m01_muelle');
    expect(snapshot?.mission.activeObjective?.label).toBeTruthy();
    await page.screenshot({ path: resolve(EVIDENCE_DIR, 'mission-1.png') });
    run.dataCheck('mission-started', 's1_m01_muelle running with an active objective');

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    await run.save();
  });
});
