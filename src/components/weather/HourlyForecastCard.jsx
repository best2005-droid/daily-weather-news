import { Clock, Droplets } from 'lucide-react'
import WeatherIcon from './WeatherIcon'
import { formatCityTime } from '../../utils/weatherFormatters'

/** แถบพยากรณ์อากาศราย 3 ชั่วโมงล่วงหน้า (24 ชม.) แบบเลื่อนแนวนอน */
export default function HourlyForecastCard({ hourly = [] }) {
  return (
    <article
      aria-label="พยากรณ์รายชั่วโมง"
      className="min-w-0 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-7 dark:border-[#262C36] dark:bg-[#161B22]"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
            3-Hour Interval Forecast
          </p>
          <h3 className="mt-0.5 text-lg font-bold text-[#14171A] dark:text-[#F0F6FC]">
            พยากรณ์รายชั่วโมง (24 ชม.)
          </h3>
        </div>
        <Clock className="h-4 w-4 shrink-0 text-[#5B6168] dark:text-[#8B949E]" aria-hidden="true" />
      </div>

      {hourly.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E6E2D8] bg-[#F7F6F2] p-6 text-center text-sm text-[#5B6168] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#8B949E]">
          ยังไม่มีข้อมูลพยากรณ์รายชั่วโมงสำหรับเมืองนี้
        </p>
      ) : (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {hourly.map((slot, index) => (
            <div
              key={`${slot.dt}-${index}`}
              className={`flex min-w-[88px] shrink-0 flex-col items-center justify-between gap-2 rounded-xl border p-3 text-center transition-colors ${
                index === 0
                  ? 'border-[#14171A]/30 bg-[#F7F6F2] dark:border-[#F0F6FC]/30 dark:bg-[#0E1116]'
                  : 'border-[#E6E2D8] bg-[#F7F6F2]/70 dark:border-[#262C36] dark:bg-[#0E1116]/70'
              }`}
            >
              <span className="text-xs font-semibold tabular-nums text-[#5B6168] dark:text-[#8B949E]">
                {index === 0 ? 'ถัดไป' : formatCityTime(slot.dt, slot.timezone)}
              </span>

              <WeatherIcon
                code={slot.icon}
                className="h-6 w-6"
                label={slot.description}
              />

              <span className="font-['Plus_Jakarta_Sans','IBM_Plex_Sans_Thai',sans-serif] text-base font-bold tabular-nums text-[#14171A] dark:text-[#F0F6FC]">
                {slot.temp}°
              </span>

              <span
                className={`inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                  slot.popPercent >= 30
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-[#5B6168] dark:text-[#8B949E]'
                }`}
              >
                <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{slot.popPercent}%</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}
