import { useState } from 'react'
import { Calendar, KeyRound, Moon, Newspaper, Radio, Sun } from 'lucide-react'
import { getApiKeyStatus } from '../services/apiConfig'

const thaiDateFormatter = new Intl.DateTimeFormat('th-TH', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/**
 * จัดรูปแบบวันที่ปัจจุบันตามเวลาท้องถิ่นสำหรับ Header และ <time dateTime>
 * แยกอ่านปี/เดือน/วันท้องถิ่นแทน toISOString() เพื่อไม่ให้วันที่ย้อนหลัง 1 วันในช่วง 00:00-06:59 น. (UTC+7)
 */
function getCurrentDateDisplay() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return {
    formattedThaiDate: thaiDateFormatter.format(now),
    isoDate: `${year}-${month}-${day}`,
  }
}

export default function Header({
  isDark = false,
  onToggleTheme,
  apiStatus = getApiKeyStatus(),
}) {
  const [{ formattedThaiDate, isoDate }] = useState(() =>
    getCurrentDateDisplay(),
  )
  const isConfigured = Boolean(apiStatus?.isConfigured)

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E2D8] bg-[#FFFFFF]/95 backdrop-blur-md transition-colors duration-200 dark:border-[#262C36] dark:bg-[#161B22]/95">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] text-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC]">
            <Newspaper className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-['Plus_Jakarta_Sans','IBM_Plex_Sans_Thai',sans-serif] text-base font-extrabold tracking-tight text-[#14171A] sm:text-lg dark:text-[#F0F6FC]">
              Daily Weather &amp; News
            </h1>
            <p className="truncate text-xs font-medium text-[#5B6168] dark:text-[#8B949E]">
              พยากรณ์อากาศและข่าวสารรายวัน
            </p>
          </div>
        </div>

        <div className="order-3 flex w-full min-w-0 items-center gap-2 border-t border-[#E6E2D8]/80 pt-2 text-xs font-medium text-[#5B6168] lg:order-none lg:w-auto lg:border-t-0 lg:pt-0 lg:text-sm dark:border-[#262C36]/80 dark:text-[#8B949E]">
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          <time dateTime={isoDate} className="truncate">
            {formattedThaiDate}
          </time>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
              isConfigured
                ? 'border-emerald-300/80 bg-emerald-50 text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-amber-300/80 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            {isConfigured ? (
              <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{isConfigured ? 'Live API' : 'Live API · ตั้งค่า .env'}</span>
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
            aria-pressed={isDark}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-3 py-1.5 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#ECE9E0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC] dark:hover:bg-[#1F2630] dark:focus-visible:outline-[#F0F6FC]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-[#5B6168]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isDark ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
