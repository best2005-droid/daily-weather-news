import assert from 'node:assert/strict';
import { createTrackedPage } from '../lib/browser.mjs';
import {
  checkOverflowAndBounds,
  checkThaiDateInHeader,
  getThemeToggleButton,
  parseStoredTheme,
  readLocalStorageItem,
  waitForThemeState,
} from '../lib/dom-oracles.mjs';

export async function runTier3(ctx) {
  const { reporter, browser, baseUrl, allowOfflineFonts, spawnLiveServer } = ctx;

  await reporter.runTest(
    {
      id: 'T3-01',
      tier: 3,
      area: 'Cross-Feature Matrix',
      name: 'Full Desktop<->Mobile + Light<->Dark + Reload State Machine',
    },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        assert.ok((await checkOverflowAndBounds(tracked.page)).noOverflow, '1440 Light overflow');

        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'dark');

        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');

        await tracked.page.setViewportSize({ width: 390, height: 844 });
        const ovDarkMobile = await checkOverflowAndBounds(tracked.page);
        assert.ok(ovDarkMobile.noOverflow, `390 Dark overflow: ${ovDarkMobile.scrollWidth}`);
        assert.equal(ovDarkMobile.outOfBounds.length, 0, 'Header bounds exceeded at 390 Dark');

        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'light');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'light');

        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        const ovLightMobile = await checkOverflowAndBounds(tracked.page);
        assert.ok(ovLightMobile.noOverflow, `390 Light overflow: ${ovLightMobile.scrollWidth}`);

        tracked.assertNoRuntimeErrors('T3-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T3-02',
      tier: 3,
      area: 'Cross-Feature Matrix',
      name: 'Thai Locale + Google Fonts + Light Bento Surfaces + Attribution',
    },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');

        const thaiDate = await checkThaiDateInHeader(tracked.page);
        assert.ok(thaiDate.ok, `Thai date missing in header: "${thaiDate.headerText}"`);

        const meta = await tracked.page.evaluate(() => ({
          lang: document.documentElement.lang,
          fontFamily: window.getComputedStyle(document.body).fontFamily,
          footerText: document.querySelector('footer')?.innerText || '',
        }));
        assert.equal(meta.lang, 'th');
        assert.match(meta.fontFamily, /IBM Plex Sans Thai|Plus Jakarta Sans/i, `Unexpected fontFamily: ${meta.fontFamily}`);
        assert.match(meta.footerText, /OpenWeatherMap/i);
        assert.match(meta.footerText, /SerpApi/i);
        assert.match(meta.footerText, /Mock/i);
        tracked.assertNoRuntimeErrors('T3-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T3-03',
      tier: 3,
      area: 'Cross-Feature Matrix',
      name: 'Thai Locale + Google Fonts + Dark Bento Surfaces + Mobile',
    },
    async () => {
      const tracked = await createTrackedPage(browser, {
        viewport: { width: 390, height: 844 },
        allowOfflineFonts,
        initScript: () => {
          window.localStorage.setItem('dwn_theme', '"dark"');
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        const thaiDate = await checkThaiDateInHeader(tracked.page);
        assert.ok(thaiDate.ok, 'Thai date missing on 390px Dark');

        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `390px Dark overflow: ${ov.scrollWidth}`);
        const meta = await tracked.page.evaluate(() => ({
          lang: document.documentElement.lang,
          fontFamily: window.getComputedStyle(document.body).fontFamily,
          footerText: document.querySelector('footer')?.innerText || '',
        }));
        assert.equal(meta.lang, 'th');
        assert.match(meta.fontFamily, /IBM Plex Sans Thai|Plus Jakarta Sans/i);
        assert.match(meta.footerText, /OpenWeatherMap/i);
        assert.match(meta.footerText, /SerpApi/i);
        tracked.assertNoRuntimeErrors('T3-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T3-04',
      tier: 3,
      area: 'Cross-Feature Matrix',
      name: 'Live Env (VITE_USE_MOCK=false) + Desktop/Mobile + Theme Toggle + Reload',
    },
    async () => {
      if (!spawnLiveServer) {
        return { skipped: true, reason: 'Cannot spawn isolated VITE_USE_MOCK=false server with external --url only' };
      }
      const liveServer = await spawnLiveServer();
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(liveServer.url, { waitUntil: 'networkidle' });
        assert.match(await tracked.page.locator('header').first().innerText(), /Live API/i);
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        assert.match(await tracked.page.locator('header').first().innerText(), /Live API/i);

        await tracked.page.setViewportSize({ width: 390, height: 844 });
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Live API 390px overflow: ${ov.scrollWidth}`);
        tracked.assertNoRuntimeErrors('T3-04');
      } finally {
        await tracked.close();
        await liveServer.stop();
      }
    },
  );

  await reporter.runTest(
    {
      id: 'T3-05',
      tier: 3,
      area: 'Cross-Feature Matrix',
      name: 'Corrupted Storage Recovery + Mobile + Re-Persistence',
    },
    async () => {
      const tracked = await createTrackedPage(browser, {
        viewport: { width: 390, height: 844 },
        allowOfflineFonts,
        initScript: () => {
          if (!window.sessionStorage.getItem('__t3_05_seeded')) {
            window.localStorage.setItem('dwn_theme', '{bad');
            window.sessionStorage.setItem('__t3_05_seeded', '1');
          }
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'dark');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Mobile overflow after recovery: ${ov.scrollWidth}`);
        tracked.assertNoRuntimeErrors('T3-05');
      } finally {
        await tracked.close();
      }
    },
  );
}
