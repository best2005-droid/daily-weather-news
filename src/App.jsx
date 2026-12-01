import { CheckCircle2, CloudSun, Compass, KeyRound, Newspaper, Sparkles } from 'lucide-react'
import Footer from './components/Footer'
import Header from './components/Header'
import { useTheme } from './hooks/useTheme'
import { getApiKeyStatus } from './services/apiConfig'

export default function App() {
  const { isDark, toggleTheme } = useTheme()
  const apiStatus = getApiKeyStatus()

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#14171A] dark:bg-[#0E1116] dark:text-[#F0F6FC] transition-colors duration-200">
      <Header
        isDark={isDark}
        onToggleTheme={toggleTheme}
        apiStatus={apiStatus}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          <section
            aria-label="ภาพรวมแดชบอร์ด"
            className="min-w-0 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-12 dark:border-[#262C36] dark:bg-[#161B22]"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Editorial Bento Workspace</span>
                </div>
                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                  กรุงเทพมหานคร (Bangkok) และข่าวเด่นประจำวัน
                </h2>
                <p className="text-sm text-[#5B6168] dark:text-[#8B949E]">
                  โครงร่างแดชบอร์ดสภาพอากาศและข่าวสารรายวันในสไตล์ Modern Editorial Bento พร้อมเชื่อมต่อ Live API และระบบสลับธีม Light / Dark Mode
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-3.5 py-2 text-xs font-medium text-[#5B6168] sm:self-center dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#8B949E]">
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isDark ? 'Dark Obsidian Theme' : 'Light Warm Paper Theme'}</span>
              </div>
            </div>

            <div
              className={`mt-4 flex flex-col gap-2 rounded-xl border p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
                apiStatus.isConfigured
                  ? 'border-emerald-300/70 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-amber-300/70 bg-amber-50/70 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                {apiStatus.isConfigured ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <p className="min-w-0 break-words leading-relaxed">
                  {apiStatus.isConfigured
                    ? 'ตรวจพบ API Key ครบทั้ง OpenWeatherMap และ SerpApi พร้อมดึงข้อมูลจริงผ่าน Vite Proxy'
                    : `ยังไม่ได้ตั้งค่า ${apiStatus.missingKeys.join(', ')} ในไฟล์ .env (คัดลอกจาก .env.example แล้วใส่ API Key เพื่อดึงข้อมูลจริง)`}
                </p>
              </div>
            </div>
          </section>

          <section
            aria-label="พื้นที่แสดงผลสภาพอากาศหลัก"
            className="min-w-0 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-7 dark:border-[#262C36] dark:bg-[#161B22]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] dark:border-[#262C36] dark:bg-[#0E1116]">
                  <CloudSun className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
                    Weather Bento Hero
                  </p>
                  <h3 className="truncate text-lg font-bold">
                    สภาพอากาศปัจจุบัน — กรุงเทพมหานคร
                  </h3>
                </div>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
              พื้นที่สำหรับแสดงอุณหภูมิปัจจุบัน สภาพอากาศท้องถิ่นจาก OpenWeatherMap และระบบปักหมุดเมืองโปรดในระยะถัดไป
            </p>
          </section>

          <section
            aria-label="พื้นที่แสดงตัวชี้วัดและพยากรณ์อากาศ"
            className="min-w-0 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-5 dark:border-[#262C36] dark:bg-[#161B22]"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
              Metrics &amp; 5-Day Forecast
            </p>
            <h3 className="mt-1 text-lg font-bold">
              ตัวชี้วัดสำคัญและพยากรณ์ล่วงหน้า
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-[#5B6168] dark:text-[#8B949E]">
              <div className="min-w-0 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] p-3 dark:border-[#262C36] dark:bg-[#0E1116]">
                ความชื้นสัมพัทธ์ &amp; แรงลม
              </div>
              <div className="min-w-0 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] p-3 dark:border-[#262C36] dark:bg-[#0E1116]">
                ทัศนวิสัย &amp; ความกดอากาศ
              </div>
            </div>
          </section>

          <section
            aria-label="พื้นที่แสดงข่าวเด่นประจำวัน"
            className="min-w-0 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-8 dark:border-[#262C36] dark:bg-[#161B22]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] dark:border-[#262C36] dark:bg-[#0E1116]">
                <Newspaper className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
                  Editorial News Feed
                </p>
                <h3 className="truncate text-lg font-bold">
                  ข่าวเด่นประจำวัน (Daily News)
                </h3>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
              พื้นที่แสดงข่าวเด่นรายวันจาก SerpApi Google News พร้อมหมวดหมู่ข่าวภาษาไทย ข่าวที่เกี่ยวข้อง และภาพปก SVG Editorial Fallback
            </p>
          </section>

          <section
            aria-label="พื้นที่แสดงหัวข้อข่าวและรายการบันทึก"
            className="min-w-0 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-4 dark:border-[#262C36] dark:bg-[#161B22]"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
              Headlines &amp; Bookmarks
            </p>
            <h3 className="mt-1 text-lg font-bold">
              สรุปพาดหัวและข่าวที่บันทึกไว้
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
              โครงสร้าง Bento คอลัมน์ขวาสำหรับรายการข่าวสั้นและบทความที่ผู้ใช้บันทึกไว้ในเบราว์เซอร์
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
