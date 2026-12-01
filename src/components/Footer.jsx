export default function Footer() {
  return (
    <footer className="border-t border-[#E6E2D8] bg-[#FFFFFF] text-[#5B6168] transition-colors duration-200 dark:border-[#262C36] dark:bg-[#161B22] dark:text-[#8B949E]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold text-[#14171A] dark:text-[#F0F6FC]">
            Daily Weather &amp; News — Modern Editorial Bento Dashboard
          </p>
          <p className="break-words">
            แหล่งข้อมูลจริง: OpenWeatherMap (ข้อมูลสภาพอากาศ) และ SerpApi Google News (ข่าวสารรายวัน)
          </p>
        </div>

        <p className="min-w-0 max-w-md break-words leading-relaxed sm:text-right">
          Live API Mode: เชื่อมต่อข้อมูลจริงผ่าน Vite Proxy (/api/weather และ /api/serpapi) โดยตั้งค่า API Key ในไฟล์ .env
        </p>
      </div>
    </footer>
  )
}
