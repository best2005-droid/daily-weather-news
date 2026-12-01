export const API_ENDPOINTS = {
  WEATHER_BASE: '/api/weather/data/2.5',
  SERPAPI_SEARCH: '/api/serpapi/search.json',
}

export const API_ERROR_CODES = {
  MISSING_API_KEY: 'MISSING_API_KEY',
  CITY_NOT_FOUND: 'CITY_NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  RATE_LIMIT: 'RATE_LIMIT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  API_ERROR: 'API_ERROR',
}

export class ApiServiceError extends Error {
  constructor(message, { code = API_ERROR_CODES.API_ERROR, service = 'api', status = null } = {}) {
    super(message)
    this.name = 'ApiServiceError'
    this.code = code
    this.service = service
    this.status = status
  }
}

function readEnvValue(key) {
  const raw = import.meta.env?.[key]
  return typeof raw === 'string' ? raw.trim() : ''
}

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
