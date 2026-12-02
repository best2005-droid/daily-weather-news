import { Cloud, MapPin, Star, Sunrise, Sunset } from 'lucide-react'
import WeatherIcon from './WeatherIcon'
import {
  formatCityTime,
  formatLocationSubtitle,
  formatUpdatedAt,
} from '../../utils/weatherFormatters'

/** เลือกโทนแถบสีอ่อนด้านบนของการ์ดให้สอดคล้องกับสภาพอากาศและช่วงกลางวัน/กลางคืน */
function getMoodAccentClass(iconCode = '01d') {
  if (iconCode.endsWith('n')) {
    return 'from-indigo-500/10 via-slate-500/5 to-transparent dark:from-indigo-500/15 dark:via-slate-800/10'
  }
  if (iconCode.startsWith('09') || iconCode.startsWith('10') || iconCode.startsWith('11')) {
    return 'from-sky-500/12 via-blue-500/5 to-transparent dark:from-sky-500/15 dark:via-blue-900/10'
  }
  if (iconCode.startsWith('01') || iconCode.startsWith('02')) {
    return 'from-amber-500/12 via-orange-400/5 to-transparent dark:from-amber-500/15 dark:via-orange-900/10'
  }
  return 'from-stone-400/10 via-transparent to-transparent dark:from-slate-600/15'
}

/** การ์ดหลักแสดงอุณหภูมิปัจจุบัน สภาพอากาศท้องถิ่น เวลาพระอาทิตย์ขึ้น-ตก และปุ่มปักหมุดเมืองโปรด */
export default function CurrentWeatherCard({
  current,
  fetchedAt,
  isFavorite = false,
  onToggleFavorite,
}) {
  if (!current) return null

  const titleName = current.displayName || current.name
  const subtitle = formatLocationSubtitle(current)
  const updatedText = formatUpdatedAt(fetchedAt)

  const favoritePayload = {
    id: current.locationId,
    name: current.name,
    displayName: titleName,
    country: current.country,
    state: current.state,
    lat: current.lat,
    lon: current.lon,
  }

  return (
    <article
      aria-label="สภาพอากาศปัจจุบัน"
      className="relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-7 dark:border-[#262C36] dark:bg-[#161B22]"
    >
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${getMoodAccentClass(current.icon)}`}
        aria-hidden="true"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Current Weather</span>
            {updatedText && (
              <>
                <span aria-hidden="true">·</span>
                <span>{updatedText}</span>
              </>
            )}
          </div>
          <h3 className="truncate text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl dark:text-[#F0F6FC]">
            {titleName}
          </h3>
          {subtitle && (
            <p className="truncate text-xs font-medium text-[#5B6168] dark:text-[#8B949E]">
              {subtitle}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite?.(favoritePayload)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? `นำ ${titleName} ออกจากเมืองโปรด` : `บันทึก ${titleName} เป็นเมืองโปรด`}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            isFavorite
              ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60'
              : 'border-[#E6E2D8] bg-[#F7F6F2] text-[#5B6168] hover:text-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#8B949E] dark:hover:text-[#F0F6FC]'
          }`}
        >
          <Star
            className={`h-4 w-4 shrink-0 ${isFavorite ? 'fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-400' : ''}`}
            aria-hidden="true"
          />
          <span>{isFavorite ? 'เมืองโปรด' : 'บันทึกเมือง'}</span>
        </button>
      </div>

      <div className="relative my-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E6E2D8] bg-[#F7F6F2] sm:h-20 sm:w-20 dark:border-[#262C36] dark:bg-[#0E1116]">
            <WeatherIcon
              code={current.icon}
              className="h-9 w-9 sm:h-11 sm:w-11"
              label={current.description}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-1">
              <span className="font-['Plus_Jakarta_Sans','IBM_Plex_Sans_Thai',sans-serif] text-5xl font-extrabold tracking-tight tabular-nums text-[#14171A] sm:text-6xl dark:text-[#F0F6FC]">
                {current.temp}°
              </span>
              <span className="text-xl font-semibold text-[#5B6168] dark:text-[#8B949E]">C</span>
            </div>
            <p className="mt-1 truncate text-base font-semibold capitalize text-[#14171A] dark:text-[#F0F6FC]">
              {current.description}
            </p>
          </div>
        </div>

        <div className="space-y-1 text-left sm:text-right">
          <p className="text-sm font-medium text-[#5B6168] dark:text-[#8B949E]">
            รู้สึกเหมือน{' '}
            <span className="font-bold tabular-nums text-[#14171A] dark:text-[#F0F6FC]">
              {current.feelsLike}°C
            </span>
          </p>
          <p className="text-xs font-medium tabular-nums text-[#5B6168] dark:text-[#8B949E]">
            ต่ำสุด {current.tempMin}° · สูงสุด {current.tempMax}°
          </p>
        </div>
      </div>

      <div className="relative grid grid-cols-3 gap-2 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] p-3 text-xs dark:border-[#262C36] dark:bg-[#0E1116]">
        <div className="flex min-w-0 items-center gap-2">
          <Sunrise className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-[11px] text-[#5B6168] dark:text-[#8B949E]">อาทิตย์ขึ้น</p>
            <p className="font-semibold tabular-nums text-[#14171A] dark:text-[#F0F6FC]">
              {formatCityTime(current.sunrise, current.timezone)}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <Sunset className="h-4 w-4 shrink-0 text-orange-500 dark:text-orange-400" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-[11px] text-[#5B6168] dark:text-[#8B949E]">อาทิตย์ตก</p>
            <p className="font-semibold tabular-nums text-[#14171A] dark:text-[#F0F6FC]">
              {formatCityTime(current.sunset, current.timezone)}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <Cloud className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-[11px] text-[#5B6168] dark:text-[#8B949E]">เมฆปกคลุม</p>
            <p className="font-semibold tabular-nums text-[#14171A] dark:text-[#F0F6FC]">
              {current.clouds}%
            </p>
          </div>
        </div>
      </div>
    </article>
  )
}
