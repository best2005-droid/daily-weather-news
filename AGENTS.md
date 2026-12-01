# Project Rules: Daily Weather & News (`daily-weather-news`)

กฎเกณฑ์มาตรฐานสำหรับ Agent และนักพัฒนาที่ทำงานในโปรเจกต์ **Daily Weather & News** เพื่อควบคุมเทคโนโลยี โครงสร้างข้อมูล UI/UX และวินัย Git Workflow ให้ตรงตามข้อกำหนดทุกครั้ง

---

## 1. ขอบเขตโปรเจกต์และเทคโนโลยีหลัก (Project Scope & Tech Stack)

- พัฒนาเว็บแอปพลิเคชันแสดง **สภาพอากาศรายวัน + ข่าวรายวัน (Full Dashboard)**
- ใช้ **Vite + React + JavaScript** เท่านั้น (**ห้ามใช้ TypeScript**)
- ใช้ **Tailwind CSS v4 (`@tailwindcss/vite`)** และ **Lucide React Icons (`lucide-react`)** สำหรับ Styling และไอคอน
- ยึดโครงสร้างโค้ดแบบแยกหน้าที่ชัดเจน:
  - `src/data/` — ชุดข้อมูล Mock ที่ตรงสเปก API จริง
  - `src/services/` — Layer สำหรับดึงข้อมูล (สลับ Mock / Live API ได้จากจุดเดียว)
  - `src/hooks/` — Custom Hooks (`useLocalStorage`, `useTheme`, `useWeather`, `useNews`)
  - `src/components/` — แยกโฟลเดอร์ `weather/` และ `news/`
  - `src/utils/` — ฟังก์ชันช่วยเหลือ เช่น ตัวสร้างภาพปก SVG Fallback

---

## 2. สถาปัตยกรรมข้อมูลและ API (API & Data Architecture)

- **โหมดเริ่มต้นเป็น Mock Data (`VITE_USE_MOCK !== 'false'`):**
  - ข้อมูล Mock สภาพอากาศต้องตรงโครงสร้างจริงของ **OpenWeatherMap API 2.5** (`/data/2.5/weather` และ `/data/2.5/forecast`)
  - ข้อมูล Mock ข่าวรายวันต้องตรงโครงสร้างจริงของ **SerpApi Google News API** (`engine=google_news` ที่มี `news_results` และ `stories`)
- **การรองรับ Live API และแก้ปัญหา CORS:**
  - ในโหมด Live API ให้ส่งคำขอผ่าน **Vite `server.proxy`** เสมอ (`/api/weather` → `https://api.openweathermap.org`, `/api/serpapi` → `https://serpapi.com`) ห้ามยิงตรงข้าม Origin จากฝั่ง Browser
- **ความปลอดภัยของ API Key:**
  - **ห้าม Commit** ไฟล์ `.env` หรือ `.env.local` ขึ้น Git เด็ดขาด ต้องอยู่ใน `.gitignore` เสมอ
  - คงไฟล์ `.env.example` ให้มีรายชื่อตัวแปรครบถ้วน (`VITE_USE_MOCK`, `VITE_OPENWEATHER_API_KEY`, `VITE_SERPAPI_KEY`) โดยเว้นค่า Key ว่างไว้
- **สถานะหน้าจอและความทนทานของข้อมูล:**
  - ทุกส่วนที่ดึงข้อมูลต้องรองรับครบทั้ง 3 สถานะ: **Loading (Skeleton)**, **Empty State**, และ **Error State** (พร้อมปุ่มลองใหม่หรือทางเลือกกลับ)
  - การ์ดข่าวต้องมีภาพปก SVG Editorial Fallback อัตโนมัติกรณีรูป `thumbnail` โหลดไม่สำเร็จ ห้ามปล่อยให้แสดงไอคอนรูปแตก

---

## 3. แนวทาง UI / UX และการเก็บข้อมูลฝั่งผู้ใช้ (UI / UX & Persistence)

- **ภาษาและข้อมูลตั้งต้น:** ใช้ภาษาไทยเป็นหลัก (`<html lang="th">`) เมืองเริ่มต้นคือ **กรุงเทพมหานคร (Bangkok)** + ข่าวไทย และรองรับการค้นหาเมือง/ข่าวต่างประเทศเพิ่มเติม
- **สไตล์ Modern Editorial Bento:**
  - **Light Mode:** พื้นหลังโทนกระดาษอุ่น `#F7F6F2` และการ์ดสีขาว `#FFFFFF`
  - **Dark Mode:** พื้นหลังโทน Obsidian `#0E1116` และการ์ด `#161B22`
  - สลับธีมผ่านคลาส `.dark` บน `<html>` ด้วย `@custom-variant dark (&:where(.dark, .dark *));`
- **ฟอนต์หลัก:** `IBM Plex Sans Thai` คู่กับ `Plus Jakarta Sans`
- **การบันทึกข้อมูลลง `localStorage`:**
  - อ่าน/เขียนผ่าน `src/hooks/useLocalStorage.js` ที่ดัก `try/catch` เสมอ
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
  - เมื่อรวม `feature/*` เข้า `dev` และ `dev` เข้า `main` ให้ใช้ `git merge --no-ff` เสมอ และ **ห้ามลบ Branch `feature/*`** เพื่อให้ประวัติสายงานแสดงครบทุก Branch เมื่อ Push (`git push -u origin --all`)
- **มาตรฐานข้อความ Commit (Conventional Commits):**
  - รูปแบบ: `<type>(<scope>): <description>` (ใช้ภาษาอังกฤษตัวพิมพ์เล็ก ไม่มีจุดปิดท้าย)
  - ประเภทที่อนุญาต: `feat`, `fix`, `chore`, `style`, `refactor`, `docs`
  - ตัวอย่าง: `feat(weather): add 5-day forecast bento card`, `fix(news): handle missing thumbnail fallback`, `docs: add README with setup guide`

---

## 5. เครื่องมือบน Windows และการตรวจสอบก่อนส่งงาน (Windows Tooling & Verification)

- **คำสั่ง Node/NPM บน PowerShell:** ให้เรียกใช้ `npm.cmd` และ `npx.cmd` แทน `npm` / `npx` เพื่อหลีกเลี่ยงปัญหา PowerShell ExecutionPolicy บล็อกไฟล์ `.ps1`
- **การสร้างโปรเจกต์ Vite ในโฟลเดอร์ที่มีไฟล์อยู่แล้ว:** หากโฟลเดอร์งานมี `AGENTS.md` หรือ `implementation_plan.md` อยู่แล้ว ให้สร้างเทมเพลต Vite ลงในโฟลเดอร์ชั่วคราว (เช่น `_vite_tmp`) แล้วคัดลอกไฟล์เข้ามาเพื่อป้องกันการเขียนทับหรือลบไฟล์เดิม
- **การตรวจสอบก่อน Merge เข้า `main`:**
  - ต้องรัน `npm.cmd run lint` ผ่านโดยไม่มี Error (`0 errors`)
  - ต้องรัน `npm.cmd run build` สำเร็จสมบูรณ์
  - ตรวจสอบหน้าเว็บจริงบน Browser ทั้งโหมด Light/Dark และหน้าจอ Desktop/Mobile โดยไม่มี Console Error
