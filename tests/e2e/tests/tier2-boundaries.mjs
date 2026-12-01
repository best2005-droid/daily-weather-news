import assert from 'node:assert/strict';
import { createTrackedPage } from '../lib/browser.mjs';
import {
  checkOverflowAndBounds,
  getThemeToggleButton,
  parseStoredTheme,
  readLocalStorageItem,
  waitForThemeState,
} from '../lib/dom-oracles.mjs';

export async function runTier2(ctx) {
  const { reporter, browser, baseUrl, allowOfflineFonts, spawnLiveServer, serveMode } = ctx;

  // ======================== Boundary Area 1: localStorage (6 tests) ========================
  await reporter.runTest(
    { id: 'T2-LS-01', tier: 2, area: 'LS Boundaries', name: 'Pre-seeded JSON "dark" loads Dark Mode' },
    async () => {
      const tracked = await createTrackedPage(browser, {
        allowOfflineFonts,
        initScript: () => {
          window.localStorage.setItem('dwn_theme', '"dark"');
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        tracked.assertNoRuntimeErrors('T2-LS-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-LS-02', tier: 2, area: 'LS Boundaries', name: 'Pre-seeded JSON "light" loads Light Mode' },
    async () => {
      const tracked = await createTrackedPage(browser, {
        allowOfflineFonts,
        initScript: () => {
          window.localStorage.setItem('dwn_theme', '"light"');
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T2-LS-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-LS-03', tier: 2, area: 'LS Boundaries', name: 'Pre-seeded valid JSON out-of-domain "invalid" falls back to Light' },
    async () => {
      const tracked = await createTrackedPage(browser, {
        allowOfflineFonts,
        initScript: () => {
          window.localStorage.setItem('dwn_theme', '"invalid"');
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T2-LS-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-LS-04', tier: 2, area: 'LS Boundaries', name: 'Pre-seeded corrupted non-JSON "{bad" falls back cleanly to Light' },
    async () => {
      const tracked = await createTrackedPage(browser, {
        allowOfflineFonts,
        initScript: () => {
          window.localStorage.setItem('dwn_theme', '{bad');
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T2-LS-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-LS-05', tier: 2, area: 'LS Boundaries', name: 'Missing dwn_theme key defaults to Light Mode' },
    async () => {
      const tracked = await createTrackedPage(browser, {
        allowOfflineFonts,
        initScript: () => {
          window.localStorage.clear();
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T2-LS-05');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-LS-06', tier: 2, area: 'LS Boundaries', name: 'Blocked Storage API throwing DOMException does not crash toggling' },
    async () => {
      const tracked = await createTrackedPage(browser, {
        allowOfflineFonts,
        initScript: () => {
          Storage.prototype.getItem = () => {
            throw new DOMException('Blocked storage read', 'SecurityError');
          };
          Storage.prototype.setItem = () => {
            throw new DOMException('Blocked storage write', 'QuotaExceededError');
          };
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        await toggle.click();
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T2-LS-06');
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Boundary Area 2: Viewports & Overflow (5 tests) ========================
  await reporter.runTest(
    { id: 'T2-VP-01', tier: 2, area: 'VP Boundaries', name: 'Desktop 1440x900 Light overflow & header bounds' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Desktop Light overflow: ${ov.scrollWidth} > ${ov.innerWidth}`);
        assert.equal(ov.outOfBounds.length, 0, `Header child out of bounds: ${JSON.stringify(ov.outOfBounds)}`);
        tracked.assertNoRuntimeErrors('T2-VP-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-VP-02', tier: 2, area: 'VP Boundaries', name: 'Desktop 1440x900 Dark overflow & surfaces' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Desktop Dark overflow: ${ov.scrollWidth} > ${ov.innerWidth}`);
        assert.equal(ov.outOfBounds.length, 0, `Header child out of bounds: ${JSON.stringify(ov.outOfBounds)}`);
        tracked.assertNoRuntimeErrors('T2-VP-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-VP-03', tier: 2, area: 'VP Boundaries', name: 'Mobile 390x844 Light overflow & header fit' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 390, height: 844 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Mobile Light overflow: ${ov.scrollWidth} > ${ov.innerWidth}`);
        assert.equal(ov.outOfBounds.length, 0, `Mobile header child out of bounds: ${JSON.stringify(ov.outOfBounds)}`);
        const toggleBox = await (await getThemeToggleButton(tracked.page)).boundingBox();
        assert.ok(toggleBox && toggleBox.x >= 0 && toggleBox.x + toggleBox.width <= 390, `Toggle clips 390px: ${JSON.stringify(toggleBox)}`);
        tracked.assertNoRuntimeErrors('T2-VP-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-VP-04', tier: 2, area: 'VP Boundaries', name: 'Mobile 390x844 Dark overflow & surfaces' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 390, height: 844 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Mobile Dark overflow: ${ov.scrollWidth} > ${ov.innerWidth}`);
        assert.equal(ov.outOfBounds.length, 0, `Mobile Dark header out of bounds: ${JSON.stringify(ov.outOfBounds)}`);
        tracked.assertNoRuntimeErrors('T2-VP-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-VP-05', tier: 2, area: 'VP Boundaries', name: 'Extreme narrow mobile 320x568 Light & Dark' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 320, height: 568 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        let ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `320px Light overflow: ${ov.scrollWidth} > ${ov.innerWidth}`);
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.waitFor({ state: 'visible' });
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `320px Dark overflow: ${ov.scrollWidth} > ${ov.innerWidth}`);
        tracked.assertNoRuntimeErrors('T2-VP-05');
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Boundary Area 3: Rapid Toggle & Keyboard (5 tests) ========================
  await reporter.runTest(
    { id: 'T2-TH-01', tier: 2, area: 'TH Boundaries', name: 'Rapid 5x consecutive clicks (odd parity) settles & persists Dark' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        for (let i = 0; i < 5; i += 1) {
          await toggle.click();
          await tracked.page.waitForTimeout(20);
        }
        await waitForThemeState(tracked.page, 'dark');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        tracked.assertNoRuntimeErrors('T2-TH-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-TH-02', tier: 2, area: 'TH Boundaries', name: 'Rapid 6x consecutive clicks (even parity) settles & persists Light' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        for (let i = 0; i < 6; i += 1) {
          await toggle.click();
          await tracked.page.waitForTimeout(20);
        }
        await waitForThemeState(tracked.page, 'light');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T2-TH-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-TH-03', tier: 2, area: 'TH Boundaries', name: 'Keyboard Enter activates theme toggle' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.focus();
        await tracked.page.keyboard.press('Enter');
        await waitForThemeState(tracked.page, 'dark');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'dark');
        tracked.assertNoRuntimeErrors('T2-TH-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-TH-04', tier: 2, area: 'TH Boundaries', name: 'Keyboard Space activates theme toggle' },
    async () => {
      const tracked = await createTrackedPage(browser, {
        allowOfflineFonts,
        initScript: () => {
          window.localStorage.setItem('dwn_theme', '"dark"');
        },
      });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.focus();
        await tracked.page.keyboard.press('Space');
        await waitForThemeState(tracked.page, 'light');
        assert.equal(parseStoredTheme(await readLocalStorageItem(tracked.page, 'dwn_theme')), 'light');
        tracked.assertNoRuntimeErrors('T2-TH-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-TH-05', tier: 2, area: 'TH Boundaries', name: 'Post-transition exact RGB stabilization' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light', 1500);
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark', 1500);
        await toggle.click();
        await waitForThemeState(tracked.page, 'light', 1500);
        tracked.assertNoRuntimeErrors('T2-TH-05');
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Boundary Area 4: Vite Proxy & Live API Env (5 tests) ========================
  await reporter.runTest(
    { id: 'T2-PX-01', tier: 2, area: 'PX Boundaries', name: 'Default startup renders Live API badge & proxy note without Mock Mode' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const headerText = await tracked.page.locator('header').first().innerText();
        const footerText = await tracked.page.locator('footer').first().innerText();
        assert.match(headerText, /Live API/i);
        assert.doesNotMatch(headerText, /Mock Mode/i);
        assert.match(footerText, /Live API|Vite Proxy/i);
        tracked.assertNoRuntimeErrors('T2-PX-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-PX-02', tier: 2, area: 'PX Boundaries', name: 'Configured API keys in env render active Live API badge cleanly' },
    async () => {
      if (!spawnLiveServer) {
        return { skipped: true, reason: 'Cannot spawn isolated server with API keys when using external --url only' };
      }
      const liveServer = await spawnLiveServer();
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(liveServer.url, { waitUntil: 'networkidle' });
        const headerText = await tracked.page.locator('header').first().innerText();
        assert.match(headerText, /Live API/i, `Expected Live API badge when keys are configured, got: "${headerText}"`);
        assert.doesNotMatch(headerText, /ตั้งค่า \.env|Mock Mode/i, 'Configured Live API server should not show missing-env or Mock Mode badge');
        tracked.assertNoRuntimeErrors('T2-PX-02');
      } finally {
        await tracked.close();
        await liveServer.stop();
      }
    },
  );

  await reporter.runTest(
    { id: 'T2-PX-03', tier: 2, area: 'PX Boundaries', name: '/api/weather proxy route intercepts requests (no SPA HTML fallback)' },
    async () => {
      if (serveMode === 'preview' && !ctx.smoke) {
        return { skipped: true, reason: 'Vite preview does not activate server.proxy (use --serve=dev)' };
      }
      const res = await fetch(`${baseUrl}/api/weather/data/2.5/weather?q=Bangkok`, {
        signal: AbortSignal.timeout(12000),
      });
      const contentType = res.headers.get('content-type') || '';
      const body = await res.text();
      assert.ok(!/text\/html/i.test(contentType), `Expected non-HTML response from /api/weather, got content-type="${contentType}"`);
      assert.ok(!/<!doctype html/i.test(body), '/api/weather returned SPA HTML fallback instead of proxy interception');
    },
  );

  await reporter.runTest(
    { id: 'T2-PX-04', tier: 2, area: 'PX Boundaries', name: '/api/serpapi proxy route intercepts requests (no SPA HTML fallback)' },
    async () => {
      if (serveMode === 'preview' && !ctx.smoke) {
        return { skipped: true, reason: 'Vite preview does not activate server.proxy (use --serve=dev)' };
      }
      const res = await fetch(`${baseUrl}/api/serpapi/search.json?engine=google_news`, {
        signal: AbortSignal.timeout(12000),
      });
      const contentType = res.headers.get('content-type') || '';
      const body = await res.text();
      assert.ok(!/text\/html/i.test(contentType), `Expected non-HTML response from /api/serpapi, got content-type="${contentType}"`);
      assert.ok(!/<!doctype html/i.test(body), '/api/serpapi returned SPA HTML fallback instead of proxy interception');
    },
  );

  await reporter.runTest(
    { id: 'T2-PX-05', tier: 2, area: 'PX Boundaries', name: 'Non-proxy route falls back to SPA HTML (proxy distinction control)' },
    async () => {
      const res = await fetch(`${baseUrl}/nonexistent-bento-route`, {
        signal: AbortSignal.timeout(8000),
      });
      assert.equal(res.status, 200, `Expected HTTP 200 SPA fallback, got ${res.status}`);
      const contentType = res.headers.get('content-type') || '';
      const body = await res.text();
      assert.match(contentType, /text\/html/i, `Expected text/html for SPA fallback, got "${contentType}"`);
      assert.match(body, /<html[^>]*\blang=["']th["']/i, 'SPA fallback HTML must include <html lang="th">');
    },
  );
}
