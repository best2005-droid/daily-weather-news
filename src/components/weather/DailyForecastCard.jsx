import { CalendarDays, Droplets } from 'lucide-react'
import WeatherIcon from './WeatherIcon'
import { formatCityDayLabel } from '../../utils/weatherFormatters'

/** การ์ดสรุปพยากรณ์อากาศล่วงหน้า 5 วัน พร้อมแถบช่วงอุณหภูมิ Min-Max แบบสัดส่วนจริง */
export default function DailyForecastCard({ daily = [] }) {
  const minAll = daily.length > 0 ? Math.min(...daily.map((d) => d.tempMin)) : 0
  const maxAll = daily.length > 0 ? Math.max(...daily.map((d) => d.tempMax)) : 1
  const totalSpan = Math.max(1, maxAll - minAll)

  return (
    <article
      aria-label="พยากรณ์อากาศ 5 วัน"
      className="min-w-0 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs transition-colors duration-200 lg:col-span-5 dark:border-[#262C36] dark:bg-[#161B22]"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
            5-Day Outlook
          </p>
          <h3 className="mt-0.5 text-lg font-bold text-[#14171A] dark:text-[#F0F6FC]">
            พยากรณ์อากาศ 5 วัน
          </h3>
        </div>
        <CalendarDays className="h-4 w-4 shrink-0 text-[#5B6168] dark:text-[#8B949E]" aria-hidden="true" />
      </div>

      {daily.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E6E2D8] bg-[#F7F6F2] p-6 text-center text-sm text-[#5B6168] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#8B949E]">
          ยังไม่มีข้อมูลพยากรณ์ 5 วันสำหรับเมืองนี้
        </p>
      ) : (
        <div className="space-y-2.5">
          {daily.map((day, index) => {
            // คำนวณตำแหน่งเริ่มต้นและความกว้างของแถบอุณหภูมิเทียบกับช่วงต่ำสุด-สูงสุดตลอด 5 วัน
            const leftPercent = ((day.tempMin - minAll) / totalSpan) * 100
            const widthPercent = Math.max(12, ((day.tempMax - day.tempMin) / totalSpan) * 100)

            return (
              <div
                key={day.dateKey || `${day.dt}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2]/75 px-3.5 py-2.5 dark:border-[#262C36] dark:bg-[#0E1116]/75"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="w-16 shrink-0 text-xs font-semibold text-[#14171A] dark:text-[#F0F6FC]">
                    {formatCityDayLabel(day.dt, day.timezone, index)}
                  </span>
                  <WeatherIcon
                    code={day.icon}
                    className="h-5 w-5"
                    label={day.description}
                  />
                  <span className="hidden truncate text-xs text-[#5B6168] sm:inline dark:text-[#8B949E]">
                    {day.description}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span
                    className={`inline-flex w-10 items-center justify-end gap-0.5 text-[11px] font-medium tabular-nums ${
                      day.maxPopPercent >= 30
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-[#5B6168] dark:text-[#8B949E]'
                    }`}
                    title="โอกาสเกิดฝน"
                  >
                    <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{day.maxPopPercent}%</span>
                  </span>

                  <div className="flex items-center gap-1.5 text-xs tabular-nums">
                    <span className="w-7 text-right text-[#5B6168] dark:text-[#8B949E]">
                      {day.tempMin}°
                    </span>
                    <div
                      className="relative hidden h-1.5 w-14 overflow-hidden rounded-full bg-[#E6E2D8] xs:block sm:block dark:bg-[#262C36]"
                      aria-hidden="true"
                    >
                      <div
                        className="absolute inset-y-0 rounded-full bg-gradient-to-r from-sky-500 via-amber-400 to-orange-500"
                        style={{
                          left: `${Math.min(88, leftPercent)}%`,
                          width: `${Math.min(100 - leftPercent, widthPercent)}%`,
                        }}
                      />
                    </div>
                    <span className="w-7 text-right font-bold text-[#14171A] dark:text-[#F0F6FC]">
                      {day.tempMax}°
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </article>
  )
}
