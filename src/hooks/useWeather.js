import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { fetchWeatherByCity } from '../services/weatherService'
import { API_ERROR_CODES } from '../services/apiConfig'
import {
  DEFAULT_CITY,
  DEFAULT_FAVORITE_CITIES,
  resolveCityQuery,
} from '../utils/weatherFormatters'

const FAVORITE_CITIES_KEY = 'dwn_favorite_cities'

/** จัดรูปแบบและกรองรายการเมืองโปรดให้เป็น array ของชื่อเมืองที่ไม่ซ้ำกัน */
function sanitizeFavorites(value) {
  if (!Array.isArray(value)) return DEFAULT_FAVORITE_CITIES
  const seen = new Set()
  const cleaned = []
  for (const item of value) {
    const text = typeof item === 'string' ? item.trim() : ''
    const lower = text.toLowerCase()
    if (text && !seen.has(lower)) {
      seen.add(lower)
      cleaned.push(text)
    }
  }
  return cleaned
}

/**
 * Custom Hook จัดการข้อมูลสภาพอากาศปัจจุบัน พยากรณ์รายชั่วโมง/5 วัน การค้นหาเมือง และเมืองโปรดใน localStorage
 * ใช้ AbortController ยกเลิกคำขอเก่าอัตโนมัติเมื่อผู้ใช้เปลี่ยนเมืองอย่างรวดเร็ว
 */
export function useWeather(initialCity = DEFAULT_CITY) {
  const [city, setCity] = useState(() => resolveCityQuery(initialCity))
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [reloadCounter, setReloadCounter] = useState(0)

  const [rawFavorites, setRawFavorites] = useLocalStorage(
    FAVORITE_CITIES_KEY,
    DEFAULT_FAVORITE_CITIES,
  )
  const favoriteCities = sanitizeFavorites(rawFavorites)

  // ใช้ ref เก็บสถานะบังคับรีเฟรช (ข้ามแคช 5 นาที) เฉพาะเมื่อผู้ใช้กดปุ่มรีเฟรชเอง
  const forceRefreshRef = useRef(false)
  const hasLoadedOnceRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    const shouldForceRefresh = forceRefreshRef.current
    forceRefreshRef.current = false

    let active = true

    async function loadWeather() {
      setError(null)
      if (hasLoadedOnceRef.current && shouldForceRefresh) {
        setIsRefreshing(true)
      } else {
        setLoading(true)
      }

      try {
        const data = await fetchWeatherByCity(city, {
          forceRefresh: shouldForceRefresh,
          signal: controller.signal,
        })
        if (!active) return
        setWeather(data)
        hasLoadedOnceRef.current = true
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setError({
          code: err?.code || API_ERROR_CODES.API_ERROR,
          message: err?.message || 'ไม่สามารถดึงข้อมูลสภาพอากาศได้ในขณะนี้',
        })
        // เคลียร์ข้อมูลเก่าเมื่อเปลี่ยนเมืองแล้วค้นหาไม่พบหรือไม่มี Key เพื่อไม่ให้แสดงข้อมูลเมืองเดิมสับสน
        if (!shouldForceRefresh) {
          setWeather(null)
        }
      } finally {
        if (active) {
          setLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    loadWeather()

    return () => {
      active = false
      controller.abort()
    }
  }, [city, reloadCounter])

  /** เปลี่ยนเมืองที่กำลังดูสภาพอากาศ (แปลงชื่อไทยยอดนิยมเป็นชื่อที่ OpenWeatherMap รองรับ) */
  const selectCity = useCallback((nextCity) => {
    const resolved = resolveCityQuery(nextCity)
    setCity((prev) => {
      if (prev.toLowerCase() === resolved.toLowerCase()) {
        // ถ้าเลือกเมืองเดิมซ้ำแต่ก่อนหน้านี้ติด error ให้สั่งโหลดใหม่
        setReloadCounter((count) => count + 1)
        return prev
      }
      return resolved
    })
  }, [])

  /** สั่งดึงข้อมูลสภาพอากาศล่าสุดของเมืองปัจจุบันโดยข้ามแคช */
  const refreshWeather = useCallback(() => {
    forceRefreshRef.current = true
    setReloadCounter((count) => count + 1)
  }, [])

  /** ตรวจสอบว่าเมืองที่ระบุถูกปักหมุดอยู่ในรายการเมืองโปรดหรือไม่ */
  const isFavoriteCity = useCallback(
    (cityName) => {
      const target = String(cityName || '').trim().toLowerCase()
      if (!target) return false
      return favoriteCities.some((item) => item.toLowerCase() === target)
    },
    [favoriteCities],
  )

  /** เพิ่มหรือนำเมืองออกจากรายการเมืองโปรดใน localStorage (`dwn_favorite_cities`) */
  const toggleFavoriteCity = useCallback(
    (cityName) => {
      const target = String(cityName || '').trim()
      if (!target) return false
      let added = false
      setRawFavorites((prev) => {
        const currentList = sanitizeFavorites(prev)
        const exists = currentList.some(
          (item) => item.toLowerCase() === target.toLowerCase(),
        )
        if (exists) {
          added = false
          return currentList.filter(
            (item) => item.toLowerCase() !== target.toLowerCase(),
          )
        }
        added = true
        return [...currentList, target]
      })
      return added
    },
    [setRawFavorites],
  )

  /** ลบเมืองออกจากรายการเมืองโปรดโดยตรง */
  const removeFavoriteCity = useCallback(
    (cityName) => {
      const target = String(cityName || '').trim().toLowerCase()
      if (!target) return
      setRawFavorites((prev) =>
        sanitizeFavorites(prev).filter((item) => item.toLowerCase() !== target),
      )
    },
    [setRawFavorites],
  )

  return {
    city,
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
  }
}
