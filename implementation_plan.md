# แผนการพัฒนาเว็บแอปพลิเคชัน Daily Weather & News (`daily-weather-news`)

## Goal Description
พัฒนาเว็บแอปพลิเคชันแสดง **สภาพอากาศรายวัน + ข่าวรายวัน** แบบ **Full Dashboard** ภาษาไทย (เริ่มต้นที่กรุงเทพมหานคร + ข่าวไทย และค้นหาเมือง/ข่าวเพิ่มเติมได้) ด้วย **Vite + React + JavaScript**, **Tailwind CSS**, และ **Lucide React Icons** ในสไตล์ **Modern Editorial Bento** ที่รองรับทั้ง **Light / Dark Mode**

ในเวอร์ชันแรกจะพัฒนาด้วย **Mock Data ล้วน** ที่ออกแบบโครงสร้าง JSON ให้ตรงตามสเปกจริงของ **OpenWeatherMap API 2.5** (`/data/2.5/weather` และ `/data/2.5/forecast`) และ **SerpApi Google News API** (`engine=google_news`) พร้อมตั้งค่า `.env.example` และ `server.proxy` ใน `vite.config.js` เตรียมไว้ เพื่อให้สามารถสลับเป็น **Live API** ได้ทันทีเมื่อนำ API Key มาใส่ในภายหลังโดยไม่ต้องแก้โค้ดส่วน UI

พร้อมจัดทำระบบ **Git Repository** ตามโจทย์อย่างเคร่งครัด ได้แก่ **Git Conventional Commits** ทุก Commit, แบ่งสายงานเป็น **`main` / `dev` / `feature/*`** และ Push ทุก Branch ขึ้นไปยัง `https://github.com/best2005-droid/daily-weather-news.git`

---

## User Review Required

> [!IMPORTANT]
> **ข้อตกลงสำคัญในการดำเนินการ:**
> 1. **การ Push ขึ้น GitHub (`best2005-droid/daily-weather-news`):** ตรวจสอบแล้วว่า Repo ปลายทางถูกสร้างไว้แล้วและยังว่างอยู่ (`empty`) เครื่องตั้งค่า `credential.helper=manager` ไว้แล้ว หากในจังหวะ `git push` Windows แสดงหน้าต่าง GitHub Sign-in ผู้ใช้กดยืนยันล็อกอิน 1 ครั้ง
> 2. **การคงชื่อ `feature/*` Branch ไว้บน GitHub:** จะ Merge ด้วยคำสั่ง `git merge --no-ff` และ **ไม่ลบ Branch `feature/*`** เพื่อให้หน้า GitHub แสดงรายการ Branch ครบทั้ง `main`, `dev`, และ `feature/*` รวมถึงกราฟประวัติการแตกสายงานชัดเจนตามโจทย์
> 3. **ข้อมูล Mock กับการสลับไปใช้ API จริง:** ข้อมูลตั้งต้นจะทำงานในโหมด `VITE_USE_MOCK=true` พร้อมป้ายสถานะบน Header เมื่อได้ API Key ในอนาคต แค่สร้างไฟล์ `.env` ใส่ `VITE_OPENWEATHER_API_KEY`, `VITE_SERPAPI_KEY` และตั้ง `VITE_USE_MOCK=false` ก็จะเปลี่ยนไปยิง Live API ผ่าน Vite Proxy (แก้ปัญหา CORS ของ SerpApi) ทันที

---

## Architecture & Git Workflow Overview

### แผนผัง Git Branching Strategy (`main` / `dev` / `feature/*`)

```mermaid
flowchart LR
    M0["main: chore: init vite react-js project"] --> D0["dev (แตกจาก main)"]
    D0 --> F1["feature/layout-theme"]
    F1 -->|"merge --no-ff"| D1["dev"]
    D1 --> F2["feature/weather-dashboard"]
    F2 -->|"merge --no-ff"| D2["dev"]
    D2 --> F3["feature/news-feed"]
    F3 -->|"merge --no-ff"| D3["dev"]
    D3 --> F4["feature/bookmarks-and-favorites"]
    F4 -->|"merge --no-ff"| D4["dev"]
    D4 --> D5["dev: docs: add README"]
    D5 -->|"merge --no-ff"| M1["main: chore: release v1.0.0"]
```

### โครงสร้างหน้าจอ Modern Editorial Bento (Light & Dark Mode)

```mermaid
flowchart TD
    Header["Sticky Editorial Header (ชื่อเว็บ • วันที่ไทย • ป้ายโหมด Mock/Live • สลับ Light/Dark Mode)"]
    Header --> WeatherSec["โซนสภาพอากาศรายวัน (Weather Bento Grid)"]
    WeatherSec --> SearchFav["ช่องค้นหาเมือง + แถบเมืองโปรด (Favorite Cities Chips - localStorage)"]
    SearchFav --> Row1["แถวบน: การ์ดอากาศปัจจุบัน (Hero Card + ปุ่มดาวเมืองโปรด) | การ์ดค่าชี้วัด 4 ช่อง (ความชื้น, ลม, ทัศนวิสัย, ความกดอากาศ)"]
    Row1 --> Row2["แถวล่าง: พยากรณ์รายชั่วโมง (ทุก 3 ชม. เลื่อนแนวนอน) | พยากรณ์ล่วงหน้า 5 วัน (แถบอุณหภูมิ Min-Max)"]
    Row2 --> NewsSec["โซนข่าวรายวัน (Editorial News Feed)"]
    NewsSec --> NewsBar["แถบหมวดหมู่ข่าว (ทั้งหมด, เทคโนโลยี, ธุรกิจ, กีฬา, บันเทิง, สุขภาพ, ต่างประเทศ) + แท็บข่าวที่บันทึก (Bookmarks) + ช่องค้นหาข่าว"]
    NewsBar --> NewsBody["การ์ดข่าวเด่น (Featured Hero Card) + กริดข่าวรายวัน (พร้อมข่าวที่เกี่ยวข้อง stories และปุ่มบันทึก Bookmark)"]
```

---

## Proposed Changes

งานทั้งหมดจะถูกดำเนินการในโฟลเดอร์ [News](file:///d:/Work/งาน/News) แบ่งเป็น 6 เฟสตามลำดับ Git Branch ดังนี้:

---

### Phase 1: Project Setup & Base Config (`main` → `dev`)
**Commit บน `main`:** `chore: init vite react-js project with tailwind and api proxy`

#### [NEW] โครงสร้างเริ่มต้น Vite (React + JavaScript) และ Dependencies
- เนื่องจากในโฟลเดอร์ [News](file:///d:/Work/งาน/News) มีไฟล์ [AGENTS.md](file:///d:/Work/งาน/News/AGENTS.md) และ [implementation_plan.md](file:///d:/Work/งาน/News/implementation_plan.md) อยู่แล้ว ให้สร้างเทมเพลต Vite ด้วย `npm.cmd create vite@latest _vite_tmp -- --template react` แล้วคัดลอกไฟล์จาก `_vite_tmp` เข้ามายังโฟลเดอร์ราก จากนั้นลบ `_vite_tmp` ออก เพื่อไม่ให้ไฟล์กฎและแผนงานที่มีอยู่สูญหายหรือถูกเขียนทับ
- ติดตั้ง `tailwindcss`, `@tailwindcss/vite`, และ `lucide-react` ด้วย `npm.cmd install`
- ใช้ `git init -b main` (หลีกเลี่ยงค่า default ของเครื่องที่เป็น `master`)

#### [MODIFY] `vite.config.js`
- เพิ่มปลั๊กอิน `@tailwindcss/vite`
- ตั้งค่า `server.proxy` ล่วงหน้าสำหรับป้องกัน CORS เมื่อสลับเป็น Live API:
  - `/api/serpapi` → `https://serpapi.com`
  - `/api/weather` → `https://api.openweathermap.org`

#### [NEW] `.env.example` & [MODIFY] `.gitignore`
- ตรวจสอบและเพิ่ม `.env` และ `.env.local` ใน `.gitignore`
- สร้าง `.env.example` ระบุตัวแปร `VITE_USE_MOCK=true`, `VITE_OPENWEATHER_API_KEY=`, `VITE_SERPAPI_KEY=`

#### [MODIFY] `index.html` & `src/index.css`
- ตั้งค่า `<html lang="th">` และโหลดฟอนต์ `IBM Plex Sans Thai` + `Plus Jakarta Sans` จาก Google Fonts
- ตั้งค่า Tailwind CSS v4 (`@import "tailwindcss";`) พร้อม `@custom-variant dark (&:where(.dark, .dark *));` และกำหนด Theme Tokens สำหรับสไตล์ **Modern Editorial Bento** (พื้นหลังโทนกระดาษอุ่น `#F7F6F2` ใน Light Mode และโทน Obsidian `#0E1116` ใน Dark Mode)

---

### Phase 2: Editorial Layout & Theme System (`feature/layout-theme`)
**แตกจาก:** `dev` | **Commit:** `feat(layout): add editorial header, bento layout shell, and light-dark theme toggle`

#### [NEW] `src/hooks/useLocalStorage.js`
- Custom hook สำหรับอ่าน/เขียนข้อมูลลง `localStorage` อย่างปลอดภัย (รองรับกรณี JSON เสียหายหรือถูกปิดสิทธิ์)

#### [NEW] `src/hooks/useTheme.js`
- จัดการสถานะธีม `light` / `dark` บันทึกลง `localStorage` (`dwn_theme`) และอัปเดตคลาส `.dark` บน `document.documentElement`

#### [NEW] `src/components/Header.jsx` & `src/components/Footer.jsx`
- **Header:** โลโก้ editorial, วันที่ภาษาไทยปัจจุบัน, ป้ายแสดงสถานะโหมดข้อมูล (`Mock Mode` / `Live API`), ปุ่มสลับ Light/Dark Mode
- **Footer:** เครดิตแหล่งข้อมูล (OpenWeatherMap & SerpApi Google News) และคำแนะนำสั้นๆ เรื่องโหมด Mock Data

#### [MODIFY] `src/App.jsx`
- ขึ้นโครง Layout หลักของหน้าเว็บ (Header → Main Bento Container → Footer)

**ปิดงาน Phase 2:** Merge `--no-ff` เข้า `dev` (`chore: merge feature/layout-theme into dev`)

---

### Phase 3: Daily Weather Full Dashboard (`feature/weather-dashboard`)
**แตกจาก:** `dev` | **Commits:**
1. `feat(weather): add openweathermap-compatible mock data and weather service`
2. `feat(weather): build current weather, hourly, and 5-day forecast bento components`

#### [NEW] `src/data/mockWeatherData.js`
- ชุดข้อมูล Mock สภาพอากาศที่ยึด Field จริงของ OpenWeatherMap 2.5 (`current`: `name`, `dt`, `sys`, `main`, `weather`, `wind`, `visibility` และ `forecast`: `city`, `list` ทุก 3 ชั่วโมง ครอบคลุม 5 วัน พร้อมค่า `pop` โอกาสเกิดฝน)
- เตรียมข้อมูลครบ 6 เมืองหลักที่ค้นหาได้ทั้งภาษาไทยและอังกฤษ: **กรุงเทพมหานคร (Bangkok)**, **เชียงใหม่ (Chiang Mai)**, **ภูเก็ต (Phuket)**, **ขอนแก่น (Khon Kaen)**, **โตเกียว (Tokyo)**, และ **ลอนดอน (London)**

#### [NEW] `src/services/weatherService.js` & `src/hooks/useWeather.js`
- `fetchWeatherByCity(city)`: หาก `VITE_USE_MOCK !== 'false'` หรือไม่มี `VITE_OPENWEATHER_API_KEY` จะดึงจาก Mock Data (จำลอง Delay สั้นๆ เพื่อแสดง Skeleton Loading) และหากเปิด Live Mode จะยิง `/api/weather/data/2.5/weather` + `/api/weather/data/2.5/forecast` (`units=metric&lang=th`)
- ฟังก์ชันแปลง `list` ของ OpenWeatherMap เป็น **พยากรณ์รายชั่วโมง (8 ช่วงเวลาถัดไป)** และ **พยากรณ์รายวัน 5 วัน (คำนวณ Temp Min/Max และโอกาสเกิดฝนสูงสุดของแต่ละวัน)**
- จัดการ Error State ชัดเจนเมื่อพิมพ์ชื่อเมืองที่ไม่พบ พร้อมปุ่มเมืองแนะนำให้กดเลือกกลับได้ทันที

#### [NEW] Weather Bento Components (`src/components/weather/`)
- `WeatherIcon.jsx`: แสดงไอคอนสภาพอากาศจาก Lucide React ตามรหัส OpenWeatherMap icon code (`01d`–`50n`) พร้อมสีสันสื่ออารมณ์อากาศ
- `CitySearchBar.jsx`: ช่องค้นหาเมืองพร้อมปุ่มเลือกเมืองด่วนและปุ่มรีเฟรช
- `CurrentWeatherCard.jsx`: การ์ด Hero แสดงอุณหภูมิปัจจุบัน, อุณหภูมิที่รู้สึกจริง (`feels_like`), สภาพอากาศภาษาไทย, Min/Max, เวลาพระอาทิตย์ขึ้น-ตก (`sunrise`/`sunset`), และปุ่มดาวบันทึกเมืองโปรด
- `WeatherMetricsCard.jsx`: การ์ดย่อย 4 ช่อง (ความชื้น `%`, ความเร็วลม `กม./ชม.`, ทัศนวิสัย `กม.`, ความกดอากาศ `hPa`)
- `HourlyForecastCard.jsx`: แถบพยากรณ์รายชั่วโมงแบบเลื่อนแนวนอน แสดงเวลา, ไอคอน, อุณหภูมิ, และ `%` โอกาสฝนตก
- `DailyForecastCard.jsx`: รายการพยากรณ์ล่วงหน้า 5 วัน พร้อมแถบไล่สีอุณหภูมิ Min–Max และป้ายโอกาสฝนตก
- `WeatherSection.jsx`: รวม Bento Grid ของสภาพอากาศ พร้อม Skeleton Loader และ Error Card

**ปิดงาน Phase 3:** Merge `--no-ff` เข้า `dev` (`chore: merge feature/weather-dashboard into dev`)

---

### Phase 4: Daily News Editorial Feed (`feature/news-feed`)
**แตกจาก:** `dev` | **Commits:**
1. `feat(news): add serpapi google-news-compatible mock data and news service`
2. `feat(news): build daily news bento feed with category tabs and search`

#### [NEW] `src/data/mockNewsData.js` & `src/utils/newsCoverGenerator.js`
- ชุดข้อมูลข่าวรายวันภาษาไทย + ข่าวต่างประเทศจำนวน 18 ข่าว ในโครงสร้างจริงของ **SerpApi Google News** (`news_results` ที่มี `position`, `title`, `link`, `source: { name, icon }`, `date`, `published_at`, `thumbnail`, `snippet`, `category` และ `stories` สำหรับข่าวที่เกี่ยวข้อง)
- ครอบคลุม 6 หมวดหมู่: **เทคโนโลยี**, **ธุรกิจ & เศรษฐกิจ**, **กีฬา**, **บันเทิง**, **สุขภาพ**, และ **ต่างประเทศ**
- สร้างตัวช่วยสร้างภาพปก SVG Editorial ประจำหมวด (และใช้เป็น Fallback อัตโนมัติเมื่อภาพ `thumbnail` จาก Live API โหลดไม่ขึ้น) ทำให้ภาพปกทุกการ์ดสวยคมชัดและไม่มีวันแสดงไอคอนรูปแตก

#### [NEW] `src/services/newsService.js` & `src/hooks/useNews.js`
- `fetchDailyNews({ category, query })`: รองรับทั้ง Mock Mode และการยิง Live API ผ่าน `/api/serpapi/search.json?engine=google_news&gl=th&hl=th`
- มี Normalizer (`normalizeNewsResults`) รองรับทั้งโครงสร้างข่าวเดี่ยวและข่าวแบบกลุ่ม (`highlight` + `stories`) ของ SerpApi

#### [NEW] News Bento Components (`src/components/news/`)
- `NewsCategoryTabs.jsx`: แถบปุ่มกรองหมวดหมู่ข่าว + ปุ่มแท็บ "ที่บันทึกไว้" พร้อมตัวเลขจำนวน + ช่องค้นหาข่าวตามคำสำคัญ
- `NewsHeroCard.jsx`: การ์ดข่าวเด่นประจำวันขนาดใหญ่สไตล์ Editorial (ภาพปก + สำนักข่าว + เวลา + พาดหัว + เนื้อหาสรุป + รายการข่าวที่เกี่ยวข้อง + ปุ่ม Bookmark + ปุ่มเปิดอ่านข่าวต้นฉบับ)
- `NewsCard.jsx`: การ์ดข่าวรายวันในกริด Responsive พร้อมปุ่ม Bookmark และ Fallback รูปภาพ
- `NewsSection.jsx`: รวมส่วนข่าวทั้งหมด พร้อม Loading Skeleton, Empty State และ Error Retry

**ปิดงาน Phase 4:** Merge `--no-ff` เข้า `dev` (`chore: merge feature/news-feed into dev`)

---

### Phase 5: Favorite Cities, News Bookmarks & UI Polish (`feature/bookmarks-and-favorites`)
**แตกจาก:** `dev` | **Commits:**
1. `feat(favorites): add favorite cities bar with localStorage persistence`
2. `feat(bookmarks): add news bookmarking and saved articles filter`
3. `style(ui): polish responsive bento grid and dark mode contrast`

#### [NEW] `src/components/weather/FavoriteCitiesBar.jsx`
- แถบชิปเมืองโปรดที่ดึงจาก `localStorage` (`dwn_favorite_cities`) กดสลับดูอากาศได้ทันที หรือกดลบออกจากรายการโปรดได้ (เริ่มต้นปักหมุดไว้ให้ 3 เมือง: กรุงเทพมหานคร, เชียงใหม่, ภูเก็ต)

#### [MODIFY] News Bookmarking & Toast Feedback (`src/hooks/useNews.js`, `src/components/news/NewsSection.jsx`, `src/App.jsx`)
- กดปุ่ม Bookmark ที่ข่าวใดก็ได้เพื่อบันทึก/ยกเลิกการบันทึกลง `localStorage` (`dwn_bookmarked_news`)
- กดสลับมาดูแท็บ **"ที่บันทึกไว้"** เพื่ออ่านข่าวโปรดทั้งหมด หรือลบออกทีละข่าว พร้อมแสดง Toast แจ้งเตือนเล็กๆ มุมขวาล่างเมื่อบันทึก/ลบเมืองโปรดหรือข่าวโปรด

**ปิดงาน Phase 5:** Merge `--no-ff` เข้า `dev` (`chore: merge feature/bookmarks-and-favorites into dev`)

---

### Phase 6: Documentation, Release Merge & Push (`dev` → `main` → GitHub)
**Commit บน `dev`:** `docs: add README with setup and live api switch instructions`  
**Merge เข้า `main`:** `chore: release v1.0.0 daily weather and news dashboard`

#### [NEW] `README.md`
- อธิบายภาพรวมโปรเจกต์, ฟีเจอร์ทั้งหมด, Tech Stack, วิธีติดตั้งและรันโปรเจกต์, วิธีสลับจาก Mock Data เป็น Live API (OpenWeatherMap + SerpApi) ผ่านไฟล์ `.env`, รวมถึงโครงสร้าง Git Branch (`main` / `dev` / `feature/*`) และ Conventional Commits ที่ใช้

#### Git Remote & Push All Branches
- เชื่อม `origin` → `https://github.com/best2005-droid/daily-weather-news.git`
- รัน `git push -u origin --all` เพื่อส่งครบทั้ง `main`, `dev`, และ `feature/*` ทั้ง 4 Branch ขึ้น GitHub

---

## Verification Plan

### Automated Verification
1. **Lint Check:** รัน `npm.cmd run lint` — ต้องผ่านโดยไม่มี Error (`0 errors`)
2. **Production Build:** รัน `npm.cmd run build` — Vite ต้อง Build ไฟล์ลง `dist/` สำเร็จโดยไม่มี Warning/Error ร้ายแรง
3. **Git History & Branch Check:**
   - รัน `git branch -a` — ยืนยันว่ามี `main`, `dev`, `feature/layout-theme`, `feature/weather-dashboard`, `feature/news-feed`, `feature/bookmarks-and-favorites`
   - รัน `git log --graph --oneline --all` — ยืนยันว่าทุก Commit ใช้รูปแบบ **Git Conventional** (`chore:`, `feat(...):`, `style(...):`, `docs:`) และเห็นเส้นกราฟการ Merge `--no-ff` ชัดเจน
   - รัน `git ls-remote origin` — ยืนยันว่าทุก Branch ถูก Push ขึ้น GitHub เรียบร้อยแล้ว

### Manual & Browser Verification
เปิด Dev Server (`npm.cmd run dev` ที่ `http://localhost:5173`) และตรวจสอบด้วย Browser จริงในทั้ง 2 โหมด (**Light / Dark**) และ 2 ขนาดหน้าจอ (**Desktop `1440px` / Mobile `390px`**):
1. **Weather Flow:** ตรวจสอบอากาศเริ่มต้น (กรุงเทพมหานคร) → ค้นหาเปลี่ยนเมืองเป็น "เชียงใหม่" และ "โตเกียว" → กดติดดาวเมืองโปรด → Refresh หน้าเว็บเพื่อยืนยันว่าเมืองโปรดยังอยู่ใน `localStorage` → ลองค้นหาชื่อเมืองที่ไม่มีอยู่เพื่อเช็กหน้า Error State
2. **News Flow:** ตรวจสอบข่าวเด่นและกริดข่าวรายวัน → กดสลับหมวดหมู่ (เช่น เทคโนโลยี, กีฬา) → พิมพ์ค้นหาคำสำคัญ → กด Bookmark ข่าว 2 ชิ้น → สลับไปแท็บ "ที่บันทึกไว้" → Refresh หน้าเว็บเพื่อยืนยันว่า Bookmark ยังคงอยู่
3. **Theme & Console:** กดสลับ Light / Dark Mode → Refresh เพื่อเช็กการจำค่า → ยืนยันว่าไม่มี Console Error และไม่มีรูปภาพแตก
4. **GitHub UI Verification (สำหรับผู้ใช้):** เปิดดูที่ `https://github.com/best2005-droid/daily-weather-news` เพื่อดูเมนู Branch Dropdown และหน้า Commits ว่าครบสมบูรณ์ตามโจทย์
