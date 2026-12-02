import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { fetchWeatherByCity } from '../services/weatherService'
import { API_ERROR_CODES } from '../services/apiConfig'
import {
  DEFAULT_CITY,
  DEFAULT_FAVORITE_CITIES,
} from '../utils/weatherFormatters'

const FAVORITE_CITIES_KEY = 'dwn_favorite_cities'

/** แปลงรายการเมืองโปรดให้เป็นออบเจ็กต์พิกัดมาตรฐาน (รองรับทั้งรูปแบบ object ใหม่และ string เก่า) */
function normalizeFavoriteItem(item) {
  if (typeof item === 'string') {
    const clean = item.trim()
    if (!clean) return null
    return {
      id: clean.toLowerCase(),
      name: clean,
      displayName: clean,
      country: '',
      state: '',
      lat: null,
      lon: null,
    }
  }

  if (!item || typeof item !== 'object') return null
  const name = typeof item.name === 'string' ? item.name.trim() : ''
  const displayName = typeof item.displayName === 'string' ? item.displayName.trim() : name
  const lat = Number.isFinite(Number(item.lat)) ? Number(item.lat) : null
  const lon = Number.isFinite(Number(item.lon)) ? Number(item.lon) : null
  const id =
    typeof item.id === 'string' && item.id.trim()
      ? item.id.trim()
      : lat !== null && lon !== null
        ? `${lat.toFixed(4)},${lon.toFixed(4)}`
        : name.toLowerCase()

  if (!id || (!name && !displayName)) return null

  return {
    id,
    name: name || displayName,
    displayName: displayName || name,
    country: typeof item.country === 'string' ? item.country.trim() : '',
    state: typeof item.state === 'string' ? item.state.trim() : '',
    lat,
    lon,
  }
}

/** กรองรายการเมืองโปรดให้ไม่ซ้ำกันตาม id หรือชื่อเมือง */
function sanitizeFavorites(value) {
  if (!Array.isArray(value)) return DEFAULT_FAVORITE_CITIES
  const seen = new Set()
  const cleaned = []
  for (const raw of value) {
    const normalized = normalizeFavoriteItem(raw)
    if (!normalized) continue
    const dedupeKey = normalized.id.toLowerCase()
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey)
      cleaned.push(normalized)
    }
  }
  return cleaned
}

/** สร้าง key เปรียบเทียบเป้าหมายเมืองทั้งแบบพิกัด (object) และข้อความค้นหา (string) */
function getTargetKey(target) {
  if (!target) return ''
  if (typeof target === 'string') return target.trim().toLowerCase()
  if (target.id) return String(target.id).trim().toLowerCase()
  if (target.locationId) return String(target.locationId).trim().toLowerCase()
  if (Number.isFinite(Number(target.lat)) && Number.isFinite(Number(target.lon))) {
    return `${Number(target.lat).toFixed(4)},${Number(target.lon).toFixed(4)}`
  }
  return String(target.name || '').trim().toLowerCase()
}

/**
 * Custom Hook จัดการข้อมูลสภาพอากาศปัจจุบัน พยากรณ์รายชั่วโมง/5 วัน การค้นหาเมือง และเมืองโปรดใน localStorage
 * ใช้ AbortController ยกเลิกคำขอเก่าอัตโนมัติเมื่อผู้ใช้เปลี่ยนเมืองอย่างรวดเร็ว
 */
export function useWeather(initialCity = DEFAULT_CITY) {
  const [selectedTarget, setSelectedTarget] = useState(initialCity)
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [reloadCounter, setReloadCounter] = useState(0)

  const [rawFavorites, setRawFavorites] = useLocalStorage(
    FAVORITE_CITIES_KEY,
    DEFAULT_FAVORITE_CITIES,
  )
  const favoriteCities = useMemo(
    () => sanitizeFavorites(rawFavorites),
    [rawFavorites],
  )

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
        const data = await fetchWeatherByCity(selectedTarget, {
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
  }, [selectedTarget, reloadCounter])

  /** เปลี่ยนเมืองที่กำลังดูสภาพอากาศ (รับได้ทั้งออบเจ็กต์พิกัดจาก Dropdown/เมืองโปรด หรือคำค้นหา string) */
  const selectCity = useCallback((nextTarget) => {
    if (!nextTarget) return
    const nextValue =
      typeof nextTarget === 'string'
        ? nextTarget.trim() || DEFAULT_CITY
        : nextTarget

    setSelectedTarget((prev) => {
      if (getTargetKey(prev) === getTargetKey(nextValue)) {
        setReloadCounter((count) => count + 1)
        return prev
      }
      return nextValue
    })
  }, [])

  /** สั่งดึงข้อมูลสภาพอากาศล่าสุดของเมืองปัจจุบันโดยข้ามแคช */
  const refreshWeather = useCallback(() => {
    forceRefreshRef.current = true
    setReloadCounter((count) => count + 1)
  }, [])

  /** ตรวจสอบว่าเมืองที่ระบุถูกปักหมุดอยู่ในรายการเมืองโปรดหรือไม่ */
  const isFavoriteCity = useCallback(
    (target) => {
      const targetKey = getTargetKey(target)
      if (!targetKey) return false
      return favoriteCities.some(
        (item) =>
          getTargetKey(item) === targetKey ||
          (target?.name && item.name.toLowerCase() === target.name.toLowerCase()),
      )
    },
    [favoriteCities],
  )

  /** เพิ่มหรือนำเมืองออกจากรายการเมืองโปรดใน localStorage (`dwn_favorite_cities`) */
  const toggleFavoriteCity = useCallback(
    (target) => {
      const normalized = normalizeFavoriteItem(
        target?.locationId
          ? { ...target, id: target.locationId }
          : target,
      )
      if (!normalized) return false

      let added = false
      setRawFavorites((prev) => {
        const currentList = sanitizeFavorites(prev)
        const targetKey = getTargetKey(normalized)
        const exists = currentList.some((item) => getTargetKey(item) === targetKey)
        if (exists) {
          added = false
          return currentList.filter((item) => getTargetKey(item) !== targetKey)
        }
        added = true
        return [normalized, ...currentList]
      })
      return added
    },
    [setRawFavorites],
  )

  /** ลบเมืองออกจากรายการเมืองโปรดโดยตรง */
  const removeFavoriteCity = useCallback(
    (target) => {
      const targetKey = getTargetKey(target)
      if (!targetKey) return
      setRawFavorites((prev) =>
        sanitizeFavorites(prev).filter((item) => getTargetKey(item) !== targetKey),
      )
    },
    [setRawFavorites],
  )

  return {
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
  }
}
