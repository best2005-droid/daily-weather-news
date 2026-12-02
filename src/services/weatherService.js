import {
  API_ENDPOINTS,
  API_ERROR_CODES,
  ApiServiceError,
  getOpenWeatherApiKey,
} from './apiConfig'

// แคชข้อมูลสภาพอากาศ 5 นาที และผลค้นหาพิกัดเมือง 10 นาที เพื่อลดการยิง OpenWeatherMap ซ้ำ
const WEATHER_CACHE_TTL_MS = 5 * 60 * 1000
const GEO_CACHE_TTL_MS = 10 * 60 * 1000
const weatherCache = new Map()
const geoCache = new Map()

/**
 * แปลงเวลา Unix (UTC) ให้เป็นวันที่ YYYY-MM-DD ตาม Timezone ของเมืองปลายทาง
 * โดยบวก timezoneOffsetSeconds เข้าไปก่อนแล้วอ่านค่าด้วย getUTC* แทนเวลาเครื่องผู้ใช้
 */
function toCityDateKey(unixSeconds, timezoneOffsetSeconds = 0) {
  const shifted = new Date((unixSeconds + timezoneOffsetSeconds) * 1000)
  const year = shifted.getUTCFullYear()
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0')
  const day = String(shifted.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** คำนวณชั่วโมงท้องถิ่น (0-23) ของเมืองปลายทาง เพื่อใช้เลือกไอคอนพยากรณ์ช่วงใกล้เที่ยง */
function toCityHour(unixSeconds, timezoneOffsetSeconds = 0) {
  const shifted = new Date((unixSeconds + timezoneOffsetSeconds) * 1000)
  return shifted.getUTCHours()
}

/** แปลง HTTP status ของ OpenWeatherMap (401, 404, 429) เป็น ApiServiceError พร้อมข้อความภาษาไทย */
function mapWeatherHttpError(status, payload, city) {
  const detail = payload?.message ? ` (${payload.message})` : ''
  if (status === 401) {
    return new ApiServiceError(
      `API Key ของ OpenWeatherMap ไม่ถูกต้องหรือยังไม่เปิดใช้งาน${detail}`,
      { code: API_ERROR_CODES.UNAUTHORIZED, service: 'weather', status },
    )
  }
  if (status === 404) {
    return new ApiServiceError(
      `ไม่พบข้อมูลสภาพอากาศของเมือง "${city}" กรุณาลองตรวจสอบชื่อเมืองอีกครั้ง`,
      { code: API_ERROR_CODES.CITY_NOT_FOUND, service: 'weather', status },
    )
  }
  if (status === 429) {
    return new ApiServiceError(
      'เรียกใช้งาน OpenWeatherMap เกินโควตาชั่วคราว กรุณารอสักครู่แล้วลองใหม่',
      { code: API_ERROR_CODES.RATE_LIMIT, service: 'weather', status },
    )
  }
  return new ApiServiceError(
    `ไม่สามารถดึงข้อมูลสภาพอากาศได้ในขณะนี้${detail}`,
    { code: API_ERROR_CODES.API_ERROR, service: 'weather', status },
  )
}

/** ยิง fetch ไปยัง URL ที่กำหนด พร้อมดัก AbortError, ปัญหาเครือข่าย และแปลง Error HTTP ให้เป็นมาตรฐานเดียว */
async function fetchJson(url, city, signal) {
  let response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error
    }
    throw new ApiServiceError(
      'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์สภาพอากาศได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือ Vite Proxy',
      { code: API_ERROR_CODES.NETWORK_ERROR, service: 'weather' },
    )
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    throw mapWeatherHttpError(response.status, payload, city)
  }

  return payload
}

/** แปลงข้อมูลเมืองจาก OpenWeatherMap Geocoding API โดยดึงชื่อไทยจาก local_names.th เป็นหลัก (ถ้าไม่มีใช้ชื่ออังกฤษ) */
function normalizeGeoResult(item) {
  const lat = Number(item?.lat)
  const lon = Number(item?.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null

  const name = typeof item?.name === 'string' ? item.name.trim() : ''
  const thaiName =
    typeof item?.local_names?.th === 'string' ? item.local_names.th.trim() : ''

  if (!name && !thaiName) return null

  return {
    id: `${lat.toFixed(4)},${lon.toFixed(4)}`,
    name: name || thaiName,
    displayName: thaiName || name,
    country: typeof item?.country === 'string' ? item.country.trim() : '',
    state: typeof item?.state === 'string' ? item.state.trim() : '',
    lat,
    lon,
  }
}

/**
 * ค้นหารายชื่อเมืองทั่วโลกจาก OpenWeatherMap Direct Geocoding (`/geo/1.0/direct`)
 * รองรับทั้งภาษาไทยและภาษาอังกฤษ คืนค่าเป็นรายการที่ไม่ซ้ำกันพร้อมชื่อภาษาไทยจาก `local_names.th`
 */
export async function searchCities(
  query,
  { limit = 5, allowShortQuery = false, signal } = {},
) {
  const cleaned = String(query || '').trim().replace(/\s+/g, ' ')
  if (!cleaned || (!allowShortQuery && cleaned.length < 2)) {
    return []
  }

  const apiKey = getOpenWeatherApiKey()
  const cacheKey = `${cleaned.toLowerCase()}::${limit}`
  const cached = geoCache.get(cacheKey)
  if (cached && Date.now() - cached.fetchedAt < GEO_CACHE_TTL_MS) {
    return cached.items
  }

  const params = new URLSearchParams({
    q: cleaned,
    limit: String(limit),
    appid: apiKey,
  })

  const rawList = await fetchJson(
    `${API_ENDPOINTS.WEATHER_GEO_DIRECT}?${params.toString()}`,
    cleaned,
    signal,
  )

  const seen = new Set()
  const items = []
  if (Array.isArray(rawList)) {
    for (const rawItem of rawList) {
      const normalized = normalizeGeoResult(rawItem)
      if (!normalized) continue
      const dedupeKey = `${normalized.name.toLowerCase()}::${normalized.state.toLowerCase()}::${normalized.country.toLowerCase()}`
      if (seen.has(dedupeKey)) continue
      seen.add(dedupeKey)
      items.push(normalized)
    }
  }

  geoCache.set(cacheKey, { items, fetchedAt: Date.now() })
  return items
}

/**
 * แปลง JSON ดิบจาก OpenWeatherMap 2.5 (`/weather` และ `/forecast`) เป็นโครงสร้างสำหรับ Bento UI
 * แปลงความเร็วลม m/s -> km/h (* 3.6), ทัศนวิสัย เมตร -> กม. และจัดกลุ่มพยากรณ์ทุก 3 ชม. เป็น 5 วันท้องถิ่น
 */
export function normalizeWeatherResponse(currentRaw, forecastRaw, locationMeta = null) {
  const timezone = currentRaw?.timezone ?? forecastRaw?.city?.timezone ?? 0
  const currentWeather = currentRaw?.weather?.[0] ?? {}
  const forecastList = Array.isArray(forecastRaw?.list) ? forecastRaw.list : []

  const name = locationMeta?.name || currentRaw?.name || forecastRaw?.city?.name || 'Unknown'
  const displayName = locationMeta?.displayName || name
  const lat = locationMeta?.lat ?? currentRaw?.coord?.lat ?? null
  const lon = locationMeta?.lon ?? currentRaw?.coord?.lon ?? null
  const locationId =
    locationMeta?.id ||
    (typeof lat === 'number' && typeof lon === 'number'
      ? `${lat.toFixed(4)},${lon.toFixed(4)}`
      : name.toLowerCase())

  const current = {
    locationId,
    name,
    displayName,
    country: locationMeta?.country || currentRaw?.sys?.country || forecastRaw?.city?.country || '',
    state: locationMeta?.state || '',
    lat,
    lon,
    dt: currentRaw?.dt ?? Math.floor(Date.now() / 1000),
    timezone,
    sunrise: currentRaw?.sys?.sunrise ?? forecastRaw?.city?.sunrise ?? null,
    sunset: currentRaw?.sys?.sunset ?? forecastRaw?.city?.sunset ?? null,
    temp: Math.round(currentRaw?.main?.temp ?? 0),
    feelsLike: Math.round(currentRaw?.main?.feels_like ?? currentRaw?.main?.temp ?? 0),
    tempMin: Math.round(currentRaw?.main?.temp_min ?? currentRaw?.main?.temp ?? 0),
    tempMax: Math.round(currentRaw?.main?.temp_max ?? currentRaw?.main?.temp ?? 0),
    humidity: currentRaw?.main?.humidity ?? 0,
    pressure: currentRaw?.main?.pressure ?? 0,
    visibilityKm:
      typeof currentRaw?.visibility === 'number'
        ? Number((currentRaw.visibility / 1000).toFixed(1))
        : null,
    windSpeedKmh:
      typeof currentRaw?.wind?.speed === 'number'
        ? Math.round(currentRaw.wind.speed * 3.6)
        : 0,
    windDeg: currentRaw?.wind?.deg ?? 0,
    clouds: currentRaw?.clouds?.all ?? 0,
    conditionId: currentWeather.id ?? 800,
    conditionMain: currentWeather.main ?? 'Clear',
    description: currentWeather.description ?? 'ท้องฟ้าโปร่ง',
    icon: currentWeather.icon ?? '01d',
  }

  const hourly = forecastList.slice(0, 8).map((item) => {
    const w = item?.weather?.[0] ?? {}
    return {
      dt: item?.dt ?? 0,
      dtTxt: item?.dt_txt ?? '',
      timezone,
      temp: Math.round(item?.main?.temp ?? 0),
      feelsLike: Math.round(item?.main?.feels_like ?? item?.main?.temp ?? 0),
      popPercent: Math.round((item?.pop ?? 0) * 100),
      windSpeedKmh:
        typeof item?.wind?.speed === 'number' ? Math.round(item.wind.speed * 3.6) : 0,
      conditionMain: w.main ?? 'Clear',
      description: w.description ?? '',
      icon: w.icon ?? '01d',
    }
  })

  const groupedByDay = new Map()
  for (const item of forecastList) {
    if (typeof item?.dt !== 'number') continue
    const dateKey = toCityDateKey(item.dt, timezone)
    const hour = toCityHour(item.dt, timezone)
    const tempMin = item?.main?.temp_min ?? item?.main?.temp ?? 0
    const tempMax = item?.main?.temp_max ?? item?.main?.temp ?? 0
    const popPercent = Math.round((item?.pop ?? 0) * 100)
    const w = item?.weather?.[0] ?? {}
    const distanceFromNoon = Math.abs(hour - 12)

    if (!groupedByDay.has(dateKey)) {
      groupedByDay.set(dateKey, {
        dateKey,
        dt: item.dt,
        timezone,
        tempMin,
        tempMax,
        maxPopPercent: popPercent,
        icon: w.icon ?? '01d',
        description: w.description ?? '',
        conditionMain: w.main ?? 'Clear',
        _noonDistance: distanceFromNoon,
      })
    } else {
      const entry = groupedByDay.get(dateKey)
      entry.tempMin = Math.min(entry.tempMin, tempMin)
      entry.tempMax = Math.max(entry.tempMax, tempMax)
      entry.maxPopPercent = Math.max(entry.maxPopPercent, popPercent)
      // เลือกช่วงเวลาที่ใกล้ 12:00 น. ของเมืองนั้นที่สุดมาเป็นไอคอนและคำอธิบายตัวแทนของวัน
      if (distanceFromNoon < entry._noonDistance) {
        entry.dt = item.dt
        entry.icon = w.icon ?? entry.icon
        entry.description = w.description ?? entry.description
        entry.conditionMain = w.main ?? entry.conditionMain
        entry._noonDistance = distanceFromNoon
      }
    }
  }

  const daily = Array.from(groupedByDay.values())
    .slice(0, 5)
    .map(({ _noonDistance, ...day }) => ({
      ...day,
      tempMin: Math.round(day.tempMin),
      tempMax: Math.round(day.tempMax),
    }))

  return {
    current,
    hourly,
    daily,
    fetchedAt: Date.now(),
  }
}

/**
 * ดึงข้อมูลอากาศปัจจุบันและพยากรณ์ 5 วันผ่าน Proxy `/api/weather` โดยใช้พิกัด `lat`/`lon`
 * หากส่งมาเป็นชื่อเมือง (string) ระบบจะแปลงเป็นพิกัดและชื่อไทยผ่าน Geocoding API ก่อนอัตโนมัติ
 */
export async function fetchWeatherByCity(
  cityOrLocation = 'Bangkok',
  { forceRefresh = false, signal } = {},
) {
  const apiKey = getOpenWeatherApiKey()

  let resolvedLocation = null
  if (
    cityOrLocation &&
    typeof cityOrLocation === 'object' &&
    Number.isFinite(Number(cityOrLocation.lat)) &&
    Number.isFinite(Number(cityOrLocation.lon))
  ) {
    const lat = Number(cityOrLocation.lat)
    const lon = Number(cityOrLocation.lon)
    resolvedLocation = {
      id: cityOrLocation.id || `${lat.toFixed(4)},${lon.toFixed(4)}`,
      name: cityOrLocation.name || 'Unknown',
      displayName: cityOrLocation.displayName || cityOrLocation.name || 'Unknown',
      country: cityOrLocation.country || '',
      state: cityOrLocation.state || '',
      lat,
      lon,
    }
  } else {
    const queryText = String(cityOrLocation || 'Bangkok').trim() || 'Bangkok'
    const matches = await searchCities(queryText, {
      limit: 1,
      allowShortQuery: true,
      signal,
    })
    if (matches.length === 0) {
      throw new ApiServiceError(
        `ไม่พบข้อมูลสภาพอากาศของเมือง "${queryText}" กรุณาลองตรวจสอบชื่อเมืองอีกครั้ง`,
        { code: API_ERROR_CODES.CITY_NOT_FOUND, service: 'weather', status: 404 },
      )
    }
    resolvedLocation = matches[0]
  }

  const cacheKey = `${resolvedLocation.lat.toFixed(3)},${resolvedLocation.lon.toFixed(3)}`
  if (!forceRefresh) {
    const cached = weatherCache.get(cacheKey)
    if (cached && Date.now() - cached.fetchedAt < WEATHER_CACHE_TTL_MS) {
      return cached
    }
  }

  const params = new URLSearchParams({
    lat: String(resolvedLocation.lat),
    lon: String(resolvedLocation.lon),
    units: 'metric',
    lang: 'th',
    appid: apiKey,
  })

  const currentUrl = `${API_ENDPOINTS.WEATHER_BASE}/weather?${params.toString()}`
  const forecastUrl = `${API_ENDPOINTS.WEATHER_BASE}/forecast?${params.toString()}`

  const [currentRaw, forecastRaw] = await Promise.all([
    fetchJson(currentUrl, resolvedLocation.displayName, signal),
    fetchJson(forecastUrl, resolvedLocation.displayName, signal),
  ])

  const normalized = normalizeWeatherResponse(currentRaw, forecastRaw, resolvedLocation)
  weatherCache.set(cacheKey, normalized)
  return normalized
}

/** ล้างแคชข้อมูลสภาพอากาศและแคชการค้นหาเมืองทั้งหมดในหน่วยความจำ */
export function clearWeatherCache() {
  weatherCache.clear()
  geoCache.clear()
}
