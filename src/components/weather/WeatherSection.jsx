import { AlertTriangle, CloudOff, CloudSun, KeyRound, RefreshCw } from 'lucide-react'
import { useWeather } from '../../hooks/useWeather'
import { API_ERROR_CODES } from '../../services/apiConfig'
import { DEFAULT_CITY } from '../../utils/weatherFormatters'
import CitySearchBar from './CitySearchBar'
import CurrentWeatherCard from './CurrentWeatherCard'
import DailyForecastCard from './DailyForecastCard'
import HourlyForecastCard from './HourlyForecastCard'
import WeatherMetricsCard from './WeatherMetricsCard'

/** แสดงโครงกระดูก (Skeleton) ระหว่างกำลังดึงข้อมูลสภาพอากาศครั้งแรก */
function WeatherLoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12" aria-busy="true" aria-label="กำลังโหลดข้อมูลสภาพอากาศ">
      <div className="h-64 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 lg:col-span-7 dark:border-[#262C36] dark:bg-[#161B22]">
        <div className="h-4 w-32 rounded bg-[#E6E2D8] dark:bg-[#262C36]" />
        <div className="mt-3 h-8 w-48 rounded bg-[#E6E2D8] dark:bg-[#262C36]" />
        <div className="mt-8 h-14 w-40 rounded bg-[#E6E2D8] dark:bg-[#262C36]" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 lg:col-span-5 dark:border-[#262C36] dark:bg-[#161B22]">
        <div className="h-5 w-36 rounded bg-[#E6E2D8] dark:bg-[#262C36]" />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="h-20 rounded-xl bg-[#F7F6F2] dark:bg-[#0E1116]" />
          <div className="h-20 rounded-xl bg-[#F7F6F2] dark:bg-[#0E1116]" />
          <div className="h-20 rounded-xl bg-[#F7F6F2] dark:bg-[#0E1116]" />
          <div className="h-20 rounded-xl bg-[#F7F6F2] dark:bg-[#0E1116]" />
        </div>
      </div>
      <div className="h-44 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 lg:col-span-7 dark:border-[#262C36] dark:bg-[#161B22]" />
      <div className="h-44 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 lg:col-span-5 dark:border-[#262C36] dark:bg-[#161B22]" />
    </div>
  )
}

/** ส่วนหลักของแดชบอร์ดสภาพอากาศ (ค้นหาเมืองแบบ Autocomplete + เมืองโปรด + อากาศปัจจุบัน + ตัวชี้วัด + รายชั่วโมง + พยากรณ์ 5 วัน) */
export default function WeatherSection() {
  const {
    selectedTarget,
    weather,
    loading,
    isRefreshing,
    error,
    favoriteCities,
    selectCity,
    refreshWeather,
    toggleFavoriteCity,
    removeFavoriteCity,
    isFavoriteCity,
  } = useWeather(DEFAULT_CITY)

  const isMissingKeyError = error?.code === API_ERROR_CODES.MISSING_API_KEY
  const activeCityName =
    typeof selectedTarget === 'string'
      ? selectedTarget
      : selectedTarget?.name || weather?.current?.name || ''
  const showBackToDefault =
    activeCityName.toLowerCase() !== DEFAULT_CITY.toLowerCase()

  return (
    <section
      aria-label="สภาพอากาศรายวัน"
      className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-12"
    >
      <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-5 shadow-xs transition-colors duration-200 sm:p-6 dark:border-[#262C36] dark:bg-[#161B22]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] dark:border-[#262C36] dark:bg-[#0E1116]">
              <CloudSun className="h-5 w-5 text-amber-500 dark:text-amber-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
                Weather Forecast · OpenWeatherMap
              </p>
              <h2 className="truncate text-lg font-bold text-[#14171A] sm:text-xl dark:text-[#F0F6FC]">
                สภาพอากาศรายวันและพยากรณ์ล่วงหน้า
              </h2>
            </div>
          </div>
        </div>

        <CitySearchBar
          favoriteCities={favoriteCities}
          onSelectCity={selectCity}
          onRemoveFavorite={removeFavoriteCity}
          onRefresh={refreshWeather}
          isBusy={loading || isRefreshing}
        />
      </div>

      {loading && !weather ? (
        <WeatherLoadingSkeleton />
      ) : error && !weather ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs dark:border-[#262C36] dark:bg-[#161B22]"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                {isMissingKeyError ? (
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-bold text-[#14171A] dark:text-[#F0F6FC]">
                  {isMissingKeyError
                    ? 'ยังไม่ได้ตั้งค่า API Key ของ OpenWeatherMap'
                    : 'ไม่สามารถดึงข้อมูลสภาพอากาศได้'}
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
                  {error.message}
                </p>
                {isMissingKeyError && (
                  <p className="text-xs text-[#5B6168] dark:text-[#8B949E]">
                    คัดลอก <code className="rounded bg-[#F7F6F2] px-1.5 py-0.5 dark:bg-[#0E1116]">.env.example</code> เป็น{' '}
                    <code className="rounded bg-[#F7F6F2] px-1.5 py-0.5 dark:bg-[#0E1116]">.env</code> แล้วระบุ{' '}
                    <code className="rounded bg-[#F7F6F2] px-1.5 py-0.5 dark:bg-[#0E1116]">VITE_OPENWEATHER_API_KEY</code>
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={refreshWeather}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#14171A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition-opacity hover:opacity-90 dark:bg-[#F0F6FC] dark:text-[#0E1116]"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>ลองใหม่</span>
              </button>
              {showBackToDefault && (
                <button
                  type="button"
                  onClick={() => selectCity(DEFAULT_CITY)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-4 py-2 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#ECE9E0] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC] dark:hover:bg-[#1F2630]"
                >
                  <span>กลับไปดูกรุงเทพมหานคร</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : !weather?.current ? (
        <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-8 text-center shadow-xs dark:border-[#262C36] dark:bg-[#161B22]">
          <CloudOff className="mx-auto h-8 w-8 text-[#5B6168] dark:text-[#8B949E]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#5B6168] dark:text-[#8B949E]">
            ไม่พบข้อมูลสภาพอากาศในขณะนี้
          </p>
          <button
            type="button"
            onClick={refreshWeather}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-4 py-2 text-xs font-semibold text-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC]"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>โหลดข้อมูลใหม่</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span>รีเฟรชไม่สำเร็จ: {error.message} (กำลังแสดงข้อมูลล่าสุดที่มีอยู่)</span>
              <button
                type="button"
                onClick={refreshWeather}
                className="cursor-pointer font-semibold underline"
              >
                ลองอีกครั้ง
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
            <CurrentWeatherCard
              current={weather.current}
              fetchedAt={weather.fetchedAt}
              isFavorite={isFavoriteCity(weather.current)}
              onToggleFavorite={toggleFavoriteCity}
            />
            <WeatherMetricsCard current={weather.current} />
            <HourlyForecastCard hourly={weather.hourly} />
            <DailyForecastCard daily={weather.daily} />
          </div>
        </div>
      )}
    </section>
  )
}
