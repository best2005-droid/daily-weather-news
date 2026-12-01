import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..', '..')

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close((err) => (err ? reject(err) : resolve(port)))
    })
  })
}

async function waitForServer(url, child, timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (child && child.exitCode !== null) {
      throw new Error(`Vite exited early with code ${child.exitCode}`)
    }
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // Wait for server startup
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`Timed out waiting for dev server at ${url}`)
}

async function launchBrowser() {
  const launchArgs = ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  if (process.env.CHROME_PATH) {
    return chromium.launch({
      executablePath: process.env.CHROME_PATH,
      headless: true,
      args: launchArgs,
    })
  }

  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, headless: true, args: launchArgs })
    } catch {
      // Try next installed system browser
    }
  }

  throw new Error('No system Chrome or Edge found. Set CHROME_PATH to your browser executable.')
}

async function withPage(browser, { viewport = { width: 1440, height: 900 }, initScript } = {}, fn) {
  const context = await browser.newContext({ viewport, locale: 'th-TH' })
  if (initScript) {
    await context.addInitScript(initScript)
  }

  const page = await context.newPage()
  const runtimeErrors = []
  page.on('pageerror', (err) => runtimeErrors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const text = msg.text()
    if (/fonts\.(googleapis|gstatic)\.com/i.test(text)) return
    runtimeErrors.push(text)
  })

  try {
    await fn(page)
    assert.deepEqual(runtimeErrors, [], `Unexpected browser errors: ${runtimeErrors.join('; ')}`)
  } finally {
    await context.close()
  }
}

describe('Daily Weather & News E2E', () => {
  let browser
  let serverChild = null
  let baseUrl = process.env.E2E_BASE_URL?.replace(/\/+$/, '') || ''

  before(async () => {
    if (!baseUrl) {
      const port = await getFreePort()
      const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js')
      serverChild = spawn(
        process.execPath,
        [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'],
        { cwd: ROOT_DIR, windowsHide: true, stdio: 'ignore' },
      )
      baseUrl = `http://127.0.0.1:${port}`
      await waitForServer(baseUrl, serverChild)
    }

    browser = await launchBrowser()
  })

  after(async () => {
    await browser?.close()
    if (serverChild && serverChild.exitCode === null) {
      if (process.platform === 'win32') {
        spawn('taskkill.exe', ['/PID', String(serverChild.pid), '/T', '/F'], { windowsHide: true })
      } else {
        serverChild.kill('SIGTERM')
      }
    }
  })

  it('renders Thai editorial header, Live API badge, Bento shell, and attribution footer', async () => {
    await withPage(browser, {}, async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' })

      assert.equal(await page.evaluate(() => document.documentElement.lang), 'th')

      const headerText = await page.locator('header').first().innerText()
      assert.match(headerText, /Daily Weather\s*&\s*News/i)
      assert.match(headerText, /Live API/i)
      assert.doesNotMatch(headerText, /Mock Mode/i)

      const footerText = await page.locator('footer').first().innerText()
      assert.match(footerText, /OpenWeatherMap/i)
      assert.match(footerText, /SerpApi/i)
      assert.doesNotMatch(footerText, /Mock Mode/i)

      const sectionCount = await page.locator('main section').count()
      assert.ok(sectionCount >= 3, `Expected Bento sections in <main>, got ${sectionCount}`)
    })
  })

  it('toggles Light and Dark theme and persists dwn_theme across reload', async () => {
    await withPage(browser, {}, async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' })

      const toggleBtn = page.locator('header button[aria-pressed]').first()
      await toggleBtn.click()

      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), true)
      assert.equal(
        await page.evaluate(() => JSON.parse(window.localStorage.getItem('dwn_theme'))),
        'dark',
      )

      await page.reload({ waitUntil: 'networkidle' })
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), true)

      await toggleBtn.click()
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), false)
    })
  })

  it('avoids horizontal overflow on Desktop (1440px) and Mobile (390px) in both themes', async () => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await withPage(browser, { viewport }, async (page) => {
        await page.goto(baseUrl, { waitUntil: 'networkidle' })

        for (const theme of ['light', 'dark']) {
          if (theme === 'dark') {
            await page.locator('header button[aria-pressed]').first().click()
          }
          const overflow = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }))
          assert.ok(
            overflow.scrollWidth <= overflow.innerWidth,
            `${viewport.width}px ${theme} overflow: ${overflow.scrollWidth} > ${overflow.innerWidth}`,
          )
        }
      })
    }
  })

  it('recovers cleanly from corrupted localStorage dwn_theme data', async () => {
    await withPage(
      browser,
      {
        initScript: () => {
          if (!window.sessionStorage.getItem('__corrupt_seeded')) {
            window.localStorage.setItem('dwn_theme', '{invalid-json')
            window.sessionStorage.setItem('__corrupt_seeded', '1')
          }
        },
      },
      async (page) => {
        await page.goto(baseUrl, { waitUntil: 'networkidle' })
        assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), false)

        await page.locator('header button[aria-pressed]').first().click()
        assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), true)
      },
    )
  })

  it('forwards /api/weather and /api/serpapi through Vite proxy without SPA HTML fallback', async () => {
    for (const apiPath of [
      '/api/weather/data/2.5/weather?q=Bangkok',
      '/api/serpapi/search.json?engine=google_news',
    ]) {
      const res = await fetch(`${baseUrl}${apiPath}`, { signal: AbortSignal.timeout(12000) })
      const contentType = res.headers.get('content-type') || ''
      const body = await res.text()
      assert.ok(!/text\/html/i.test(contentType), `${apiPath} returned HTML (${contentType})`)
      assert.ok(!/<!doctype html/i.test(body), `${apiPath} fell back to SPA HTML`)
    }
  })
})
