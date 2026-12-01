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
import { runGit, runNpmCommand } from '../lib/process.mjs';

const CONVENTIONAL_RE = /^(feat|fix|chore|style|refactor|docs)(\([a-z0-9-]+\))?: [a-z0-9].*[^.]$/;

async function walkFiles(dir, ignoredDirs = new Set(['node_modules', '.git', 'dist'])) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (ignoredDirs.has(entry.name)) continue;
      results.push(...(await walkFiles(full, ignoredDirs)));
    } else {
      results.push(full);
    }
  }
  return results;
}

export async function runTier1(ctx) {
  const { reporter, browser, baseUrl, targetDir, smoke, verifyBuild, checkRemote, allowOfflineFonts } = ctx;
  const skipTargetReason = 'Skipped in --smoke mode (filesystem/git checks require --target)';

  // ======================== Area E1: Config & Hygiene (7 tests) ========================
  await reporter.runTest(
    { id: 'T1-E1-01', tier: 1, area: 'E1 Config & Hygiene', name: 'JavaScript-only codebase (no TypeScript)' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const files = await walkFiles(targetDir);
      const tsFiles = files.filter((f) => /\.(ts|tsx)$/i.test(f));
      assert.equal(tsFiles.length, 0, `Found forbidden TypeScript files: ${tsFiles.join(', ')}`);
      const tsconfigExists = await fs
        .access(path.join(targetDir, 'tsconfig.json'))
        .then(() => true)
        .catch(() => false);
      assert.equal(tsconfigExists, false, 'tsconfig.json must not exist');
      await fs.access(path.join(targetDir, 'src', 'main.jsx'));
      await fs.access(path.join(targetDir, 'src', 'App.jsx'));
    },
  );

  await reporter.runTest(
    { id: 'T1-E1-02', tier: 1, area: 'E1 Config & Hygiene', name: 'Existing project docs preserved & starter CSS removed' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const agentsText = await fs.readFile(path.join(targetDir, 'AGENTS.md'), 'utf8');
      const planText = await fs.readFile(path.join(targetDir, 'implementation_plan.md'), 'utf8');
      assert.ok(agentsText.length > 500, 'AGENTS.md should be intact and non-empty');
      assert.ok(planText.length > 500, 'implementation_plan.md should be intact and non-empty');
      assert.ok(!agentsText.includes('\uFFFD'), 'AGENTS.md must be valid UTF-8');
      assert.ok(!planText.includes('\uFFFD'), 'implementation_plan.md must be valid UTF-8');

      const hasGit = await fs
        .access(path.join(targetDir, '.git'))
        .then(() => true)
        .catch(() => false);
      if (hasGit) {
        const { stdout } = await runGit(targetDir, ['status', '--porcelain', '--', 'AGENTS.md', 'implementation_plan.md']);
        assert.equal(stdout.trim(), '', `AGENTS.md or implementation_plan.md has uncommitted modifications:\n${stdout}`);
      }

      const appCssExists = await fs
        .access(path.join(targetDir, 'src', 'App.css'))
        .then(() => true)
        .catch(() => false);
      assert.equal(appCssExists, false, 'Starter src/App.css should be removed');
    },
  );

  await reporter.runTest(
    { id: 'T1-E1-03', tier: 1, area: 'E1 Config & Hygiene', name: '.gitignore & .env.example hygiene' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const gitignore = await fs.readFile(path.join(targetDir, '.gitignore'), 'utf8');
      const gitignoreLines = gitignore
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'));
      assert.ok(gitignoreLines.includes('.env'), '.gitignore must include .env');
      assert.ok(gitignoreLines.includes('.env.local'), '.gitignore must include .env.local');

      const envExample = await fs.readFile(path.join(targetDir, '.env.example'), 'utf8');
      const kv = Object.fromEntries(
        envExample
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('#') && l.includes('='))
          .map((l) => {
            const idx = l.indexOf('=');
            return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()];
          }),
      );
      assert.equal(Object.hasOwn(kv, 'VITE_USE_MOCK'), false, '.env.example must not include VITE_USE_MOCK in live-API-only mode');
      assert.equal(kv.VITE_OPENWEATHER_API_KEY, '', '.env.example VITE_OPENWEATHER_API_KEY must be empty');
      assert.equal(kv.VITE_SERPAPI_KEY, '', '.env.example VITE_SERPAPI_KEY must be empty');

      const hasGit = await fs
        .access(path.join(targetDir, '.git'))
        .then(() => true)
        .catch(() => false);
      if (hasGit) {
        const { stdout } = await runGit(targetDir, ['ls-files']);
        const trackedEnv = stdout
          .split(/\r?\n/)
          .filter((f) => /(^|\/)\.env(\.local)?$/i.test(f.trim()));
        assert.equal(trackedEnv.length, 0, `Secret env files tracked in git: ${trackedEnv.join(', ')}`);
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E1-04', tier: 1, area: 'E1 Config & Hygiene', name: 'vite.config.js Tailwind v4 & API proxy configuration' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const pkg = JSON.parse(await fs.readFile(path.join(targetDir, 'package.json'), 'utf8'));
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      for (const dep of ['tailwindcss', '@tailwindcss/vite', 'lucide-react', 'react', 'react-dom']) {
        assert.ok(allDeps[dep], `package.json missing required dependency "${dep}"`);
      }

      const viteCfg = await fs.readFile(path.join(targetDir, 'vite.config.js'), 'utf8');
      assert.match(viteCfg, /@tailwindcss\/vite/, 'vite.config.js must import @tailwindcss/vite');
      assert.match(viteCfg, /tailwindcss\s*\(/, 'vite.config.js must invoke tailwindcss() plugin');
      assert.match(viteCfg, /\/api\/weather/, 'vite.config.js must configure /api/weather proxy');
      assert.match(viteCfg, /https:\/\/api\.openweathermap\.org/, 'vite.config.js must proxy to api.openweathermap.org');
      assert.match(viteCfg, /\/api\/serpapi/, 'vite.config.js must configure /api/serpapi proxy');
      assert.match(viteCfg, /https:\/\/serpapi\.com/, 'vite.config.js must proxy to serpapi.com');
      assert.match(viteCfg, /changeOrigin\s*:\s*true/, 'vite.config.js proxies must set changeOrigin: true');
      assert.match(viteCfg, /rewrite\s*:/, 'vite.config.js proxies must configure rewrite');
    },
  );

  await reporter.runTest(
    { id: 'T1-E1-05', tier: 1, area: 'E1 Config & Hygiene', name: 'index.html Thai lang & Google Fonts' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const html = await fs.readFile(path.join(targetDir, 'index.html'), 'utf8');
      assert.match(html, /<html[^>]*\blang=["']th["']/i, 'index.html must declare <html lang="th">');
      assert.match(html, /IBM\+Plex\+Sans\+Thai|IBM Plex Sans Thai/i, 'index.html must load IBM Plex Sans Thai');
      assert.match(html, /Plus\+Jakarta\+Sans|Plus Jakarta Sans/i, 'index.html must load Plus Jakarta Sans');

      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const domCheck = await tracked.page.evaluate(() => ({
          lang: document.documentElement.lang,
          fontLinks: Array.from(document.querySelectorAll('link[href]')).map((l) => l.getAttribute('href') || ''),
        }));
        assert.equal(domCheck.lang, 'th', 'Live DOM document.documentElement.lang must be "th"');
        const allHrefs = domCheck.fontLinks.join('\n');
        assert.match(allHrefs, /IBM\+Plex\+Sans\+Thai/i, 'Live DOM must include Google Font link for IBM Plex Sans Thai');
        assert.match(allHrefs, /Plus\+Jakarta\+Sans/i, 'Live DOM must include Google Font link for Plus Jakarta Sans');
        tracked.assertNoRuntimeErrors('T1-E1-05');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E1-06', tier: 1, area: 'E1 Config & Hygiene', name: 'src/index.css Tailwind v4 & Bento tokens' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const css = await fs.readFile(path.join(targetDir, 'src', 'index.css'), 'utf8');
      assert.match(css, /@import\s+["']tailwindcss["']\s*;/, 'src/index.css must start with @import "tailwindcss";');
      assert.match(
        css,
        /@custom-variant\s+dark\s*\(&:where\(\.dark,\s*\.dark\s*\*\)\s*\)\s*;/,
        'src/index.css must define @custom-variant dark (&:where(.dark, .dark *));',
      );
      for (const hex of ['#F7F6F2', '#FFFFFF', '#0E1116', '#161B22']) {
        assert.ok(css.toUpperCase().includes(hex), `src/index.css missing Bento color token ${hex}`);
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E1-07', tier: 1, area: 'E1 Config & Hygiene', name: 'Lint & Production Build (--verify-build / dist/)' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const distHtmlPath = path.join(targetDir, 'dist', 'index.html');
      if (verifyBuild) {
        const lintRes = await runNpmCommand(targetDir, ['run', 'lint']);
        assert.equal(lintRes.code, 0, `npm.cmd run lint failed:\n${lintRes.stdout}\n${lintRes.stderr}`);
        const buildRes = await runNpmCommand(targetDir, ['run', 'build']);
        assert.equal(buildRes.code, 0, `npm.cmd run build failed:\n${buildRes.stdout}\n${buildRes.stderr}`);
      } else {
        const distExists = await fs
          .access(distHtmlPath)
          .then(() => true)
          .catch(() => false);
        if (!distExists) {
          return { skipped: true, reason: 'dist/ not present and --verify-build not passed' };
        }
      }

      await fs.access(distHtmlPath);
      const distFiles = await walkFiles(path.join(targetDir, 'dist'), new Set());
      const jsAssets = distFiles.filter((f) => /\.js$/i.test(f));
      const cssAssets = distFiles.filter((f) => /\.css$/i.test(f));
      const tsAssets = distFiles.filter((f) => /\.(ts|tsx)$/i.test(f));
      assert.ok(jsAssets.length >= 1, 'dist/ must contain built JS asset');
      assert.ok(cssAssets.length >= 1, 'dist/ must contain built CSS asset');
      assert.equal(tsAssets.length, 0, 'dist/ must not contain .ts/.tsx artifacts');
    },
  );

  // ======================== Area E2: Header Rendering (5 tests) ========================
  await reporter.runTest(
    { id: 'T1-E2-01', tier: 1, area: 'E2 Header Rendering', name: 'Semantic sticky <header> visible at top' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const header = tracked.page.locator('header').first();
        await header.waitFor({ state: 'visible', timeout: 5000 });
        const box = await header.boundingBox();
        assert.ok(box && box.width > 0 && box.height >= 40, `Unexpected header bounding box: ${JSON.stringify(box)}`);
        assert.ok(box.y >= 0 && box.y <= 10, `Header should sit at top of viewport (y=${box.y})`);
        const pos = await header.evaluate((el) => window.getComputedStyle(el).position);
        assert.ok(pos === 'sticky' || pos === 'fixed', `Expected sticky/fixed header position, got "${pos}"`);
        tracked.assertNoRuntimeErrors('T1-E2-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E2-02', tier: 1, area: 'E2 Header Rendering', name: 'Editorial title rendered in Header' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const headerText = await tracked.page.locator('header').first().innerText();
        assert.match(headerText, /Daily Weather\s*&\s*News/i, `Header missing title: ${headerText}`);
        tracked.assertNoRuntimeErrors('T1-E2-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E2-03', tier: 1, area: 'E2 Header Rendering', name: 'Current Thai date rendered in Header' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const res = await checkThaiDateInHeader(tracked.page);
        assert.ok(
          res.ok,
          `Header missing today's Thai date (${res.intlFormatted} or ${JSON.stringify(res.expectedTokens)}). Header text: "${res.headerText}"`,
        );
        tracked.assertNoRuntimeErrors('T1-E2-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E2-04', tier: 1, area: 'E2 Header Rendering', name: 'Live API badge displayed in Header (no Mock Mode)' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const headerText = await tracked.page.locator('header').first().innerText();
        assert.match(headerText, /Live API/i, `Header should display Live API badge. Header text: "${headerText}"`);
        assert.doesNotMatch(headerText, /Mock Mode/i, 'Live-API-only app must not show Mock Mode badge');
        tracked.assertNoRuntimeErrors('T1-E2-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E2-05', tier: 1, area: 'E2 Header Rendering', name: 'Accessible theme toggle button in Header' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const btn = await getThemeToggleButton(tracked.page);
        await btn.waitFor({ state: 'visible', timeout: 5000 });
        assert.equal(await btn.isEnabled(), true, 'Theme toggle button must be enabled');
        const info = await btn.evaluate((el) => ({
          type: el.getAttribute('type'),
          ariaLabel: el.getAttribute('aria-label') || '',
          text: (el.innerText || '').trim(),
        }));
        assert.notEqual(info.type, 'submit', 'Theme toggle button must not have type="submit"');
        assert.ok(
          info.ariaLabel.length > 0 || info.text.length > 0,
          'Theme toggle button must have a non-empty aria-label or accessible text',
        );
        tracked.assertNoRuntimeErrors('T1-E2-05');
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Area E3: Footer Rendering (5 tests) ========================
  await reporter.runTest(
    { id: 'T1-E3-01', tier: 1, area: 'E3 Footer Rendering', name: 'Semantic <footer> rendered below <main>' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const headerBox = await tracked.page.locator('header').first().boundingBox();
        const mainBox = await tracked.page.locator('main').first().boundingBox();
        const footerBox = await tracked.page.locator('footer').first().boundingBox();
        assert.ok(headerBox && mainBox && footerBox, 'header, main, and footer must all be visible');
        assert.ok(headerBox.y < mainBox.y, `Expected header above main (${headerBox.y} < ${mainBox.y})`);
        assert.ok(
          mainBox.y + mainBox.height <= footerBox.y + 2,
          `Expected main above footer (${mainBox.y + mainBox.height} <= ${footerBox.y + 2})`,
        );
        tracked.assertNoRuntimeErrors('T1-E3-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E3-02', tier: 1, area: 'E3 Footer Rendering', name: 'OpenWeatherMap attribution present' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const footerText = await tracked.page.locator('footer').first().innerText();
        assert.match(footerText, /OpenWeatherMap/i, `Footer missing OpenWeatherMap attribution: "${footerText}"`);
        tracked.assertNoRuntimeErrors('T1-E3-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E3-03', tier: 1, area: 'E3 Footer Rendering', name: 'SerpApi Google News attribution present' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const footerText = await tracked.page.locator('footer').first().innerText();
        assert.match(footerText, /SerpApi/i, `Footer missing SerpApi attribution: "${footerText}"`);
        tracked.assertNoRuntimeErrors('T1-E3-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E3-04', tier: 1, area: 'E3 Footer Rendering', name: 'Live API / Vite Proxy explanatory note present in Footer' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const footerText = await tracked.page.locator('footer').first().innerText();
        assert.match(footerText, /Live API|Vite Proxy/i, `Footer missing Live API / Vite Proxy note: "${footerText}"`);
        assert.doesNotMatch(footerText, /Mock Mode/i, 'Footer must not display Mock Mode note');
        tracked.assertNoRuntimeErrors('T1-E3-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E3-05', tier: 1, area: 'E3 Footer Rendering', name: 'Footer visible & styled in both Light and Dark modes' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const checkFooterStyle = async (mode) => {
          const footer = tracked.page.locator('footer').first();
          await footer.waitFor({ state: 'visible' });
          const st = await footer.evaluate((el) => {
            const c = window.getComputedStyle(el);
            return { color: c.color, bg: c.backgroundColor, text: el.innerText.trim() };
          });
          assert.ok(st.text.length > 0, `Footer empty in ${mode} mode`);
          assert.notEqual(st.color, st.bg, `Footer text color equals background in ${mode} mode`);
        };
        await checkFooterStyle('light');
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        await checkFooterStyle('dark');
        tracked.assertNoRuntimeErrors('T1-E3-05');
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Area E4: Theme Toggle & Surface Colors (6 tests) ========================
  await reporter.runTest(
    { id: 'T1-E4-01', tier: 1, area: 'E4 Theme & Surfaces', name: 'Default initial state is Light Mode' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const snap = await getSurfaceSnapshot(tracked.page);
        assert.equal(snap.isDarkClass, false, '<html> should not have .dark class on clean initial load');
        tracked.assertNoRuntimeErrors('T1-E4-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E4-02', tier: 1, area: 'E4 Theme & Surfaces', name: 'Light Mode renders exact #F7F6F2 page & #FFFFFF card RGBs' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T1-E4-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E4-03', tier: 1, area: 'E4 Theme & Surfaces', name: 'Clicking toggle activates .dark class & colorScheme' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await tracked.page.waitForFunction(() => document.documentElement.classList.contains('dark') === true);
        const snap = await getSurfaceSnapshot(tracked.page);
        assert.equal(snap.isDarkClass, true, '<html> must have .dark class after toggle');
        assert.match(
          `${snap.inlineColorScheme} ${snap.computedColorScheme}`,
          /dark/i,
          `colorScheme should sync to dark, got inline="${snap.inlineColorScheme}" computed="${snap.computedColorScheme}"`,
        );
        tracked.assertNoRuntimeErrors('T1-E4-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E4-04', tier: 1, area: 'E4 Theme & Surfaces', name: 'Dark Mode renders exact #0E1116 page & #161B22 card RGBs' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        tracked.assertNoRuntimeErrors('T1-E4-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E4-05', tier: 1, area: 'E4 Theme & Surfaces', name: 'Clicking toggle second time restores Light Mode & RGBs' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        await toggle.click();
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T1-E4-05');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E4-06', tier: 1, area: 'E4 Theme & Surfaces', name: 'Theme toggle updates button accessible label/state' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        const before = await toggle.evaluate((el) => ({
          ariaLabel: el.getAttribute('aria-label') || '',
          ariaPressed: el.getAttribute('aria-pressed'),
          text: el.innerText.trim(),
          html: el.innerHTML,
        }));
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        const after = await toggle.evaluate((el) => ({
          ariaLabel: el.getAttribute('aria-label') || '',
          ariaPressed: el.getAttribute('aria-pressed'),
          text: el.innerText.trim(),
          html: el.innerHTML,
        }));
        const changed =
          before.ariaLabel !== after.ariaLabel ||
          before.ariaPressed !== after.ariaPressed ||
          before.text !== after.text ||
          before.html !== after.html;
        assert.ok(changed, 'Toggle button label, aria-pressed, or icon did not update on theme switch');
        tracked.assertNoRuntimeErrors('T1-E4-06');
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Area E5: localStorage Persistence (5 tests) ========================
  await reporter.runTest(
    { id: 'T1-E5-01', tier: 1, area: 'E5 Persistence', name: "Clean initial load initializes or defaults dwn_theme to 'light'" },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const raw = await readLocalStorageItem(tracked.page, 'dwn_theme');
        const parsed = parseStoredTheme(raw);
        assert.ok(parsed === null || parsed === 'light', `Expected null or "light", got ${JSON.stringify(raw)}`);
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T1-E5-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E5-02', tier: 1, area: 'E5 Persistence', name: 'Toggling to Dark writes dwn_theme to localStorage' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        const raw = await readLocalStorageItem(tracked.page, 'dwn_theme');
        assert.equal(parseStoredTheme(raw), 'dark', `Expected parsed dwn_theme === "dark", got raw=${JSON.stringify(raw)}`);
        tracked.assertNoRuntimeErrors('T1-E5-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E5-03', tier: 1, area: 'E5 Persistence', name: 'Reload preserves Dark Mode from dwn_theme' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        const raw = await readLocalStorageItem(tracked.page, 'dwn_theme');
        assert.equal(parseStoredTheme(raw), 'dark', 'dwn_theme should remain "dark" after reload');
        tracked.assertNoRuntimeErrors('T1-E5-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E5-04', tier: 1, area: 'E5 Persistence', name: 'Toggling back to Light updates dwn_theme' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'dark');
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'light');
        const raw = await readLocalStorageItem(tracked.page, 'dwn_theme');
        assert.equal(parseStoredTheme(raw), 'light', `Expected dwn_theme === "light", got raw=${JSON.stringify(raw)}`);
        tracked.assertNoRuntimeErrors('T1-E5-04');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E5-05', tier: 1, area: 'E5 Persistence', name: 'Reload preserves Light Mode after switching back' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'dark');
        await (await getThemeToggleButton(tracked.page)).click();
        await waitForThemeState(tracked.page, 'light');
        await tracked.page.reload({ waitUntil: 'networkidle' });
        await waitForThemeState(tracked.page, 'light');
        tracked.assertNoRuntimeErrors('T1-E5-05');
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Area E6: Responsive Shell & Stability (5 tests) ========================
  await reporter.runTest(
    { id: 'T1-E6-01', tier: 1, area: 'E6 Responsive Shell', name: 'App renders full Editorial Bento shell (Header -> Main -> Footer)' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        await tracked.page.locator('header').first().waitFor({ state: 'visible' });
        await tracked.page.locator('main').first().waitFor({ state: 'visible' });
        await tracked.page.locator('footer').first().waitFor({ state: 'visible' });
        const snap = await getSurfaceSnapshot(tracked.page);
        assert.ok(snap.cardBackgrounds.length >= 1, 'Expected at least 1 visible Bento card inside <main>');
        tracked.assertNoRuntimeErrors('T1-E6-01');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E6-02', tier: 1, area: 'E6 Responsive Shell', name: 'Desktop 1440x900 zero horizontal overflow' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 1440, height: 900 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Desktop overflow detected: scrollWidth=${ov.scrollWidth} > innerWidth=${ov.innerWidth}`);
        tracked.assertNoRuntimeErrors('T1-E6-02');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E6-03', tier: 1, area: 'E6 Responsive Shell', name: 'Mobile 390x844 zero horizontal overflow' },
    async () => {
      const tracked = await createTrackedPage(browser, { viewport: { width: 390, height: 844 }, allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const ov = await checkOverflowAndBounds(tracked.page);
        assert.ok(ov.noOverflow, `Mobile overflow detected: scrollWidth=${ov.scrollWidth} > innerWidth=${ov.innerWidth}`);
        tracked.assertNoRuntimeErrors('T1-E6-03');
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E6-04', tier: 1, area: 'E6 Responsive Shell', name: 'Zero console errors on load and toggle' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        await toggle.click();
        await waitForThemeState(tracked.page, 'light');
        assert.equal(
          tracked.consoleErrors.length,
          0,
          `Console errors found: ${JSON.stringify(tracked.consoleErrors)}`,
        );
      } finally {
        await tracked.close();
      }
    },
  );

  await reporter.runTest(
    { id: 'T1-E6-05', tier: 1, area: 'E6 Responsive Shell', name: 'Zero uncaught pageerror exceptions on load and toggle' },
    async () => {
      const tracked = await createTrackedPage(browser, { allowOfflineFonts });
      try {
        await tracked.page.goto(baseUrl, { waitUntil: 'networkidle' });
        const toggle = await getThemeToggleButton(tracked.page);
        await toggle.click();
        await waitForThemeState(tracked.page, 'dark');
        await toggle.click();
        await waitForThemeState(tracked.page, 'light');
        assert.equal(tracked.pageErrors.length, 0, `Uncaught pageerrors: ${tracked.pageErrors.join(' | ')}`);
      } finally {
        await tracked.close();
      }
    },
  );

  // ======================== Area E7: Git Workflow & Conventional Commits (6 tests) ========================
  await reporter.runTest(
    { id: 'T1-E7-01', tier: 1, area: 'E7 Git Workflow', name: 'Required branches exist and feature/layout-theme is intact' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const { stdout } = await runGit(targetDir, ['for-each-ref', '--format=%(refname:short)', 'refs/heads']);
      const branches = stdout.split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
      for (const req of ['main', 'dev', 'feature/layout-theme']) {
        assert.ok(branches.includes(req), `Missing required local branch "${req}". Found: ${branches.join(', ')}`);
      }
      assert.ok(!branches.includes('master'), 'Default "master" branch must not exist');
    },
  );

  await reporter.runTest(
    { id: 'T1-E7-02', tier: 1, area: 'E7 Git Workflow', name: 'main has Phase 1 Conventional Commit' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const { stdout } = await runGit(targetDir, ['log', 'main', '--format=%s']);
      const subjects = stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      assert.ok(
        subjects.includes('chore: init vite react-js project with tailwind and api proxy'),
        `main missing Phase 1 commit. Found: ${subjects.join(' | ')}`,
      );
    },
  );

  await reporter.runTest(
    { id: 'T1-E7-03', tier: 1, area: 'E7 Git Workflow', name: 'feature/layout-theme has Phase 2 Conventional Commit' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const { stdout } = await runGit(targetDir, ['log', 'feature/layout-theme', '--format=%s']);
      const subjects = stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      assert.ok(
        subjects.includes('feat(layout): add editorial header, bento layout shell, and light-dark theme toggle'),
        `feature/layout-theme missing Phase 2 commit. Found: ${subjects.join(' | ')}`,
      );
    },
  );

  await reporter.runTest(
    { id: 'T1-E7-04', tier: 1, area: 'E7 Git Workflow', name: 'dev merged feature/layout-theme via --no-ff' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const { stdout: featureTip } = await runGit(targetDir, ['rev-parse', 'feature/layout-theme']);
      const { stdout: mergesRaw } = await runGit(targetDir, ['log', 'dev', '--merges', '--format=%H|%P|%s']);
      const merges = mergesRaw
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [hash, parentsStr, ...subjParts] = line.split('|');
          return {
            hash: hash.trim(),
            parents: parentsStr.trim().split(/\s+/),
            subject: subjParts.join('|').trim(),
          };
        });
      const targetMerge = merges.find((m) => m.subject === 'chore: merge feature/layout-theme into dev');
      assert.ok(targetMerge, `dev missing --no-ff merge commit "chore: merge feature/layout-theme into dev". Found: ${mergesRaw}`);
      assert.ok(targetMerge.parents.length >= 2, 'Merge commit must have at least 2 parents');
      assert.ok(
        targetMerge.parents.includes(featureTip.trim()),
        `Merge commit parents (${targetMerge.parents.join(', ')}) do not include feature/layout-theme tip (${featureTip.trim()})`,
      );
    },
  );

  await reporter.runTest(
    { id: 'T1-E7-05', tier: 1, area: 'E7 Git Workflow', name: 'All commits follow Conventional Commits regex' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const { stdout } = await runGit(targetDir, ['log', '--all', '--format=%s']);
      const subjects = stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      assert.ok(subjects.length > 0, 'Repository has zero commits');
      const invalid = subjects.filter((s) => !CONVENTIONAL_RE.test(s));
      assert.equal(invalid.length, 0, `Non-conventional commits found: ${invalid.join(' | ')}`);
    },
  );

  await reporter.runTest(
    { id: 'T1-E7-06', tier: 1, area: 'E7 Git Workflow', name: 'Untracked secrets & optional remote origin verification' },
    async () => {
      if (smoke) return { skipped: true, reason: skipTargetReason };
      const { stdout: filesRaw } = await runGit(targetDir, ['ls-files']);
      const trackedSecrets = filesRaw
        .split(/\r?\n/)
        .filter((f) => /(^|\/)\.env(\.local)?$/i.test(f.trim()));
      assert.equal(trackedSecrets.length, 0, `Forbidden .env files tracked: ${trackedSecrets.join(', ')}`);

      if (checkRemote) {
        const { stdout: remoteUrl } = await runGit(targetDir, ['remote', 'get-url', 'origin']);
        assert.equal(
          remoteUrl.trim(),
          'https://github.com/best2005-droid/daily-weather-news.git',
          `Unexpected origin URL: ${remoteUrl}`,
        );
        const { stdout: lsRemote } = await runGit(targetDir, ['ls-remote', '--heads', 'origin']);
        for (const ref of ['refs/heads/main', 'refs/heads/dev', 'refs/heads/feature/layout-theme']) {
          assert.ok(lsRemote.includes(ref), `Remote origin missing ${ref}`);
        }
      }
    },
  );
}
