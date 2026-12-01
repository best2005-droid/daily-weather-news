import assert from 'node:assert/strict';

export const SURFACE_ORACLES = {
  light: {
    page: 'rgb(247, 246, 242)',
    card: 'rgb(255, 255, 255)',
  },
  dark: {
    page: 'rgb(14, 17, 22)',
    card: 'rgb(22, 27, 34)',
  },
};

export const THAI_WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export function parseStoredTheme(raw) {
  if (raw === null || raw === undefined) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

export async function readLocalStorageItem(page, key = 'dwn_theme') {
  return page.evaluate((k) => window.localStorage.getItem(k), key);
}

export async function getThemeToggleButton(page) {
  const header = page.locator('header').first();
  const namedButtons = header.getByRole('button', {
    name: /light|dark|theme|mode|โหมด|ธีม|สว่าง|มืด|กลางวัน|กลางคืน/i,
  });
  if ((await namedButtons.count()) > 0) {
    return namedButtons.first();
  }
  const ariaButtons = header.locator('button[aria-label]');
  if ((await ariaButtons.count()) > 0) {
    return ariaButtons.first();
  }
  const anyButtons = header.locator('button');
  assert.ok((await anyButtons.count()) > 0, 'Expected a theme toggle <button> inside <header>');
  return anyButtons.first();
}

export async function getSurfaceSnapshot(page) {
  return page.evaluate(() => {
    const isTransparent = (bg) => {
      if (!bg || bg === 'transparent') return true;
      const rgbaMatch = bg.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)$/i);
      if (rgbaMatch && Number(rgbaMatch[1]) === 0) return true;
      const modernMatch = bg.match(/\/\s*([0-9.]+%?)\s*\)$/i);
      if (modernMatch) {
        const val = modernMatch[1];
        const num = val.endsWith('%') ? parseFloat(val) / 100 : parseFloat(val);
        if (num === 0) return true;
      }
      return false;
    };

    const isOpaque = (bg) => {
      if (!bg || isTransparent(bg)) return false;
      const rgbaMatch = bg.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)$/i);
      if (rgbaMatch) return Number(rgbaMatch[1]) >= 0.99;
      return true;
    };

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pageCandidates = [];

    const checkPageEl = (el, label) => {
      if (!el) return;
      const st = window.getComputedStyle(el);
      if (!isTransparent(st.backgroundColor)) {
        pageCandidates.push({ label, bg: st.backgroundColor, opaque: isOpaque(st.backgroundColor) });
      }
    };

    checkPageEl(document.documentElement, 'html');
    checkPageEl(document.body, 'body');

    const root = document.getElementById('root');
    if (root) {
      for (const el of [root, ...root.querySelectorAll(':scope > *, :scope > * > *')]) {
        const rect = el.getBoundingClientRect();
        if (rect.width >= vw * 0.9 && rect.height >= Math.min(vh * 0.5, 300)) {
          checkPageEl(el, el.tagName.toLowerCase());
        }
      }
    }

    const main = document.querySelector('main');
    const cardBackgrounds = [];
    if (main) {
      for (const el of main.querySelectorAll('*')) {
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 100 || rect.height < 40) continue;
        if (isOpaque(st.backgroundColor)) {
          cardBackgrounds.push({
            tag: el.tagName.toLowerCase(),
            bg: st.backgroundColor,
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          });
        }
      }
    }

    return {
      lang: document.documentElement.lang,
      isDarkClass: document.documentElement.classList.contains('dark'),
      inlineColorScheme: document.documentElement.style.colorScheme || '',
      computedColorScheme: window.getComputedStyle(document.documentElement).colorScheme || '',
      pageCandidates,
      cardBackgrounds,
    };
  });
}

export async function waitForThemeState(page, expectedMode, timeoutMs = 2000) {
  const expected = SURFACE_ORACLES[expectedMode];
  assert.ok(expected, `Unknown theme mode: ${expectedMode}`);
  const wantDark = expectedMode === 'dark';

  try {
    await page.waitForFunction(
      ({ wantDarkArg, expectedPageBg, expectedCardBg }) => {
        const hasDark = document.documentElement.classList.contains('dark');
        if (hasDark !== wantDarkArg) return false;

        const isTransparent = (bg) => !bg || bg === 'transparent' || /^rgba\([^)]+,\s*0(\.0+)?\)$/.test(bg);
        const isOpaque = (bg) => {
          if (isTransparent(bg)) return false;
          const m = bg.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)$/i);
          return m ? Number(m[1]) >= 0.99 : true;
        };

        const bodyBg = window.getComputedStyle(document.body).backgroundColor;
        const htmlBg = window.getComputedStyle(document.documentElement).backgroundColor;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const root = document.getElementById('root');
        const shellBgs = [];
        if (!isTransparent(htmlBg)) shellBgs.push(htmlBg);
        if (!isTransparent(bodyBg)) shellBgs.push(bodyBg);
        if (root) {
          for (const el of [root, ...root.querySelectorAll(':scope > *, :scope > * > *')]) {
            const rect = el.getBoundingClientRect();
            if (rect.width >= vw * 0.9 && rect.height >= Math.min(vh * 0.5, 300)) {
              const bg = window.getComputedStyle(el).backgroundColor;
              if (!isTransparent(bg)) shellBgs.push(bg);
            }
          }
        }

        const pageMatches = shellBgs.includes(expectedPageBg);
        if (!pageMatches) return false;

        const main = document.querySelector('main');
        if (!main) return false;
        let cardMatches = false;
        for (const el of main.querySelectorAll('*')) {
          const st = window.getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width < 100 || rect.height < 40) continue;
          if (isOpaque(st.backgroundColor) && st.backgroundColor === expectedCardBg) {
            cardMatches = true;
            break;
          }
        }
        return cardMatches;
      },
      { wantDarkArg: wantDark, expectedPageBg: expected.page, expectedCardBg: expected.card },
      { timeout: timeoutMs, polling: 50 },
    );
  } catch {
    const snap = await getSurfaceSnapshot(page);
    throw new Error(
      `Expected ${expectedMode} mode (.dark=${wantDark}, page=${expected.page}, card=${expected.card}) within ${timeoutMs}ms, but observed: ${JSON.stringify(snap)}`,
    );
  }
}

export async function checkThaiDateInHeader(page) {
  return page.evaluate(
    ({ weekdays, months }) => {
      const header = document.querySelector('header');
      const headerText = header ? header.innerText : '';
      const now = new Date();
      const intlFormatted = new Intl.DateTimeFormat('th-TH', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now);

      const expectedWeekday = weekdays[now.getDay()];
      const expectedMonth = months[now.getMonth()];
      const expectedDay = String(now.getDate());
      const expectedBeYear = String(now.getFullYear() + 543);

      const exactIntlMatch = headerText.includes(intlFormatted);
      const tokenMatch =
        headerText.includes(expectedWeekday) &&
        headerText.includes(expectedMonth) &&
        headerText.includes(expectedDay) &&
        headerText.includes(expectedBeYear);

      return {
        ok: exactIntlMatch || tokenMatch,
        exactIntlMatch,
        tokenMatch,
        intlFormatted,
        expectedTokens: { expectedWeekday, expectedDay, expectedMonth, expectedBeYear },
        headerText,
      };
    },
    { weekdays: THAI_WEEKDAYS, months: THAI_MONTHS },
  );
}

export async function checkOverflowAndBounds(page) {
  return page.evaluate(() => {
    const docEl = document.documentElement;
    const innerWidth = window.innerWidth;
    const scrollWidth = docEl.scrollWidth;
    const header = document.querySelector('header');
    const outOfBounds = [];

    if (header) {
      const candidates = header.querySelectorAll('h1, h2, a, button, span, div, p');
      for (const el of candidates) {
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.right > innerWidth + 1 || rect.left < -1) {
          outOfBounds.push({
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            innerWidth,
          });
        }
      }
    }

    return {
      innerWidth,
      scrollWidth,
      noOverflow: scrollWidth <= innerWidth,
      outOfBounds,
    };
  });
}
