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

const STUB_GEO_LOCATIONS = [
  {
    name: 'Bangkok',
    local_names: { th: 'กรุงเทพมหานคร', en: 'Bangkok' },
    lat: 13.7525,
    lon: 100.4935,
    country: 'TH',
    state: 'Bangkok',
  },
  {
    name: 'Chiang Mai',
    local_names: { th: 'เชียงใหม่', en: 'Chiang Mai' },
    lat: 18.7883,
    lon: 98.9853,
    country: 'TH',
    state: 'Chiang Mai',
  },
  {
    name: 'Sapporo',
    local_names: { en: 'Sapporo' },
    lat: 43.0618,
    lon: 141.3545,
    country: 'JP',
    state: 'Hokkaido',
  },
]

const STUB_WEATHER_CITIES = {
  bangkok: buildStubWeatherPayload('Bangkok', 33, 'มีเมฆบางส่วน', '02d'),
  'chiang mai': buildStubWeatherPayload('Chiang Mai', 26, 'ท้องฟ้าแจ่มใส', '01d'),
  sapporo: buildStubWeatherPayload('Sapporo', 8, 'อากาศเย็นและมีเมฆ', '03d'),
}

const STUB_NEWS_MENU_LINKS = [
  { position: 1, title: 'หน้าแรก', topic_token: 'token-home' },
  { position: 2, title: 'เทคโนโลยี', topic_token: 'token-tech' },
  { position: 3, title: 'ธุรกิจ', topic_token: 'token-biz' },
]

const STUB_NEWS_HOME = {
  menu_links: STUB_NEWS_MENU_LINKS,
  news_results: [
    {
      position: 1,
      title: 'เศรษฐกิจไทยขยายตัวต่อเนื่องรับท่องเที่ยวและส่งออก',
      link: 'https://example.com/news/hero-economy',
      source: { name: 'Bangkok Post' },
      date: '1 ชั่วโมงที่ผ่านมา',
      snippet: 'รายงานภาพรวมเศรษฐกิจไทยไตรมาสล่าสุดเติบโตเกินคาด',
      thumbnail: '',
      stories: [
        {
          position: 1,
          title: 'ภาคการท่องเที่ยวฟื้นตัวหนุนรายได้ท้องถิ่น',
          link: 'https://example.com/news/sub-tourism',
          source: { name: 'ประชาชาติธุรกิจ' },
          date: '2 ชั่วโมงที่ผ่านมา',
        },
      ],
    },
    {
      position: 2,
      title: 'นวัตกรรมพลังงานสะอาดเริ่มใช้งานในเมืองใหญ่',
      link: 'https://example.com/news/clean-energy',
      source: { name: 'The Standard' },
      date: '3 ชั่วโมงที่ผ่านมา',
      snippet: 'โครงการโซลาร์รูฟท็อปชุมชนช่วยลดค่าไฟในเขตเมือง',
      thumbnail: '',
    },
  ],
}

const STUB_NEWS_TECH = {
  news_results: [
    {
      position: 1,
      title: 'เทคโนโลยี AI ช่วยพยากรณ์อากาศแม่นยำขึ้นกว่าเดิม',
      link: 'https://example.com/news/tech-weather-ai',
      source: { name: 'Blognone' },
      date: '30 นาทีที่ผ่านมา',
      snippet: 'โมเดลวิเคราะห์ภูมิอากาศรุ่นใหม่ประมวลผลล่วงหน้าได้เร็วขึ้น',
      thumbnail: '',
    },
  ],
}

const STUB_NEWS_SEARCH_AI = {
  news_results: [
    {
      position: 1,
      title: 'นักพัฒนาไทยนำ AI สร้างเครื่องมือสรุปข่าวรายวัน',
      link: 'https://example.com/news/search-ai-thai',
      source: { name: 'Techsauce' },
      date: '20 นาทีที่ผ่านมา',
      snippet: 'เครื่องมือช่วยอ่านข่าวภาษาไทยแบบกระชับ',
      thumbnail: '',
    },
  ],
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

/** เปิด Browser Context ใหม่ (ภาษา th-TH) พร้อมดักจับ /api/weather และ /api/serpapi ด้วย Route Stub เพื่อไม่ให้เสียโควตาจริง */
async function withPage(
  browser,
  { viewport = { width: 1440, height: 900 }, initScript, stubWeather = true, stubNews = true } = {},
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

      // รองรับ OpenWeatherMap Direct Geocoding API (/geo/1.0/direct)
      if (reqUrl.pathname.includes('/geo/1.0/direct')) {
        const q = (reqUrl.searchParams.get('q') || '').trim().toLowerCase()
        const limit = Number(reqUrl.searchParams.get('limit') || '5')
        const matches = STUB_GEO_LOCATIONS.filter((loc) => {
          const th = (loc.local_names?.th || '').toLowerCase()
          const en = loc.name.toLowerCase()
          return en.includes(q) || (th && th.includes(q))
        }).slice(0, limit)

        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify(matches),
        })
        return
      }

      // รองรับ /data/2.5/weather และ /forecast ทั้งแบบส่ง lat/lon และแบบ q
      const latParam = reqUrl.searchParams.get('lat')
      let matchedLoc = null
      if (latParam !== null) {
        const latNum = Number(latParam)
        matchedLoc = STUB_GEO_LOCATIONS.find((loc) => Math.abs(loc.lat - latNum) < 0.05)
      } else {
        const cityKey = (reqUrl.searchParams.get('q') || 'bangkok').trim().toLowerCase()
        matchedLoc = STUB_GEO_LOCATIONS.find((loc) => loc.name.toLowerCase() === cityKey)
      }

      const fixture = matchedLoc ? STUB_WEATHER_CITIES[matchedLoc.name.toLowerCase()] : null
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

  if (stubNews) {
    await page.route('**/api/serpapi/**', async (route) => {
      const reqUrl = new URL(route.request().url())
      const q = reqUrl.searchParams.get('q')
      const topicToken = reqUrl.searchParams.get('topic_token')

      // ตรวจจับหากเผลอส่ง q พร้อม topic_token (ผิดกฎ SerpApi Google News)
      if (q && topicToken) {
        await route.fulfill({
          status: 400,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({ error: 'q and topic_token cannot be combined' }),
        })
        return
      }

      let bodyPayload = STUB_NEWS_HOME
      if (q === 'NoMatchKeywordXYZ') {
        bodyPayload = { news_results: [] }
      } else if (q === 'AI') {
        bodyPayload = STUB_NEWS_SEARCH_AI
      } else if (topicToken === 'token-tech') {
        bodyPayload = STUB_NEWS_TECH
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(bodyPayload),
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
            VITE_SERPAPI_KEY: process.env.VITE_SERPAPI_KEY || 'e2e-stub-key',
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
      assert.ok(sectionCount >= 2, `Expected Bento sections in <main>, got ${sectionCount}`)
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

  // เทสต์ที่ 6: ตรวจสอบ Geocoding Autocomplete Dropdown, ชื่อเมืองจาก local_names.th / fallback อังกฤษ, เมืองโปรดใน Dropdown, และ Error State
  it('renders Weather Bento dashboard with Geocoding autocomplete, favorites dropdown, and error recovery', async () => {
    await withPage(browser, {}, async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' })

      const weatherSection = page.locator('section[aria-label="สภาพอากาศรายวัน"]')
      await weatherSection.waitFor({ state: 'visible' })
      await page.locator('article[aria-label="สภาพอากาศปัจจุบัน"]').waitFor({ state: 'visible' })

      const bangkokText = await weatherSection.innerText()
      assert.match(bangkokText, /กรุงเทพมหานคร/)
      assert.match(bangkokText, /33°/)
      assert.doesNotMatch(bangkokText, /เมืองแนะนำ:/)
      assert.match(bangkokText, /พยากรณ์รายชั่วโมง/)
      assert.match(bangkokText, /พยากรณ์อากาศ 5 วัน/)

      // พิมพ์ค้นหา "Chiang" -> ต้องเปิด Dropdown แนะนำเมืองจาก Geocoding API และกดเลือก "เชียงใหม่" ได้
      const searchInput = weatherSection.getByRole('combobox', { name: 'ค้นหาเมือง' })
      await searchInput.click()
      await searchInput.fill('Chiang')

      const dropdown = weatherSection.locator('#city-search-dropdown')
      await dropdown.waitFor({ state: 'visible' })
      const chiangOption = dropdown.getByRole('option', { name: /เชียงใหม่/ })
      await chiangOption.waitFor({ state: 'visible' })
      await chiangOption.click()

      await page.waitForFunction(() => {
        const card = document.querySelector('article[aria-label="สภาพอากาศปัจจุบัน"]')
        return card && card.textContent.includes('เชียงใหม่')
      })
      assert.match(await weatherSection.innerText(), /26°/)

      // กดบันทึก "เชียงใหม่" เป็นเมืองโปรด -> พอกดช่องค้นหาว่างๆ ต้องโชว์ใน Dropdown เมืองโปรดและกดลบได้
      await weatherSection.getByRole('button', { name: 'บันทึก เชียงใหม่ เป็นเมืองโปรด' }).click()
      await searchInput.click()
      await dropdown.waitFor({ state: 'visible' })
      assert.match(await dropdown.innerText(), /เชียงใหม่/)
      await dropdown.getByRole('button', { name: 'ลบ เชียงใหม่ ออกจากเมืองโปรด' }).click()
      assert.match(await dropdown.innerText(), /ยังไม่มีเมืองโปรด/)

      // พิมพ์ "Sapporo" (ไม่มี local_names.th) -> ต้องแสดงชื่อภาษาอังกฤษ "Sapporo" และ "Hokkaido, JP"
      await searchInput.fill('Sapporo')
      const sapporoOption = dropdown.getByRole('option', { name: /Sapporo/ })
      await sapporoOption.waitFor({ state: 'visible' })
      await sapporoOption.click()

      await page.waitForFunction(() => {
        const card = document.querySelector('article[aria-label="สภาพอากาศปัจจุบัน"]')
        return card && card.textContent.includes('Sapporo') && card.textContent.includes('Hokkaido, JP')
      })
      assert.match(await weatherSection.innerText(), /8°/)

      // ทดสอบกรณีค้นหาชื่อเมืองที่ไม่มีอยู่จริง -> ต้องแสดง Error State และปุ่มกลับกรุงเทพฯ
      await searchInput.fill('NonExistentCityXYZ')
      await weatherSection.getByRole('button', { name: 'ค้นหา', exact: true }).click()

      const alertBox = weatherSection.locator('[role="alert"]')
      await alertBox.waitFor({ state: 'visible' })
      assert.match(await alertBox.innerText(), /ไม่พบข้อมูลสภาพอากาศ/)

      await weatherSection.getByRole('button', { name: 'กลับไปดูกรุงเทพมหานคร' }).click()
      await page.waitForFunction(() => {
        const card = document.querySelector('article[aria-label="สภาพอากาศปัจจุบัน"]')
        return card && card.textContent.includes('กรุงเทพมหานคร')
      })
    })
  })

  // เทสต์ที่ 7: ตรวจสอบฟีดข่าวรายวัน, ภาพปก SVG Fallback, หมวดหมู่จาก menu_links, การค้นหา, และ Bookmark ลง localStorage
  it('renders Daily News Bento feed, supports topic tabs, search, SVG fallback, and bookmarks', async () => {
    await withPage(browser, {}, async (page) => {
      await page.goto(baseUrl, { waitUntil: 'networkidle' })

      const newsSection = page.locator('section[aria-label="ข่าวสารรายวัน"]')
      await newsSection.waitFor({ state: 'visible' })
      const heroCard = page.locator('article[aria-label="ข่าวเด่นประจำวัน"]')
      await heroCard.waitFor({ state: 'visible' })

      const homeNewsText = await newsSection.innerText()
      assert.match(homeNewsText, /เศรษฐกิจไทยขยายตัวต่อเนื่อง/)
      assert.match(homeNewsText, /ภาคการท่องเที่ยวฟื้นตัวหนุนรายได้ท้องถิ่น/)
      assert.match(homeNewsText, /นวัตกรรมพลังงานสะอาดเริ่มใช้งานในเมืองใหญ่/)

      // ตรวจสอบว่าภาพปกที่ไม่มี thumbnail ใช้ SVG Data URI และไม่แสดงรูปแตก
      const heroImgSrc = await heroCard.locator('img').first().getAttribute('src')
      assert.match(heroImgSrc || '', /^data:image\/svg\+xml/)

      // กดสลับหมวดหมู่ "เทคโนโลยี" (ดึง topic_token จาก menu_links)
      await newsSection.getByRole('button', { name: 'เทคโนโลยี' }).click()
      await page.waitForFunction(() => {
        const sec = document.querySelector('section[aria-label="ข่าวสารรายวัน"]')
        return sec && sec.textContent.includes('เทคโนโลยี AI ช่วยพยากรณ์อากาศ')
      })

      // ค้นหาข่าวด้วยคำว่า "AI"
      const newsSearchInput = newsSection.getByRole('textbox', { name: 'ค้นหาข่าว' })
      await newsSearchInput.fill('AI')
      await newsSection.getByRole('button', { name: 'ค้นหา', exact: true }).click()
      await page.waitForFunction(() => {
        const sec = document.querySelector('section[aria-label="ข่าวสารรายวัน"]')
        return sec && sec.textContent.includes('นักพัฒนาไทยนำ AI สร้างเครื่องมือสรุปข่าวรายวัน')
      })

      // ค้นหาคำที่ไม่พบข่าว -> ต้องแสดง Empty State
      await newsSearchInput.fill('NoMatchKeywordXYZ')
      await newsSection.getByRole('button', { name: 'ค้นหา', exact: true }).click()
      await page.waitForFunction(() => {
        const sec = document.querySelector('section[aria-label="ข่าวสารรายวัน"]')
        return sec && sec.textContent.includes('ไม่พบข่าวสารที่ตรงกับเงื่อนไข')
      })

      // กลับหน้าข่าวเด่นวันนี้ แล้วกด Bookmark ข่าวเด่นและตรวจว่าเก็บใน localStorage ข้าม reload
      await newsSection.getByRole('button', { name: 'กลับหน้าข่าวเด่นวันนี้' }).click()
      await heroCard.waitFor({ state: 'visible' })

      await heroCard.getByRole('button', { name: 'บันทึกข่าวนี้' }).click()
      await newsSection.getByRole('button', { name: /^ที่บันทึกไว้/ }).click()
      assert.match(await newsSection.innerText(), /เศรษฐกิจไทยขยายตัวต่อเนื่อง/)

      await page.reload({ waitUntil: 'networkidle' })
      const savedRaw = await page.evaluate(() => window.localStorage.getItem('dwn_bookmarked_news'))
      assert.match(savedRaw || '', /เศรษฐกิจไทยขยายตัวต่อเนื่อง/)
    })
  })
})
