export const DEFAULT_CITY = 'Bangkok'

export const DEFAULT_FAVORITE_CITIES = []

const THAI_SHORT_WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']
const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
]

const THAI_WIND_DIRECTIONS = [
  'เหนือ',
  'ตะวันออกเฉียงเหนือ',
  'ตะวันออก',
  'ตะวันออกเฉียงใต้',
  'ใต้',
  'ตะวันตกเฉียงใต้',
  'ตะวันตก',
  'ตะวันตกเฉียงเหนือ',
]

/** สร้างข้อความย่อยใต้ชื่อเมือง (เช่น "Bangkok, TH" หรือ "Hokkaido, JP") โดยไม่ซ้ำกับชื่อหลัก */
export function formatLocationSubtitle({
  name = '',
  displayName = '',
  state = '',
  country = '',
} = {}) {
  const parts = []
  const primaryLower = String(displayName || name || '').trim().toLowerCase()
  const englishName = String(name || '').trim()
  const cleanState = String(state || '').trim()
  const cleanCountry = String(country || '').trim()

  if (englishName && englishName.toLowerCase() !== primaryLower) {
    parts.push(englishName)
  }
  if (
    cleanState &&
    cleanState.toLowerCase() !== primaryLower &&
    cleanState.toLowerCase() !== englishName.toLowerCase()
  ) {
    parts.push(cleanState)
  }
  if (cleanCountry) {
    parts.push(cleanCountry)
  }

  return parts.join(', ')
}

/** แปลง Unix timestamp เป็นเวลา HH:mm ตาม Timezone ของเมืองปลายทาง */
export function formatCityTime(unixSeconds, timezoneOffsetSeconds = 0) {
  if (typeof unixSeconds !== 'number' || Number.isNaN(unixSeconds)) {
    return '--:--'
  }
  const shifted = new Date((unixSeconds + timezoneOffsetSeconds) * 1000)
  const hours = String(shifted.getUTCHours()).padStart(2, '0')
  const minutes = String(shifted.getUTCMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

/** สร้างป้ายชื่อวันภาษาไทย (วันนี้, พรุ่งนี้, หรือวันย่อ + วันที่) ตาม Timezone ของเมืองปลายทาง */
export function formatCityDayLabel(dt, timezoneOffsetSeconds = 0, index = 0) {
  if (index === 0) return 'วันนี้'
  if (index === 1) return 'พรุ่งนี้'
  if (typeof dt !== 'number' || Number.isNaN(dt)) return '-'

  const shifted = new Date((dt + timezoneOffsetSeconds) * 1000)
  const weekday = THAI_SHORT_WEEKDAYS[shifted.getUTCDay()] || ''
  const day = shifted.getUTCDate()
  const month = THAI_SHORT_MONTHS[shifted.getUTCMonth()] || ''
  return `${weekday} ${day} ${month}`
}

/** แปลงองศาทิศทางลม (0-360) เป็นชื่อทิศ 8 ทิศภาษาไทย */
export function formatWindDirection(deg) {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return 'ไม่ระบุทิศ'
  const normalized = ((deg % 360) + 360) % 360
  const idx = Math.round(normalized / 45) % 8
  return `ลม${THAI_WIND_DIRECTIONS[idx]}`
}

/** สรุประดับความชื้นสัมพัทธ์เป็นข้อความสั้นภาษาไทย */
export function getHumidityLabel(humidity) {
  if (typeof humidity !== 'number') return 'ไม่ระบุ'
  if (humidity >= 75) return 'อากาศชื้นสูง'
  if (humidity >= 45) return 'ความชื้นสบายตัว'
  return 'อากาศค่อนข้างแห้ง'
}

/** สรุประดับทัศนวิสัย (กม.) เป็นข้อความสั้นภาษาไทย */
export function getVisibilityLabel(visibilityKm) {
  if (typeof visibilityKm !== 'number') return 'ไม่มีข้อมูล'
  if (visibilityKm >= 8) return 'ท้องฟ้าแจ่มใสดี'
  if (visibilityKm >= 4) return 'ทัศนวิสัยปานกลาง'
  return 'ทัศนวิสัยจำกัด'
}

/** แปลงเวลาที่ดึงข้อมูลล่าสุด (ms) เป็นข้อความภาษาไทยตามเวลาเครื่อง */
export function formatUpdatedAt(timestampMs) {
  if (typeof timestampMs !== 'number') return ''
  const date = new Date(timestampMs)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `อัปเดต ${hours}:${minutes} น.`
}
