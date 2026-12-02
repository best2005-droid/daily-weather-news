import { useState } from 'react'
import { MapPin, RefreshCw, Search, X } from 'lucide-react'
import { QUICK_CITIES } from '../../utils/weatherFormatters'

/** ช่องค้นหาเมือง พร้อมปุ่มเลือกเมืองแนะนำและปุ่มรีเฟรชข้อมูลสภาพอากาศ */
export default function CitySearchBar({
  activeCity = 'Bangkok',
  onSelectCity,
  onRefresh,
  isBusy = false,
}) {
  const [inputValue, setInputValue] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed) return
    onSelectCity?.(trimmed)
  }

  function handleQuickPick(query) {
    setInputValue('')
    onSelectCity?.(query)
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6168] dark:text-[#8B949E]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            aria-label="ค้นหาเมือง"
            placeholder="ค้นหาเมือง เช่น กรุงเทพฯ, เชียงใหม่, Tokyo, London"
            className="w-full rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] py-2.5 pl-10 pr-9 text-sm text-[#14171A] placeholder:text-[#5B6168]/80 transition-colors focus:border-[#14171A] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC] dark:placeholder:text-[#8B949E]/80 dark:focus:border-[#8B949E] dark:focus:bg-[#161B22]"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => setInputValue('')}
              aria-label="ล้างคำค้นหาเมือง"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#5B6168] hover:text-[#14171A] dark:text-[#8B949E] dark:hover:text-[#F0F6FC]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="submit"
            disabled={!inputValue.trim() || isBusy}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#14171A] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#F0F6FC] dark:text-[#0E1116]"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ค้นหา</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isBusy}
            aria-label="รีเฟรชข้อมูลสภาพอากาศ"
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-3.5 py-2.5 text-sm font-medium text-[#14171A] transition-colors hover:bg-[#ECE9E0] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC] dark:hover:bg-[#1F2630]"
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 ${isBusy ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">รีเฟรช</span>
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="เมืองแนะนำ">
        <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[#5B6168] dark:text-[#8B949E]">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>เมืองแนะนำ:</span>
        </span>
        {QUICK_CITIES.map((item) => {
          const isActive = activeCity.toLowerCase() === item.query.toLowerCase()
          return (
            <button
              key={item.query}
              type="button"
              onClick={() => handleQuickPick(item.query)}
              aria-pressed={isActive}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-[#14171A] bg-[#14171A] text-[#FFFFFF] dark:border-[#F0F6FC] dark:bg-[#F0F6FC] dark:text-[#0E1116]'
                  : 'border-[#E6E2D8] bg-[#F7F6F2] text-[#5B6168] hover:border-[#C9C2B2] hover:text-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#8B949E] dark:hover:border-[#3D4655] dark:hover:text-[#F0F6FC]'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
