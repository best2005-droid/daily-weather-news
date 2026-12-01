import fs from 'node:fs';
import { chromium } from 'playwright-core';

export const CHROME_EXECUTABLE_PATH = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

const FONT_HOST_PATTERN = /fonts\.(googleapis|gstatic)\.com/i;

export async function launchSystemChrome() {
  if (!fs.existsSync(CHROME_EXECUTABLE_PATH)) {
    throw new Error(`System Chrome not found at ${CHROME_EXECUTABLE_PATH}`);
  }
  return chromium.launch({
    executablePath: CHROME_EXECUTABLE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
}

export async function createTrackedPage(
  browser,
  { viewport = { width: 1440, height: 900 }, initScript = null, allowOfflineFonts = false } = {},
) {
  const context = await browser.newContext({
    viewport,
    locale: 'th-TH',
  });

  if (initScript) {
    await context.addInitScript(initScript);
  }

  const page = await context.newPage();
  const consoleErrors = [];
  const fontConsoleWarnings = [];
  const pageErrors = [];
  const requestFailures = [];
  const failedFontUrls = new Set();

  page.on('requestfailed', (request) => {
    const url = request.url();
    const entry = {
      url,
      resourceType: request.resourceType(),
      errorText: request.failure()?.errorText || 'unknown',
    };
    requestFailures.push(entry);
    if (FONT_HOST_PATTERN.test(url)) {
      failedFontUrls.add(url);
    }
  });

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    const locUrl = msg.location()?.url || '';
    const isFontError =
      FONT_HOST_PATTERN.test(locUrl) ||
      FONT_HOST_PATTERN.test(text) ||
      (failedFontUrls.size > 0 && /Failed to load resource/i.test(text) && (locUrl === '' || FONT_HOST_PATTERN.test(locUrl)));

    if (allowOfflineFonts && isFontError) {
      fontConsoleWarnings.push({ text, url: locUrl });
    } else {
      consoleErrors.push({ text, url: locUrl });
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err?.stack || err?.message || String(err));
  });

  return {
    context,
    page,
    consoleErrors,
    fontConsoleWarnings,
    pageErrors,
    requestFailures,
    assertNoRuntimeErrors(label = '') {
      const prefix = label ? `[${label}] ` : '';
      if (pageErrors.length > 0) {
        throw new Error(`${prefix}Uncaught pageerror(s): ${pageErrors.join(' | ')}`);
      }
      if (consoleErrors.length > 0) {
        throw new Error(
          `${prefix}Console error(s): ${consoleErrors.map((e) => `${e.text}${e.url ? ` (${e.url})` : ''}`).join(' | ')}`,
        );
      }
    },
    async close() {
      await context.close();
    },
  };
}
