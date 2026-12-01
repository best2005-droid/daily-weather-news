export default function Footer({
  isMockMode = import.meta.env.VITE_USE_MOCK !== 'false',
}) {
  return (
    <footer className="border-t border-[#E6E2D8] bg-[#FFFFFF] text-[#5B6168] transition-colors duration-200 dark:border-[#262C36] dark:bg-[#161B22] dark:text-[#8B949E]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold text-[#14171A] dark:text-[#F0F6FC]">
            Daily Weather &amp; News — Modern Editorial Bento Dashboard
          </p>
          <p className="break-words">
            แหล่งข้อมูลอ้างอิง: OpenWeatherMap (ข้อมูลสภาพอากาศ) และ SerpApi Google News (ข่าวสารรายวัน)
          </p>
        </div>

        <p className="min-w-0 max-w-md break-words leading-relaxed sm:text-right">
          {isMockMode
            ? 'Mock Mode (VITE_USE_MOCK=true): แสดงผลด้วยชุดข้อมูลจำลองที่ตรงสเปก API จริง พร้อมสลับเป็น Live API ผ่านไฟล์ .env ได้ทันที'
            : 'Live API Mode: กำลังเชื่อมต่อข้อมูลจริงผ่าน Vite Proxy (ค่าเริ่มต้นของระบบคือ Mock Mode เมื่อตั้ง VITE_USE_MOCK=true)'}
        </p>
      </div>
    </footer>
  )
}
