# Project Rules: Daily Weather & News (`daily-weather-news`)

กฎเกณฑ์มาตรฐานสำหรับ Agent และนักพัฒนาที่ทำงานในโปรเจกต์ **Daily Weather & News** เพื่อควบคุมเทคโนโลยี โครงสร้างข้อมูล UI/UX และวินัย Git Workflow ให้ตรงตามข้อกำหนดทุกครั้ง

---

## 1. ขอบเขตโปรเจกต์และเทคโนโลยีหลัก (Project Scope & Tech Stack)

- พัฒนาเว็บแอปพลิเคชันแสดง **สภาพอากาศรายวัน + ข่าวรายวัน (Full Dashboard)**
- ใช้ **Vite + React + JavaScript** เท่านั้น (**ห้ามใช้ TypeScript**)
- ใช้ **Tailwind CSS v4 (`@tailwindcss/vite`)** และ **Lucide React Icons (`lucide-react`)** สำหรับ Styling และไอคอน
- ยึดโครงสร้างโค้ดแบบแยกหน้าที่ชัดเจน:
  - `src/services/` — Layer สำหรับเชื่อมต่อ **Live API** (`apiConfig.js`, `weatherService.js`, `newsService.js`)
  - `src/hooks/` — Custom Hooks (`useLocalStorage`, `useTheme`, `useWeather`, `useNews`)
  - `src/components/` — แยกโฟลเดอร์ `weather/` และ `news/`
  - `src/utils/` — ฟังก์ชันช่วยเหลือ เช่น ตัวสร้างภาพปก SVG Editorial Fallback และตัวช่วยจัดรูปแบบข้อมูล
  - `tests/e2e/` — ชุดทดสอบ Playwright (`playwright-core`) ที่จำลอง Network Response ระหว่างเทสต์เพื่อไม่ให้เปลืองโควตา API จริง

---

## 2. สถาปัตยกรรมข้อมูลและ Live API (API & Data Architecture)

- **ใช้ Live API จริงเป็นหลัก (ไม่มีโหมด Mock Data ในตัวแอป):**
  - ดึงข้อมูลสภาพอากาศจาก **OpenWeatherMap API 2.5** (`/data/2.5/weather` และ `/data/2.5/forecast` โดยใช้ `units=metric&lang=th`)
  - ดึงข้อมูลข่าวรายวันจาก **SerpApi Google News API** (`engine=google_news&gl=th&hl=th` รองรับหน้าแรกเริ่มต้น + `menu_links` `topic_token` สำหรับหมวดหมู่ และ `q` สำหรับค้นหา โดยห้ามส่ง `q` พร้อม `topic_token`)
- **การแก้ปัญหา CORS ผ่าน Vite Proxy:**
  - ส่งคำขอผ่าน **Vite Proxy** ทั้งในโหมดพัฒนา (`server.proxy`) และโหมดพรีวิว (`preview.proxy`) เสมอ:
    - `/api/weather` → `https://api.openweathermap.org`
    - `/api/serpapi` → `https://serpapi.com`
  - ห้ามยิง Request ข้าม Origin ไปยัง `serpapi.com` หรือ `api.openweathermap.org` จากฝั่ง Browser โดยตรง
- **การจัดการ API Key และความปลอดภัย:**
  - ใช้ตัวแปรสภาพแวดล้อมเพียง 2 ตัวใน `.env`: `VITE_OPENWEATHER_API_KEY` และ `VITE_SERPAPI_KEY` (ไม่มี `VITE_USE_MOCK`)
  - **ห้าม Commit** ไฟล์ `.env` หรือ `.env.local` ขึ้น Git เด็ดขาด ต้องอยู่ใน `.gitignore` เสมอ
  - คงไฟล์ `.env.example` ให้มี `VITE_OPENWEATHER_API_KEY=` และ `VITE_SERPAPI_KEY=` โดยเว้นค่า Key ว่างไว้
- **การประหยัดโควตาและสถานะหน้าจอ:**
  - แคชผลลัพธ์ของ API ไว้ใน Session/Memory ชั่วคราว (พร้อมปุ่มรีเฟรชข้อมูลด้วยตนเอง) เพื่อลดการยิงซ้ำระหว่างเปลี่ยนแท็บหรือทดสอบ UI
  - ทุกส่วนที่ดึงข้อมูลต้องรองรับครบทั้ง 4 สถานะ: **Loading (Skeleton)**, **Empty State**, **Missing API Key State** (แจ้งแนะนำให้ตั้งค่า `.env` ชัดเจน), และ **Error State** (พร้อมปุ่มลองใหม่หรือทางเลือกกลับ)
  - การ์ดข่าวต้องมีภาพปก SVG Editorial Fallback อัตโนมัติกรณีไม่มี `thumbnail` หรือโหลดรูปไม่สำเร็จ ห้ามปล่อยให้แสดงไอคอนรูปแตก

---

## 3. แนวทาง UI / UX และการเก็บข้อมูลฝั่งผู้ใช้ (UI / UX & Persistence)

- **ภาษาและข้อมูลตั้งต้น:** ใช้ภาษาไทยเป็นหลัก (`<html lang="th">`) เมืองเริ่มต้นคือ **กรุงเทพมหานคร (Bangkok)** + ข่าวไทย และรองรับการค้นหาเมือง/ข่าวต่างประเทศเพิ่มเติม
- **สไตล์ Modern Editorial Bento:**
  - **Light Mode:** พื้นหลังโทนกระดาษอุ่น `#F7F6F2` และการ์ดสีขาว `#FFFFFF`
  - **Dark Mode:** พื้นหลังโทน Obsidian `#0E1116` และการ์ด `#161B22`
  - สลับธีมผ่านคลาส `.dark` บน `<html>` ด้วย `@custom-variant dark (&:where(.dark, .dark *));`
- **ฟอนต์หลัก:** `IBM Plex Sans Thai` คู่กับ `Plus Jakarta Sans`
- **การบันทึกข้อมูลลง `localStorage`:**
  - อ่าน/เขียนผ่าน `src/hooks/useLocalStorage.js` ที่ดัก `try/catch` (รวมถึงการเข้าถึง `window.localStorage`) เสมอ
  - คีย์มาตรฐานที่ใช้:
    - `dwn_theme` — ธีมที่เลือก (`light` / `dark`)
    - `dwn_favorite_cities` — รายการเมืองโปรด
    - `dwn_bookmarked_news` — รายการข่าวที่บันทึกไว้

---

## 4. กติกา Git Workflow & Conventional Commits (Strict)

- **Remote Repository:** `https://github.com/best2005-droid/daily-weather-news.git`
- **โครงสร้าง Branch:**
  - `main`: เก็บเฉพาะโค้ดเวอร์ชันเสถียรที่ทดสอบและตรวจผ่านแล้วเท่านั้น
  - `dev`: Branch หลักสำหรับรวมและทดสอบทุกฟีเจอร์ร่วมกัน
  - `feature/*`: แตกออกจาก `dev` เสมอสำหรับพัฒนาทีละส่วนงาน
- **ข้อบังคับการ Commit & Merge:**
  - ต้องตั้งต้น Repo ด้วย `git init -b main` (เนื่องจากค่าตั้งต้นของเครื่องเป็น `master`)
  - **ห้าม Commit ฟีเจอร์ลง `main` โดยตรง**
  - เมื่อรวม `feature/*` เข้า `dev` ให้ใช้ `git merge --no-ff` เสมอ และ **ห้ามลบ Branch `feature/*`** เพื่อให้ประวัติสายงานแสดงครบทุก Branch เมื่อ Push (`git push -u origin --all`)
  - เมื่อปล่อยเวอร์ชันจาก `dev` เข้า `main` ให้ใช้ `git merge --squash dev` แล้ว Commit เป็นข้อความ Conventional Commit เดียวที่ชัดเจน (1 Release = 1 Commit สะอาดๆ บน `main` ขณะที่ประวัติย่อยยังอยู่ครบใน `dev` และ `feature/*`)
- **มาตรฐานข้อความ Commit (Conventional Commits):**
  - รูปแบบ: `<type>(<scope>): <description>` (ใช้ภาษาอังกฤษตัวพิมพ์เล็ก ไม่มีจุดปิดท้าย)
  - ประเภทที่อนุญาต: `feat`, `fix`, `chore`, `style`, `refactor`, `docs`
  - ตัวอย่าง: `feat(api): add openweathermap and serpapi live services`, `feat(weather): add 5-day forecast bento card`, `docs: add README with setup guide`

---

## 5. เครื่องมือบน Windows และการตรวจสอบก่อนส่งงาน (Windows Tooling & Verification)

- **สภาพแวดล้อม Node.js:** แนะนำ **Node.js `^20.19.0` หรือ `>=22.12.0`** เพื่อให้แพ็กเกจ native ของ Vite 8 (`@rolldown/binding-win32-x64-msvc`) ทำงานได้สมบูรณ์
- **คำสั่ง Node/NPM บน PowerShell:** ให้เรียกใช้ `npm.cmd` และ `npx.cmd` แทน `npm` / `npx` เพื่อหลีกเลี่ยงปัญหา PowerShell ExecutionPolicy บล็อกไฟล์ `.ps1`
- **การตรวจสอบก่อน Merge เข้า `main`:**
  - ต้องรัน `npm.cmd run lint` ผ่านโดยไม่มี Error (`0 errors`)
  - ต้องรัน `npm.cmd run build` สำเร็จสมบูรณ์
  - ตรวจสอบหน้าเว็บจริงบน Browser ทั้งโหมด Light/Dark และหน้าจอ Desktop/Mobile โดยไม่มี Console Error
  - การรันชุดทดสอบ `tests/e2e` ให้ใช้การ Intercept/Stub Network ของ `/api/weather` และ `/api/serpapi` ในชั้น Playwright เพื่อไม่ให้สิ้นเปลืองโควตา API จริง
