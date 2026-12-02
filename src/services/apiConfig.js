/** เส้นทาง Proxy ภายในที่ vite.config.js ส่งต่อไปยัง API จริงทั้งตอน dev และ preview */
export const API_ENDPOINTS = {
  WEATHER_BASE: '/api/weather/data/2.5',
  WEATHER_GEO_DIRECT: '/api/weather/geo/1.0/direct',
  SERPAPI_SEARCH: '/api/serpapi/search.json',
}

/** รหัส Error มาตรฐาน เพื่อให้ชั้น UI แยกแสดงวิธีแก้ไขได้ตรงจุด (เช่น ขาด Key, ไม่พบเมือง, โควตาเต็ม) */
export const API_ERROR_CODES = {
  MISSING_API_KEY: 'MISSING_API_KEY',
  CITY_NOT_FOUND: 'CITY_NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  RATE_LIMIT: 'RATE_LIMIT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  API_ERROR: 'API_ERROR',
}

/** คลาส Error เฉพาะของ Service Layer ที่พกรหัส error code, ชื่อบริการ และ HTTP status ไปด้วย */
export class ApiServiceError extends Error {
  constructor(message, { code = API_ERROR_CODES.API_ERROR, service = 'api', status = null } = {}) {
    super(message)
    this.name = 'ApiServiceError'
    this.code = code
    this.service = service
    this.status = status
  }
}

/** อ่านค่าตัวแปรสภาพแวดล้อมของ Vite และตัดช่องว่างหัว-ท้ายออกอย่างปลอดภัย */
function readEnvValue(key) {
  const raw = import.meta.env?.[key]
  return typeof raw === 'string' ? raw.trim() : ''
}

/** ตรวจสอบว่าตั้งค่า API Key ทั้ง 2 ตัวใน .env ครบหรือไม่ เพื่อให้ Header/App แสดงสถานะได้ถูกต้อง */
export function getApiKeyStatus() {
  const hasWeatherKey = readEnvValue('VITE_OPENWEATHER_API_KEY').length > 0
  const hasNewsKey = readEnvValue('VITE_SERPAPI_KEY').length > 0
  const missingKeys = []

  if (!hasWeatherKey) {
    missingKeys.push('VITE_OPENWEATHER_API_KEY')
  }
  if (!hasNewsKey) {
    missingKeys.push('VITE_SERPAPI_KEY')
  }

  return {
    hasWeatherKey,
    hasNewsKey,
    isConfigured: hasWeatherKey && hasNewsKey,
    missingKeys,
  }
}

/** ดึง API Key ของ OpenWeatherMap หรือโยน ApiServiceError (MISSING_API_KEY) หากยังไม่ได้ตั้งค่า */
export function getOpenWeatherApiKey() {
  const key = readEnvValue('VITE_OPENWEATHER_API_KEY')
  if (!key) {
    throw new ApiServiceError(
      'ยังไม่ได้ตั้งค่า VITE_OPENWEATHER_API_KEY ในไฟล์ .env กรุณาเพิ่ม API Key ของ OpenWeatherMap แล้วรีสตาร์ทเซิร์ฟเวอร์',
      { code: API_ERROR_CODES.MISSING_API_KEY, service: 'weather' },
    )
  }
  return key
}

/** ดึง API Key ของ SerpApi หรือโยน ApiServiceError (MISSING_API_KEY) หากยังไม่ได้ตั้งค่า */
export function getSerpApiKey() {
  const key = readEnvValue('VITE_SERPAPI_KEY')
  if (!key) {
    throw new ApiServiceError(
      'ยังไม่ได้ตั้งค่า VITE_SERPAPI_KEY ในไฟล์ .env กรุณาเพิ่ม API Key ของ SerpApi แล้วรีสตาร์ทเซิร์ฟเวอร์',
      { code: API_ERROR_CODES.MISSING_API_KEY, service: 'news' },
    )
  }
  return key
}
