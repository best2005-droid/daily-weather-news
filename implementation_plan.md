# แผนการพัฒนาเว็บแอปพลิเคชัน Daily Weather & News (`daily-weather-news`)

## Goal Description
พัฒนาเว็บแอปพลิเคชันแสดง **สภาพอากาศรายวัน + ข่าวรายวัน** แบบ **Full Dashboard** ภาษาไทย (เริ่มต้นที่กรุงเทพมหานคร + ข่าวไทย และค้นหาเมือง/ข่าวเพิ่มเติมได้) ด้วย **Vite + React + JavaScript**, **Tailwind CSS**, และ **Lucide React Icons** ในสไตล์ **Modern Editorial Bento** ที่รองรับทั้ง **Light / Dark Mode**

อัปเดตสถาปัตยกรรมใหม่เป็น **Live API Only (ตัดโหมด Mock Data ออกทั้งหมด)** โดยเชื่อมต่อข้อมูลจริงจาก **OpenWeatherMap API 2.5** (`/data/2.5/weather` และ `/data/2.5/forecast`) และ **SerpApi Google News API** (`engine=google_news`) ผ่าน **Vite Proxy** (`/api/weather`, `/api/serpapi`) และแทรกคิวทำ **Live API Setup (`Phase 2.5`) + `README.md` (`Phase 2.6`) ลง `main`** ก่อนเริ่มพัฒนาหน้า Dashboard ของสภาพอากาศและข่าว (`Phase 3–5`) เพื่อให้ `README.md` อธิบายวิธีตั้งค่า `.env` ใส่ API Key ได้ตรงไปตรงมาโดยไม่ต้องมีหัวข้อสลับ Mock/Live API

พร้อมยึดกติกา **Git Repository** ตามโจทย์อย่างเคร่งครัด: **Git Conventional Commits** ทุก Commit, แบ่งสายงานเป็น **`main` / `dev` / `feature/*`**, Merge แบบ `--no-ff` โดยคง `feature/*` ไว้ทั้งหมด และ Push ขึ้น `https://github.com/best2005-droid/daily-weather-news.git`

---

## User Review Required

> [!IMPORTANT]
> **ข้อตกลงสำคัญสำหรับแผนแทรกคิว Live API & README:**
> 1. **ตัด Mock Mode ออกทั้งหมด:** ลบ `VITE_USE_MOCK`, ป้าย `Mock Mode` บน Header/Footer และคำอธิบายสลับโหมดออก เหลือเฉพาะ `VITE_OPENWEATHER_API_KEY` และ `VITE_SERPAPI_KEY` ใน `.env.example` และ `.env` (กรณีผู้ใช้เปิดเว็บโดยยังไม่มี `.env` หรือ Key ว่าง หน้าเว็บจะแสดงข้อความแนะนำการตั้งค่า `.env` อย่างชัดเจน)
> 2. **การสร้าง `.env` อย่างปลอดภัย:** เพื่อไม่ให้ API Key หลุดเข้าประวัติแชทหรือ Git ใน Phase 2.5 จะสร้างไฟล์ `.env` ไว้ในเครื่อง (ซึ่งถูกกันไว้ใน `.gitignore` แล้ว) ให้คุณนำ API Key ทั้ง 2 ตัวไปวางใส่เองก่อนทดสอบยิง API จริง
> 3. **การรัน Dev Server บนเครื่องคุณ:** จากการตรวจสอบก่อนหน้า Node `v22.11.0` ขาดแพ็กเกจ native ของ Vite 8 (`@rolldown/binding-win32-x64-msvc`) แนะนำให้อัปเดตเป็น **Node.js `>=22.12.0`** และติดตั้ง `node_modules` ใหม่เพื่อให้ทดสอบ Vite Proxy ในเครื่องคุณได้สมบูรณ์
> 4. **ประหยัดโควตา SerpApi:** Service Layer จะแคชผลลัพธ์ไว้ชั่วคราวระหว่างใช้งาน (มีปุ่มรีเฟรชเมื่อต้องการดึงใหม่) และใน `tests/e2e/` จะใช้ Playwright `page.route()` จำลองคำตอบของ `/api/weather` และ `/api/serpapi` ระหว่างรันเทสต์อัตโนมัติเพื่อไม่ให้กินโควตาจริง

---

## Architecture & Updated Priority Queue

### สถานะความคืบหน้าและลำดับคิวใหม่ (`main` / `dev` / `feature/*`)

```mermaid
flowchart LR
    M0["main (Phase 1 Done)"] --> D0["dev"]
    D0 --> F1["feature/layout-theme (Phase 2 Done)"]
    F1 -->|"merge --no-ff"| D1["dev"]
    D1 --> FE["feature/e2e-tests (Done)"]
    FE -->|"merge --no-ff"| D2["dev (Current HEAD)"]
    D2 --> F25["Phase 2.5: feature/live-api (แทรกคิว)"]
    F25 -->|"merge --no-ff"| D3["dev"]
    D3 --> F26["Phase 2.6: feature/docs-readme (แทรกคิว)"]
    F26 -->|"merge --no-ff"| D4["dev"]
    D4 -->|"merge --no-ff"| M1["main: README + Live API Ready"]
    D4 --> F3["Phase 3: feature/weather-dashboard"]
    F3 -->|"merge --no-ff"| D5["dev"]
    D5 --> F4["Phase 4: feature/news-feed"]
    F4 -->|"merge --no-ff"| D6["dev"]
    D6 --> F5["Phase 5: feature/bookmarks-and-favorites"]
    F5 -->|"merge --no-ff"| D7["dev (Phase 6 E2E + Final Release)"]
    D7 -->|"merge --no-ff"| M2["main: v1.0.0"]
```

---

## Completed Phases (ดำเนินการเสร็จแล้วบน `dev`)

- **Phase 1: Project Setup & Base Config (`main` `6da4e8a` → `dev`)** — โครงสร้าง Vite + React + JavaScript, Tailwind CSS v4, Lucide Icons, Proxy พื้นฐาน, Google Fonts และโทนสี Light/Dark
- **Phase 2: Editorial Layout & Theme System (`feature/layout-theme` → `dev` `cf7b9f7`)** — `useLocalStorage.js`, `useTheme.js`, `Header.jsx`, `Footer.jsx`, โครง Bento Grid ใน `App.jsx`
- **E2E Suite Import (`feature/e2e-tests` → `dev` `0bc1f1c`)** — ย้ายชุดทดสอบ Playwright เข้ามาเก็บที่ [tests/e2e](file:///d:/Work/งาน/News/tests/e2e) (รออัปเดตเคสและรันจริงตอนจบ Phase 5)

---

## Proposed Changes (แผนงานถัดไปตามคิวใหม่)

---

### Phase 2.5 (แทรกคิว): Live API Foundation & Services (`feature/live-api`)
**แตกจาก:** `dev` | **Commits:**
1. `chore(config): switch to live-api-only config and update rules`
2. `feat(api): add openweathermap and serpapi live services and remove mock mode`

#### [MODIFY] [AGENTS.md](file:///d:/Work/งาน/News/AGENTS.md) & [implementation_plan.md](file:///d:/Work/งาน/News/implementation_plan.md)
- บันทึกกฎและแผนเวอร์ชัน Live API Only ไว้ใน Branch งาน

#### [MODIFY] [.env.example](file:///d:/Work/งาน/News/.env.example) & [vite.config.js](file:///d:/Work/งาน/News/vite.config.js)
- แก้ `.env.example` เอา `VITE_USE_MOCK=true` ออก เหลือเฉพาะ:
  - `VITE_OPENWEATHER_API_KEY=`
  - `VITE_SERPAPI_KEY=`
- เพิ่ม `preview.proxy` ใน `vite.config.js` คู่กับ `server.proxy` สำหรับ `/api/weather` → `https://api.openweathermap.org` และ `/api/serpapi` → `https://serpapi.com` เพื่อให้ใช้งานได้ทั้ง `npm.cmd run dev` และ `npm.cmd run preview`

#### [MODIFY] [src/App.jsx](file:///d:/Work/งาน/News/src/App.jsx), [src/components/Header.jsx](file:///d:/Work/งาน/News/src/components/Header.jsx), [src/components/Footer.jsx](file:///d:/Work/งาน/News/src/components/Footer.jsx)
- ลบตัวแปร `isMockMode` และการตรวจ `VITE_USE_MOCK` ออกทั้งหมด
- ปรับป้ายสถานะใน `Header.jsx` ให้แสดง **Live API** (หรือเตือนสั้นๆ เมื่อยังไม่ได้ใส่ Key ใน `.env`)
- ปรับข้อความใน `Footer.jsx` ให้แสดงแหล่งข้อมูล OpenWeatherMap และ SerpApi Google News ผ่าน Vite Proxy โดยไม่มีข้อความ Mock Mode

#### [NEW] Core API Layer (`src/services/`)
- `src/services/apiConfig.js`: อ่านและตรวจสอบ `VITE_OPENWEATHER_API_KEY` กับ `VITE_SERPAPI_KEY` พร้อมคลาส/ตัวช่วยสร้าง Error มาตรฐาน (`MISSING_API_KEY`, `CITY_NOT_FOUND`, `UNAUTHORIZED`, `RATE_LIMIT`, `NETWORK_ERROR`)
- `src/services/weatherService.js`:
  - ยิง `/api/weather/data/2.5/weather` และ `/api/weather/data/2.5/forecast` ด้วย `units=metric&lang=th`
  - มีฟังก์ชันแปลง `list` เป็นพยากรณ์รายชั่วโมง (8 ช่วงถัดไป) และสรุปพยากรณ์ 5 วัน (Min/Max + โอกาสฝนสูงสุด)
  - มี Session/Memory Cache สั้นๆ และรองรับ `forceRefresh`
- `src/services/newsService.js`:
  - ยิง `/api/serpapi/search.json?engine=google_news&gl=th&hl=th`
  - รองรับการโหลดหน้าแรกเริ่มต้น (ไม่ส่ง `q` เพื่อรับพาดหัวข่าวไทย + `menu_links` ที่มี `topic_token` จริง), การเลือกหมวดหมู่ด้วย `topic_token`, และการค้นหาด้วย `q` (แยกกัน ไม่ส่ง `q` พร้อม `topic_token`)
  - Normalizer แปลง `news_results` และกลุ่มข่าว `stories` ให้เป็นโครงสร้างเดียวที่ UI ใช้ง่าย พร้อม Cache ชั่วคราวเพื่อประหยัดโควตา SerpApi

#### [MODIFY] [tests/e2e](file:///d:/Work/งาน/News/tests/e2e) (ปรับเฉพาะ Assertion ที่ผูกกับ `Mock Mode` เดิม)
- เอา Assertion ที่เช็ก `VITE_USE_MOCK=true` และข้อความ `Mock Mode` ใน `tier1`–`tier4` และ `smoke-server.mjs` ออก เพื่อให้ชุดเทสต์สอดคล้องกับโหมด Live API

**ปิดงาน Phase 2.5:** Merge `--no-ff` เข้า `dev` (`chore: merge feature/live-api into dev`) + ทดสอบยิง OpenWeatherMap & SerpApi จริงผ่าน Proxy เมื่อผู้ใช้ใส่ Key ใน `.env`

---

### Phase 2.6 (แทรกคิว): English README & Release ลง `main` (`feature/docs-readme` → `dev` → `main`)
**แตกจาก:** `dev` | **Commit:** `docs: add README with setup and live api env guide`

#### [NEW] `README.md`
- เขียนเอกสารโปรเจกต์ **ภาษาอังกฤษ (English)** ที่สะอาด ตรงประเด็น (ไม่มีหัวข้อสลับ Mock/Live):
  - แนะนำโปรเจกต์ **Daily Weather & News** และ Tech Stack
  - ความต้องการของระบบ (ระบุ **Node.js `>=22.12.0`** หรือ `^20.19.0`)
  - ขั้นตอนติดตั้งและสร้างไฟล์ `.env` จาก `.env.example` เพื่อใส่ `VITE_OPENWEATHER_API_KEY` และ `VITE_SERPAPI_KEY`
  - อธิบายโครงสร้าง Vite Proxy (`/api/weather`, `/api/serpapi`), โครงสร้างโฟลเดอร์ (`src/services/`, `src/hooks/`, `src/components/`, `tests/e2e/`)
  - อธิบายโครงสร้าง Git Flow (`main` / `dev` / `feature/*`) และมาตรฐาน Conventional Commits

**ปิดงาน Phase 2.6:**
1. Merge `feature/docs-readme` เข้า `dev` ด้วย `--no-ff` (`chore: merge feature/docs-readme into dev`)
2. Merge `dev` เข้า `main` ด้วย `--no-ff` (`chore: release v0.2.0 live api setup and README`)
3. Run `git push origin --all` เพื่ออัปเดต `README.md` และสถานะล่าสุดขึ้นหน้าแรก GitHub (`main`) ทันที

---

### Phase 3: Daily Weather Full Dashboard UI (`feature/weather-dashboard`)
**แตกจาก:** `dev` | **Commit:** `feat(weather): build current weather, hourly, and 5-day forecast bento UI`

#### [NEW] `src/hooks/useWeather.js` & `src/components/weather/`
- `useWeather.js`: เชื่อม `weatherService.js` จัดการเมืองปัจจุบัน (เริ่มต้น `Bangkok`), Loading Skeleton, Empty/Not Found, Missing API Key State, Error Retry และรายการเมืองโปรด
- Components: `WeatherIcon.jsx`, `CitySearchBar.jsx`, `CurrentWeatherCard.jsx`, `WeatherMetricsCard.jsx`, `HourlyForecastCard.jsx`, `DailyForecastCard.jsx`, `WeatherSection.jsx`
- เชื่อมเข้า [src/App.jsx](file:///d:/Work/งาน/News/src/App.jsx) แทนการ์ด Placeholder ส่วนสภาพอากาศ
- Merge `--no-ff` เข้า `dev` (`chore: merge feature/weather-dashboard into dev`)

---

### Phase 4: Daily News Editorial Feed UI (`feature/news-feed`)
**แตกจาก:** `dev` | **Commit:** `feat(news): build daily news bento feed with serpapi categories and search`

#### [NEW] `src/utils/newsCoverGenerator.js`, `src/hooks/useNews.js` & `src/components/news/`
- `newsCoverGenerator.js`: สร้างภาพปก SVG Editorial Fallback อัตโนมัติเมื่อข่าวจาก SerpApi ไม่มี `thumbnail` หรือภาพต้นทางโหลดไม่ขึ้น (ห้ามแสดงไอคอนรูปแตก)
- `useNews.js`: เชื่อม `newsService.js` รองรับแท็บหมวดหมู่จาก `menu_links` (`topic_token`) + ค้นหาข่าวด้วย `q` + Loading Skeleton / Empty / Missing API Key / Rate Limit Error State
- Components: `NewsCategoryTabs.jsx`, `NewsHeroCard.jsx` (พร้อมข่าวที่เกี่ยวข้อง `stories`), `NewsCard.jsx`, `NewsSection.jsx`
- เชื่อมเข้า [src/App.jsx](file:///d:/Work/งาน/News/src/App.jsx) แทนการ์ด Placeholder ส่วนข่าว
- Merge `--no-ff` เข้า `dev` (`chore: merge feature/news-feed into dev`)

---

### Phase 5: Favorite Cities, News Bookmarks & UI Polish (`feature/bookmarks-and-favorites`)
**แตกจาก:** `dev` | **Commits:**
1. `feat(favorites): add favorite cities bar with localStorage persistence`
2. `feat(bookmarks): add news bookmarking and saved articles filter`
3. `style(ui): polish responsive bento grid and dark mode contrast`

#### [NEW] `src/components/weather/FavoriteCitiesBar.jsx` & Bookmark Integration
- บันทึก/ลบเมืองโปรดลง `localStorage` (`dwn_favorite_cities`, เริ่มต้นปักหมุดกรุงเทพมหานคร, เชียงใหม่, ภูเก็ต)
- บันทึก/ลบข่าวโปรดลง `localStorage` (`dwn_bookmarked_news`) พร้อมแท็บ **"ที่บันทึกไว้"** และ Toast แจ้งเตือนสั้นๆ มุมขวาล่าง
- ปรับปรุง Contrast สีและ Responsive บน Mobile/Desktop ให้สมบูรณ์
- Merge `--no-ff` เข้า `dev` (`chore: merge feature/bookmarks-and-favorites into dev`)

---

### Phase 6: Full E2E Verification & v1.0.0 Release (`dev` → `main` → GitHub)
- อัปเดต [tests/e2e](file:///d:/Work/งาน/News/tests/e2e) ให้ครอบคลุม Weather, News, Favorites, Bookmarks และ Error States โดยใช้ Playwright Network Route Mocking (`page.route`) ดัก `/api/weather/*` และ `/api/serpapi/*` เพื่อไม่ให้เปลืองโควตาจริง
- รัน `npm.cmd run lint`, `npm.cmd run build`, และ E2E ครบทุก Tier + ตรวจ Light/Dark และ Desktop/Mobile บน Browser จริง (รวมทดสอบเชื่อม API จริงผ่าน `.env` ด้วย)
- อัปเดต `README.md` (หากมีรายละเอียดฟีเจอร์เพิ่มเติม) → Merge `dev` เข้า `main` ด้วย `--no-ff` (`chore: release v1.0.0 daily weather and news dashboard`) → Push ทุก Branch ขึ้น GitHub (`git push -u origin --all`)

---

## Verification Plan

### Phase 2.5 & 2.6 Verification (รอบแทรกคิว)
1. **Lint & Build:** `npm.cmd run lint` (0 errors) และ `npm.cmd run build` ผ่านสมบูรณ์
2. **Proxy & Live API Check:** ทดสอบยิง `/api/weather` และ `/api/serpapi` ผ่าน Vite Proxy ด้วย `.env` (โดยไม่ให้ `.env` ติดเข้า `git status`) ยืนยัน Status 200 และโครงสร้าง JSON ครบถ้วน
3. **GitHub Check:** ตรวจ `git branch -a`, `git log --graph --oneline --all`, และ `git ls-remote origin` ยืนยันว่า `main` มี `README.md` และโค้ดจาก `feature/live-api` + `feature/docs-readme` ครบทุก Branch

### Final Phase 5 & 6 Verification (หลังจบ Dashboard ครบทุกส่วน)
1. **Automated Suite:** รัน `npm.cmd run lint`, `npm.cmd run build`, และ `cd tests/e2e && npm.cmd test` (ผ่านทุก Tier ด้วย Playwright route stubs)
2. **Browser Manual Check:** เปิดหน้าเว็บจริงที่ `http://localhost:5173` ทดสอบโหลดอากาศกรุงเทพฯ จริง, ค้นหาเมือง, โหลดข่าวไทยจริง, เปลี่ยนหมวดหมู่/ค้นหาข่าว, กดเมืองโปรด/Bookmark ข่าว + Refresh, และสลับ Light/Dark Mode บน Desktop (`1440px`) และ Mobile (`390px`) โดยไม่มี Console Error
