import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createTrackedPage } from '../lib/browser.mjs';
import {
  checkOverflowAndBounds,
  checkThaiDateInHeader,
  getSurfaceSnapshot,
  getThemeToggleButton,
  parseStoredTheme,
  readLocalStorageItem,
  waitForThemeState,
} from '../lib/dom-oracles.mjs';

export async function runTier4(ctx) {
  const { reporter, browser, baseUrl, targetDir, smoke, allowOfflineFonts, spawnLiveServer } = ctx;

  await reporter.runTest(
    {
      id: 'T4-01',
      tier: 4,
      area: 'Real-World Scenarios',
      name: 'Morning Desktop Reader Inspection (1440x900 Light)',
    },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const header = tracked.page.locator('header').first();
        const main = tracked.page.locator('main').first();
        const footer = tracked.page.locator('footer').first();
        await header.waitFor({ state: 'visible' });
        await main.waitFor({ state: 'visible' });
        await footer.waitFor({ state: 'visible' });

        const headerText = await header.innerText();
        assert.match(headerText, /Daily Weather\s*&\s*News/i);
        assert.match(headerText, /Live API/i);
        assert.doesNotMatch(headerText, /Mock Mode/i);
        assert.ok((await checkThaiDateInHeader(tracked.page)).ok, 'Morning reader must see current Thai date');

        await waitForThemeState(tracked.page, 'light');
        const snap = await getSurfaceSnapshot(tracked.page);
        assert.ok(snap.cardBackgrounds.length >= 1, 'Expected Bento cards inside <main>');

        await footer.scrollIntoViewIfNeeded();
        const footerText = await footer.innerText();
        assert.match(footerText, /OpenWeatherMap/i);
        assert.match(footerText, /SerpApi/i);
        assert.match(footerText, /Live API|Vite Proxy/i);
        assert.ok((await checkOverflowAndBounds(tracked.page)).noOverflow);
        tracked.assertNoRuntimeErrors('T4-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T4-02',
      tier: 4,
      area: 'Real-World Scenarios',
      name: 'Evening Dark-Mode Switch & Next-Session Return',
    },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'dark');
        tracked.assertNoRuntimeErrors('T4-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T4-03',
      tier: 4,
      area: 'Real-World Scenarios',
      name: 'Mobile Commuter One-Handed Check (390x844)',
    },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 390, height: 844 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        let ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow && ov.outOfBounds.length === 0, 'Mobile initial layout overflowed');

        await tracked.page.locator('footer').first().scrollIntoViewIfNeeded();
        await tracked.page.evaluate(() => window.scrollTo(0, 0));

        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, 'Mobile Dark overflow');

        await toggle.click();
        await waitForThemeState(tracked.page, 'light');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'light');
        tracked.assertNoRuntimeErrors('T4-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T4-04',
      tier: 4,
      area: 'Real-World Scenarios',
      name: 'Keyboard-Only Accessible User Journey (Tab + Enter + Space)',
    },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        const toggleHandle = await toggle.elementHandle();

        let focusedToggle = false;
        for (let i = 0; i < 20; i += 1) {
          await tracked.page.keyboard.press('Tab');
          focusedToggle = await tracked.page.evaluate((el) => document.activeElement === el, toggleHandle);
          if (focusedToggle) break;
        }
        assert.ok(focusedToggle, 'Theme toggle button was not reachable via keyboard Tab');

        await tracked.page.keyboard.press('Enter');
        await waitForThemeState(tracked.page, 'dark');
        const darkLabel = await toggle.getAttribute('aria-label');
        assert.ok(darkLabel && darkLabel.trim().length > 0, 'Toggle lost aria-label in Dark mode');

        await tracked.page.keyboard.press('Space');
        await waitForThemeState(tracked.page, 'light');
        const lightLabel = await toggle.getAttribute('aria-label');
        assert.ok(lightLabel && lightLabel.trim().length > 0, 'Toggle lost aria-label in Light mode');
        tracked.assertNoRuntimeErrors('T4-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T4-05',
      tier: 4,
      area: 'Real-World Scenarios',
      name: 'Corrupted Profile Recovery & Preference Repair',
    },
    async () => {
      const tracked = await createTrackedPage(browser, {
        viewport: { width: 1440, height: 900 },
        allowOfflineFonts,
        initScript: () => {
          if (!window.sessionStorage.getItem('__t4_05_seeded')) {
            window.localStorage.setItem('dwn_theme', 'corrupt{json');
            window.sessionStorage.setItem('__t4_05_seeded', '1');
          }
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'dark');
        tracked.assertNoRuntimeErrors('T4-05');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T4-06',
      tier: 4,
      area: 'Real-World Scenarios',
      name: 'Developer Env Hygiene Audit (Live API env template without committed .env)',
    },
    async () => {
      const trackedDefault = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await trackedDefault.page.goto(baseUrl, { waitUntil: 'networkidle' });
        assert.match(await trackedDefault.page.locator('header').first().innerText(), /Live API/i);
        assert.doesNotMatch(await trackedDefault.page.locator('header').first().innerText(), /Mock Mode/i);
        trackedDefault.assertNoRuntimeErrors('T4-06-default');
      } finally {
        await trackedDefault.close();
      }

      if (!smoke) {
        const envEx = await fs.readFile(path.join(targetDir, '.env.example'), 'utf8');
        assert.doesNotMatch(envEx, /VITE_USE_MOCK/i);
        assert.match(envEx, /^VITE_OPENWEATHER_API_KEY=\s*$/m);
        assert.match(envEx, /^VITE_SERPAPI_KEY=\s*$/m);
      }

      if (spawnLiveServer) {
        const liveServer = await spawnLiveServer();
        const trackedLive = await createTrackedPage(browser, { allowOfflineFonts });
        try {
          await trackedLive.page.goto(liveServer.url, { waitUntil: 'networkidle' });
          const headerText = await trackedLive.page.locator('header').first().innerText();
          assert.match(headerText, /Live API/i);
          assert.doesNotMatch(headerText, /ตั้งค่า \.env|Mock Mode/i);
          trackedLive.assertNoRuntimeErrors('T4-06-live');
        } finally {
          await trackedLive.close();
          await liveServer.stop();
        }
      }
    },
  );
}
