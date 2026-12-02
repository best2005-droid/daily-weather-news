export const DEFAULT_CITY = 'Bangkok'

export const DEFAULT_FAVORITE_CITIES = ['Bangkok', 'Chiang Mai', 'Phuket']

/** รายชื่อเมืองแนะนำสำหรับปุ่มเลือกด่วนในช่องค้นหาสภาพอากาศ */
export const QUICK_CITIES = [
  { query: 'Bangkok', label: 'กรุงเทพมหานคร', country: 'TH' },
  { query: 'Chiang Mai', label: 'เชียงใหม่', country: 'TH' },
  { query: 'Phuket', label: 'ภูเก็ต', country: 'TH' },
  { query: 'Khon Kaen', label: 'ขอนแก่น', country: 'TH' },
  { query: 'Tokyo', label: 'โตเกียว', country: 'JP' },
  { query: 'London', label: 'ลอนดอน', country: 'GB' },
]

// แปลงชื่อเมืองภาษาไทยและชื่อย่อที่พบบ่อยเป็นชื่อเมืองมาตรฐานที่ OpenWeatherMap ค้นหาได้แม่นยำ
const THAI_CITY_QUERY_MAP = {
  กรุงเทพ: 'Bangkok',
  'กรุงเทพฯ': 'Bangkok',
  กรุงเทพมหานคร: 'Bangkok',
  กทม: 'Bangkok',
  'กทม.': 'Bangkok',
  เชียงใหม่: 'Chiang Mai',
  ภูเก็ต: 'Phuket',
  ขอนแก่น: 'Khon Kaen',
  ชลบุรี: 'Chon Buri',
  พัทยา: 'Pattaya',
  หาดใหญ่: 'Hat Yai',
  เชียงราย: 'Chiang Rai',
  นครราชสีมา: 'Nakhon Ratchasima',
  โคราช: 'Nakhon Ratchasima',
  สงขลา: 'Songkhla',
  กระบี่: 'Krabi',
  สุราษฎร์ธานี: 'Surat Thani',
  อุดรธานี: 'Udon Thani',
  อุบลราชสีมา: 'Ubon Ratchathani',
  โตเกียว: 'Tokyo',
  โอซาก้า: 'Osaka',
  เกียวโต: 'Kyoto',
  โซล: 'Seoul',
  สิงคโปร์: 'Singapore',
  ลอนดอน: 'London',
  ปารีส: 'Paris',
  นิวยอร์ก: 'New York',
  ซิดนีย์: 'Sydney',
  ฮ่องกง: 'Hong Kong',
  ไทเป: 'Taipei',
}

// ชื่อเมืองภาษาไทยสำหรับแสดงผลบนการ์ดคู่กับชื่อสากลจาก OpenWeatherMap
const DISPLAY_THAI_CITY_NAMES = {
  bangkok: 'กรุงเทพมหานคร',
  'chiang mai': 'เชียงใหม่',
  phuket: 'ภูเก็ต',
  'khon kaen': 'ขอนแก่น',
  'chon buri': 'ชลบุรี',
  pattaya: 'พัทยา',
  'hat yai': 'หาดใหญ่',
  'chiang rai': 'เชียงราย',
  'nakhon ratchasima': 'นครราชสีมา',
  songkhla: 'สงขลา',
  krabi: 'กระบี่',
  'surat thani': 'สุราษฎร์ธานี',
  'udon thani': 'อุดรธานี',
  'ubon ratchathani': 'อุบลราชสีมา',
  tokyo: 'โตเกียว',
  osaka: 'โอซาก้า',
  kyoto: 'เกียวโต',
  seoul: 'โซล',
  singapore: 'สิงคโปร์',
  london: 'ลอนดอน',
  paris: 'ปารีส',
  'new york': 'นิวยอร์ก',
  sydney: 'ซิดนีย์',
  'hong kong': 'ฮ่องกง',
  taipei: 'ไทเป',
}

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

/** แปลงคำค้นหาเมืองจากผู้ใช้ (รองรับชื่อไทย/ชื่อย่อ) เป็นชื่อเมืองที่ส่งให้ OpenWeatherMap ได้ตรงจุด */
export function resolveCityQuery(input) {
  const cleaned = String(input || '').trim().replace(/\s+/g, ' ')
  if (!cleaned) return DEFAULT_CITY
  return THAI_CITY_QUERY_MAP[cleaned] || cleaned
}

/** คืนชื่อเมืองภาษาไทยที่อ่านง่าย (หากรู้จัก) มิฉะนั้นคืนชื่อที่ API ตอบกลับมาโดยตรง */
export function getDisplayCityName(apiName, fallbackQuery = '') {
  const key = String(apiName || fallbackQuery || '').trim().toLowerCase()
  return DISPLAY_THAI_CITY_NAMES[key] || apiName || fallbackQuery || 'กรุงเทพมหานคร'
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
