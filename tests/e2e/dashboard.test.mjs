import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..', '..')

/** สร้างชุดข้อมูลจำลอง OpenWeatherMap 2.5 สำหรับ Playwright route stub (ไม่เปลืองโควตา API จริง) */
function buildStubWeatherPayload(cityName, tempBase, description, icon = '01d') {
  const baseDt = Math.floor(Date.now() / 1000)
  const list = Array.from({ length: 40 }, (_, index) => ({
    dt: baseDt + index * 3 * 3600,
    dt_txt: new Date((baseDt + index * 3 * 3600) * 1000).toISOString().replace('T', ' ').slice(0, 19),
    main: {
      temp: tempBase + (index % 4) - 1,
      feels_like: tempBase + (index % 4),
      temp_min: tempBase - 3,
      temp_max: tempBase + 3,
      humidity: 64,
      pressure: 1012,
    },
    weather: [{ id: 800, main: 'Clear', description, icon }],
    wind: { speed: 3.5, deg: 140 },
    pop: index % 3 === 0 ? 0.4 : 0.1,
  }))

  return {
    current: {
      name: cityName,
      dt: baseDt,
      timezone: 25200,
      sys: { country: 'TH', sunrise: baseDt - 14400, sunset: baseDt + 28800 },
      main: {
        temp: tempBase,
        feels_like: tempBase + 2,
        temp_min: tempBase - 2,
        temp_max: tempBase + 2,
        humidity: 68,
        pressure: 1011,
      },
      weather: [{ id: 802, main: 'Clouds', description, icon }],
      wind: { speed: 4.2, deg: 135 },
      clouds: { all: 40 },
      visibility: 10000,
    },
    forecast: {
      city: { name: cityName, country: 'TH', timezone: 25200 },
      list,
    },
  }
}

const STUB_WEATHER_CITIES = {
  bangkok: buildStubWeatherPayload('Bangkok', 33, 'มีเมฆบางส่วน', '02d'),
  'chiang mai': buildStubWeatherPayload('Chiang Mai', 26, 'ท้องฟ้าแจ่มใส', '01d'),
}

/** สุ่มหา Port ว่างบน localhost เพื่อไม่ให้เซิร์ฟเวอร์เทสต์ชนกับ Dev Server ที่เปิดใช้งานอยู่ */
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

/** รอจนกว่า Vite Server ที่ `url` จะตอบกลับ 2xx หรือโยน Error ทันทีหากโปรเซสดับก่อนกำหนด */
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
      // รอให้เซิร์ฟเวอร์เริ่มทำงานเสร็จก่อน
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`Timed out waiting for dev server at ${url}`)
}

/**
 * เปิด Chromium แบบ Headless โดยอ่านจาก CHROME_PATH ก่อน หรือตรวจหา Chrome/Edge ในเครื่องอัตโนมัติ
 * เพื่อรันได้ทุกเครื่องโดยไม่ต้องผูก Path ตายตัว
 */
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
      // ลองหาเบราว์เซอร์ตัวถัดไปที่มีในเครื่อง
    }
  }

  throw new Error('No system Chrome or Edge found. Set CHROME_PATH to your browser executable.')
}

/** เปิด Browser Context ใหม่ (ภาษา th-TH) พร้อมดักจับ /api/weather ด้วย Mock Route เพื่อไม่ให้เสียโควตา API จริง */
async function withPage(
  browser,
  { viewport = { width: 1440, height: 900 }, initScript, stubWeather = true } = {},
  fn,
) {
  const context = await browser.newContext({ viewport, locale: 'th-TH' })
  if (initScript) {
    await context.addInitScript(initScript)
  }

  const page = await context.newPage()
  if (stubWeather) {
    await page.route('**/api/weather/**', async (route) => {
      const reqUrl = new URL(route.request().url())
      const cityKey = (reqUrl.searchParams.get('q') || 'bangkok').trim().toLowerCase()
      const fixture = STUB_WEATHER_CITIES[cityKey]
      if (!fixture) {
        await route.fulfill({
          status: 404,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({ cod: '404', message: 'city not found' }),
        })
        return
      }

      const isForecast = reqUrl.pathname.endsWith('/forecast')
      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(isForecast ? fixture.forecast : fixture.current),
      })
    })
  }
  const runtimeErrors = []
  page.on('pageerror', (err) => runtimeErrors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const text = msg.text()
    // ข้าม error จากการโหลดฟอนต์ CDN กรณีรันเทสต์แบบออฟไลน์หรืออยู่ใน Sandbox
    if (/fonts\.(googleapis|gstatic)\.com/i.test(text)) return
    // ข้าม 404 network log ที่จำลองขึ้นในเทสต์ error state (ไม่พบเมือง)
    if (/status of 404/i.test(text)) return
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

  // เปิด Vite Dev Server แยกเฉพาะกิจ (ใช้ Node ตัวปัจจุบันและส่ง --bypass-lock สำหรับ Vite 8) หากไม่ได้ระบุ E2E_BASE_URL
  before(async () => {
    if (!baseUrl) {
      const port = await getFreePort()
      const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js')
      serverChild = spawn(
        process.execPath,
        [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'],
        {
          cwd: ROOT_DIR,
          env: {
            ...process.env,
            VITE_OPENWEATHER_API_KEY: process.env.VITE_OPENWEATHER_API_KEY || 'e2e-stub-key',
          },
          windowsHide: true,
          stdio: 'ignore',
        },
      )
      baseUrl = `http://127.0.0.1:${port}`
      await waitForServer(baseUrl, serverChild)
    }

    browser = await launchBrowser()
  })

  // ปิดเบราว์เซอร์และสั่งหยุด Process Tree ของ Vite บน Windows เพื่อไม่ให้เทอร์มินัลค้างหลังจบเทสต์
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

  // เทสต์ที่ 1: ตรวจสอบ <html lang="th">, หัวข้อ Header/ป้าย Live API, เครดิต Footer และจำนวนการ์ด Bento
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

  // เทสต์ที่ 2: ตรวจสอบการกดสลับธีม Light/Dark และการจำค่า dwn_theme ใน localStorage หลัง Reload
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

  // เทสต์ที่ 3: ตรวจสอบหน้าจอ Desktop (1440px) และ Mobile (390px) ทั้งโหมด Light/Dark ว่าไม่มี Overflow แนวนอน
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

  // เทสต์ที่ 4: ตรวจสอบว่าหากค่า dwn_theme ใน localStorage เสียหาย ระบบจะกลับเป็นโหมด Light อย่างปลอดภัยโดยไม่พัง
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

  // เทสต์ที่ 5: ตรวจสอบเส้นทาง Proxy /api/weather และ /api/serpapi ว่าถูกส่งต่อถูกต้อง ไม่ตกกลับเป็นหน้า HTML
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

  // เทสต์ที่ 6: ตรวจสอบแดชบอร์ดสภาพอากาศ (อากาศปัจจุบัน, รายชั่วโมง, 5 วัน, ค้นหาเมืองไทย, และ Error State เมื่อไม่พบเมือง)
  it('renders Weather Bento dashboard, supports Thai city search, and handles city-not-found errors', async () => {
    await withPage(browser, {}, async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' })

      const weatherSection = page.locator('section[aria-label="สภาพอากาศรายวัน"]')
      await weatherSection.waitFor({ state: 'visible' })
      await page.locator('article[aria-label="สภาพอากาศปัจจุบัน"]').waitFor({ state: 'visible' })

      const bangkokText = await weatherSection.innerText()
      assert.match(bangkokText, /กรุงเทพมหานคร/)
      assert.match(bangkokText, /33°/)
      assert.match(bangkokText, /พยากรณ์รายชั่วโมง/)
      assert.match(bangkokText, /พยากรณ์อากาศ 5 วัน/)

      // ค้นหาเมืองเป็นภาษาไทย ("เชียงใหม่") แล้วตรวจว่าหน้าจอเปลี่ยนตามข้อมูลเมืองใหม่
      const searchInput = page.getByRole('textbox', { name: 'ค้นหาเมือง' })
      await searchInput.fill('เชียงใหม่')
      await page.getByRole('button', { name: 'ค้นหา', exact: true }).click()

      await page.waitForFunction(() => {
        const card = document.querySelector('article[aria-label="สภาพอากาศปัจจุบัน"]')
        return card && card.textContent.includes('เชียงใหม่')
      })
      assert.match(await weatherSection.innerText(), /26°/)

      // ทดสอบกรณีค้นหาชื่อเมืองที่ไม่มีอยู่จริง -> ต้องแสดง Error State และปุ่มกลับกรุงเทพฯ
      await searchInput.fill('NonExistentCityXYZ')
      await page.getByRole('button', { name: 'ค้นหา', exact: true }).click()

      const alertBox = weatherSection.locator('[role="alert"]')
      await alertBox.waitFor({ state: 'visible' })
      assert.match(await alertBox.innerText(), /ไม่พบข้อมูลสภาพอากาศ/)

      await page.getByRole('button', { name: 'กลับไปดูกรุงเทพมหานคร' }).click()
      await page.waitForFunction(() => {
        const card = document.querySelector('article[aria-label="สภาพอากาศปัจจุบัน"]')
        return card && card.textContent.includes('กรุงเทพมหานคร')
      })
    })
  })
})
