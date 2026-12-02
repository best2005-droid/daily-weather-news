import { useEffect, useRef, useState } from 'react'
import { Loader2, MapPin, RefreshCw, Search, Star, X } from 'lucide-react'
import { searchCities } from '../../services/weatherService'
import { formatLocationSubtitle } from '../../utils/weatherFormatters'

/**
 * ช่องค้นหาเมืองพร้อม Autocomplete Dropdown จาก OpenWeatherMap Geocoding API
 * - เมื่อคลิกช่องค้นหาว่างๆ (< 2 ตัวอักษร) จะแสดงรายการ "เมืองโปรด" ที่บันทึกไว้
 * - เมื่อพิมพ์ตั้งแต่ 2 ตัวอักษรขึ้นไป (หน่วง 300ms) จะค้นหาเมืองทั่วโลกแบบเรียลไทม์
 */
export default function CitySearchBar({
  favoriteCities = [],
  onSelectCity,
  onRemoveFavorite,
  onRefresh,
  isBusy = false,
}) {
  const [inputValue, setInputValue] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [searchingGeo, setSearchingGeo] = useState(false)
  const [geoError, setGeoError] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)

  const containerRef = useRef(null)
  const trimmedQuery = inputValue.trim()
  const isSearchMode = trimmedQuery.length >= 2

  // ปิด Dropdown อัตโนมัติเมื่อผู้ใช้คลิกนอกกรอบช่องค้นหา
  useEffect(() => {
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
        setHighlightedIndex(-1)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  // หน่วงเวลา 300ms หลังหยุดพิมพ์แล้วค่อยยิง Geocoding API เพื่อลดการเรียกซ้ำ
  useEffect(() => {
    if (!isOpen || !isSearchMode) {
      return undefined
    }

    const controller = new AbortController()
    let active = true

    const timer = setTimeout(async () => {
      setSearchingGeo(true)
      setGeoError('')
      try {
        const items = await searchCities(trimmedQuery, {
          limit: 5,
          signal: controller.signal,
        })
        if (!active) return
        setSuggestions(items)
        setHighlightedIndex(items.length > 0 ? 0 : -1)
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setSuggestions([])
        setGeoError(err?.message || 'ไม่สามารถค้นหารายชื่อเมืองได้ในขณะนี้')
      } finally {
        if (active) {
          setSearchingGeo(false)
        }
      }
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
      controller.abort()
    }
  }, [isOpen, isSearchMode, trimmedQuery])

  const activeList = isSearchMode ? suggestions : favoriteCities

  function handleSelectOption(location) {
    if (!location) return
    setInputValue('')
    setSuggestions([])
    setIsOpen(false)
    setHighlightedIndex(-1)
    onSelectCity?.(location)
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (isOpen && isSearchMode && highlightedIndex >= 0 && suggestions[highlightedIndex]) {
      handleSelectOption(suggestions[highlightedIndex])
      return
    }
    if (!trimmedQuery) return
    setIsOpen(false)
    setHighlightedIndex(-1)
    onSelectCity?.(trimmedQuery)
  }

  function handleKeyDown(event) {
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      setIsOpen(true)
      return
    }
    if (!isOpen) return

    if (event.key === 'Escape') {
      setIsOpen(false)
      setHighlightedIndex(-1)
      return
    }

    if (activeList.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((prev) => (prev + 1) % activeList.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((prev) => (prev <= 0 ? activeList.length - 1 : prev - 1))
    } else if (event.key === 'Enter' && highlightedIndex >= 0 && activeList[highlightedIndex]) {
      event.preventDefault()
      handleSelectOption(activeList[highlightedIndex])
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6168] dark:text-[#8B949E]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={inputValue}
            onFocus={() => setIsOpen(true)}
            onChange={(event) => {
              const nextVal = event.target.value
              setInputValue(nextVal)
              setIsOpen(true)
              setHighlightedIndex(-1)
              if (nextVal.trim().length < 2) {
                setSuggestions([])
                setGeoError('')
                setSearchingGeo(false)
              }
            }}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded={isOpen}
            aria-autocomplete="list"
            aria-controls="city-search-dropdown"
            aria-label="ค้นหาเมือง"
            placeholder="ค้นหาเมืองทั่วโลก เช่น Bangkok, เชียงใหม่, Sapporo, London"
            className="w-full rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] py-2.5 pl-10 pr-9 text-sm text-[#14171A] placeholder:text-[#5B6168]/80 transition-colors focus:border-[#14171A] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC] dark:placeholder:text-[#8B949E]/80 dark:focus:border-[#8B949E] dark:focus:bg-[#161B22]"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => {
                setInputValue('')
                setSuggestions([])
                setGeoError('')
                setSearchingGeo(false)
                setHighlightedIndex(-1)
                setIsOpen(true)
              }}
              aria-label="ล้างคำค้นหาเมือง"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#5B6168] hover:text-[#14171A] dark:text-[#8B949E] dark:hover:text-[#F0F6FC]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {isOpen && (
            <div
              id="city-search-dropdown"
              role="listbox"
              aria-label={isSearchMode ? 'ผลการค้นหาเมือง' : 'รายการเมืองโปรด'}
              className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-[#E6E2D8] bg-[#FFFFFF] shadow-lg dark:border-[#262C36] dark:bg-[#161B22]"
            >
              <div className="flex items-center justify-between border-b border-[#E6E2D8]/80 bg-[#F7F6F2]/80 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#5B6168] dark:border-[#262C36] dark:bg-[#0E1116]/80 dark:text-[#8B949E]">
                <span className="inline-flex items-center gap-1.5">
                  {isSearchMode ? (
                    <>
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>เมืองที่แนะนำจาก OpenWeatherMap</span>
                    </>
                  ) : (
                    <>
                      <Star className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                      <span>เมืองโปรดของคุณ</span>
                    </>
                  )}
                </span>
                {searchingGeo && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
              </div>

              {isSearchMode ? (
                searchingGeo && suggestions.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-[#5B6168] dark:text-[#8B949E]">
                    กำลังค้นหาเมือง “{trimmedQuery}”...
                  </div>
                ) : geoError ? (
                  <div className="px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
                    {geoError}
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-[#5B6168] dark:text-[#8B949E]">
                    ไม่พบเมืองที่ตรงกับ “{trimmedQuery}” ลองใช้ชื่อภาษาอังกฤษหรือตัวสะกดอื่น
                  </div>
                ) : (
                  <div className="max-h-64 divide-y divide-[#E6E2D8]/60 overflow-y-auto dark:divide-[#262C36]/60">
                    {suggestions.map((item, index) => {
                      const subtitle = formatLocationSubtitle(item)
                      const isHighlighted = index === highlightedIndex
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={isHighlighted}
                          onClick={() => handleSelectOption(item)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                            isHighlighted
                              ? 'bg-[#F7F6F2] dark:bg-[#0E1116]'
                              : 'hover:bg-[#F7F6F2]/80 dark:hover:bg-[#0E1116]/70'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#14171A] dark:text-[#F0F6FC]">
                              {item.displayName}
                            </p>
                            {subtitle && (
                              <p className="truncate text-xs text-[#5B6168] dark:text-[#8B949E]">
                                {subtitle}
                              </p>
                            )}
                          </div>
                          <MapPin
                            className="h-4 w-4 shrink-0 text-[#5B6168] dark:text-[#8B949E]"
                            aria-hidden="true"
                          />
                        </button>
                      )
                    })}
                  </div>
                )
              ) : favoriteCities.length === 0 ? (
                <div className="px-4 py-3 text-xs leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
                  ยังไม่มีเมืองโปรด — พิมพ์ชื่อเมืองอย่างน้อย 2 ตัวอักษรเพื่อค้นหา หรือกดปุ่ม{' '}
                  <strong className="text-[#14171A] dark:text-[#F0F6FC]">บันทึกเมือง</strong> บนการ์ดอากาศ
                </div>
              ) : (
                <div className="max-h-64 divide-y divide-[#E6E2D8]/60 overflow-y-auto dark:divide-[#262C36]/60">
                  {favoriteCities.map((fav, index) => {
                    const subtitle = formatLocationSubtitle(fav)
                    const label = fav.displayName || fav.name
                    const isHighlighted = index === highlightedIndex
                    return (
                      <div
                        key={fav.id}
                        role="option"
                        aria-selected={isHighlighted}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 transition-colors ${
                          isHighlighted
                            ? 'bg-[#F7F6F2] dark:bg-[#0E1116]'
                            : 'hover:bg-[#F7F6F2]/80 dark:hover:bg-[#0E1116]/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectOption(fav)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-1 text-left"
                        >
                          <Star
                            className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#14171A] dark:text-[#F0F6FC]">
                              {label}
                            </p>
                            {subtitle && (
                              <p className="truncate text-xs text-[#5B6168] dark:text-[#8B949E]">
                                {subtitle}
                              </p>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveFavorite?.(fav)}
                          aria-label={`ลบ ${label} ออกจากเมืองโปรด`}
                          className="shrink-0 cursor-pointer rounded-lg p-1.5 text-[#5B6168] transition-colors hover:bg-[#E6E2D8]/60 hover:text-[#14171A] dark:text-[#8B949E] dark:hover:bg-[#262C36] dark:hover:text-[#F0F6FC]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="submit"
            disabled={!trimmedQuery || isBusy}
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
    </div>
  )
}
