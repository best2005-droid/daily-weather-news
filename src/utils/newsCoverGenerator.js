/** หมวดหมู่ข่าวสำรองกรณีผลลัพธ์หน้าแรกจาก SerpApi ไม่มี menu_links ส่งมา */
export const FALLBACK_NEWS_CATEGORIES = [
  { title: 'เทคโนโลยี', topicToken: '', fallbackQuery: 'เทคโนโลยี' },
  { title: 'ธุรกิจ', topicToken: '', fallbackQuery: 'เศรษฐกิจ ธุรกิจ' },
  { title: 'กีฬา', topicToken: '', fallbackQuery: 'กีฬา' },
  { title: 'บันเทิง', topicToken: '', fallbackQuery: 'บันเทิง' },
  { title: 'สุขภาพ', topicToken: '', fallbackQuery: 'สุขภาพ' },
  { title: 'ต่างประเทศ', topicToken: '', fallbackQuery: 'ข่าวต่างประเทศ' },
]

// ชุดสีสไตล์ Modern Editorial สำหรับสร้างภาพปก SVG สำรองแต่ละหมวดหมู่
const EDITORIAL_PALETTES = [
  { bg: '#1E293B', accent: '#F59E0B', grid: '#334155', badgeBg: '#0F172A', text: '#F8FAFC' },
  { bg: '#1F2421', accent: '#10B981', grid: '#2D3A33', badgeBg: '#111614', text: '#F3F7F5' },
  { bg: '#2B1F22', accent: '#F43F5E', grid: '#443035', badgeBg: '#191113', text: '#FFF5F6' },
  { bg: '#1E222D', accent: '#38BDF8', grid: '#2F3647', badgeBg: '#12151C', text: '#F1F5F9' },
  { bg: '#29221A', accent: '#FB923C', grid: '#423629', badgeBg: '#1A1510', text: '#FAF7F2' },
  { bg: '#1F2029', accent: '#A78BFA', grid: '#323444', badgeBg: '#14151C', text: '#F5F3FF' },
]

const thaiShortDateTimeFormatter = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

/** คำนวณ hash อย่างง่ายเพื่อเลือกชุดสีให้การ์ดแต่ละใบคงที่ทุกครั้งที่เรนเดอร์ */
function hashString(input = '') {
  let hash = 0
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0
  }
  return hash
}

/** แปลงอักขระพิเศษ XML เพื่อความปลอดภัยก่อนแทรกลงใน SVG */
function escapeXml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** ตัดข้อความยาวไม่ให้ล้นออกจากกรอบ SVG */
function truncateText(text = '', maxLength = 36) {
  const cleaned = String(text || '').trim()
  if (cleaned.length <= maxLength) return cleaned
  return `${cleaned.slice(0, maxLength - 1)}…`
}

/**
 * สร้างภาพปก SVG สไตล์ Modern Editorial (อัตราส่วน 16:9) เป็น Data URI
 * ใช้เป็นภาพสำรองอัตโนมัติเมื่อข่าวจาก SerpApi ไม่มี thumbnail หรือโหลดรูปต้นทางไม่สำเร็จ
 */
export function buildEditorialCoverSvg({
  title = '',
  sourceName = '',
  category = '',
} = {}) {
  const seed = category || sourceName || title || 'Daily News'
  const palette = EDITORIAL_PALETTES[hashString(seed) % EDITORIAL_PALETTES.length]
  const safeCategory = escapeXml(truncateText(category || 'ข่าวรายวัน', 24))
  const safeSource = escapeXml(truncateText(sourceName || 'Daily Weather & News', 34))
  const safeHeadline = escapeXml(truncateText(title || 'รายงานข่าวประจำวัน', 44))

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${palette.grid}" stroke-width="1" opacity="0.45"/>
    </pattern>
  </defs>
  <rect width="800" height="450" fill="${palette.bg}"/>
  <rect width="800" height="450" fill="url(#grid)"/>
  <circle cx="700" cy="95" r="145" fill="${palette.accent}" opacity="0.16"/>
  <circle cx="670" cy="360" r="90" fill="${palette.accent}" opacity="0.1"/>
  <rect x="48" y="48" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <rect x="48" y="88" width="220" height="36" rx="18" fill="${palette.badgeBg}" stroke="${palette.accent}" stroke-opacity="0.45"/>
  <text x="68" y="111" fill="${palette.accent}" font-family="system-ui, sans-serif" font-size="16" font-weight="700">${safeCategory}</text>
  <text x="48" y="230" fill="${palette.text}" font-family="system-ui, sans-serif" font-size="30" font-weight="700">${safeHeadline}</text>
  <line x1="48" y1="340" x2="752" y2="340" stroke="${palette.grid}" stroke-width="1.5"/>
  <text x="48" y="382" fill="${palette.text}" opacity="0.82" font-family="system-ui, sans-serif" font-size="18" font-weight="600">${safeSource}</text>
  <text x="752" y="382" text-anchor="end" fill="${palette.accent}" font-family="system-ui, sans-serif" font-size="15" font-weight="600">EDITORIAL BRIEF</text>
</svg>`

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** จัดรูปแบบเวลาข่าวให้แสดงข้อความภาษาไทยจาก SerpApi โดยตรง หรือแปลง publishedAt หากไม่มี */
export function formatNewsDate(dateText = '', publishedAt = '') {
  const cleanDate = String(dateText || '').trim()
  if (cleanDate) return cleanDate

  if (publishedAt) {
    const parsed = new Date(publishedAt)
    if (!Number.isNaN(parsed.getTime())) {
      return thaiShortDateTimeFormatter.format(parsed)
    }
  }
  return 'วันนี้'
}
