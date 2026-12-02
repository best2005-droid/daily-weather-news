import { Droplets, Eye, Gauge, Wind } from 'lucide-react'
import {
  formatWindDirection,
  getHumidityLabel,
  getVisibilityLabel,
} from '../../utils/weatherFormatters'

/** การ์ดย่อย 4 ช่องแสดงตัวชี้วัดสภาพอากาศสำคัญ (ความชื้น, ลม, ทัศนวิสัย, ความกดอากาศ) */
export default function WeatherMetricsCard({ current }) {
  if (!current) return null

  const metrics = [
    {
      id: 'humidity',
      label: 'ความชื้นสัมพัทธ์',
      value: `${current.humidity}%`,
      hint: getHumidityLabel(current.humidity),
      Icon: Droplets,
      accent: 'text-sky-600 dark:text-sky-400',
    },
    {
      id: 'wind',
      label: 'ความเร็วลม',
      value: `${current.windSpeedKmh} กม./ชม.`,
      hint: formatWindDirection(current.windDeg),
      Icon: Wind,
      accent: 'text-teal-600 dark:text-teal-400',
    },
    {
      id: 'visibility',
      label: 'ทัศนวิสัย',
      value: current.visibilityKm !== null ? `${current.visibilityKm} กม.` : 'ไม่มีข้อมูล',
      hint: getVisibilityLabel(current.visibilityKm),
      Icon: Eye,
      accent: 'text-amber-600 dark:text-amber-400',
    },
    {
      id: 'pressure',
      label: 'ความกดอากาศ',
      value: `${current.pressure} hPa`,
      hint: current.pressure >= 1013 ? 'ความกดอากาศสูง' : 'ความกดอากาศต่ำ',
      Icon: Gauge,
      accent: 'text-indigo-600 dark:text-indigo-400',
    },
  ]

  return (
    <article
      aria-label="ตัวชี้วัดสภาพอากาศ"
      className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-5 dark:border-[#262C36] dark:bg-[#161B22]"
    >
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
          Atmospheric Metrics
        </p>
        <h3 className="mt-0.5 text-lg font-bold text-[#14171A] dark:text-[#F0F6FC]">
          ตัวชี้วัดสภาพอากาศ
        </h3>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-3">
        {metrics.map((item) => {
          const MetricIcon = item.Icon
          return (
            <div
              key={item.id}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] p-3.5 dark:border-[#262C36] dark:bg-[#0E1116]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-[#5B6168] dark:text-[#8B949E]">
                  {item.label}
                </span>
                <MetricIcon className={`h-4 w-4 shrink-0 ${item.accent}`} aria-hidden="true" />
              </div>

              <div className="mt-3">
                <p className="truncate font-['Plus_Jakarta_Sans','IBM_Plex_Sans_Thai',sans-serif] text-xl font-bold tabular-nums text-[#14171A] dark:text-[#F0F6FC]">
                  {item.value}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#5B6168] dark:text-[#8B949E]">
                  {item.hint}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </article>
  )
}
