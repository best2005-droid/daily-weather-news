import {
  API_ENDPOINTS,
  API_ERROR_CODES,
  ApiServiceError,
  getSerpApiKey,
} from './apiConfig'

// แคชรายการข่าวไว้ 10 นาทีทั้งใน Memory และ sessionStorage เพื่อประหยัดโควตา Free Tier ของ SerpApi
const NEWS_CACHE_TTL_MS = 10 * 60 * 1000
const SESSION_CACHE_PREFIX = 'dwn_news_cache_v1:'
const newsMemoryCache = new Map()

/** อ่านแคชข่าวจาก sessionStorage และลบทิ้งอัตโนมัติหากเกินอายุ NEWS_CACHE_TTL_MS */
function readSessionCache(cacheKey) {
  try {
    if (typeof window === 'undefined') return null
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${cacheKey}`)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.fetchedAt !== 'number') return null
    if (Date.now() - parsed.fetchedAt >= NEWS_CACHE_TTL_MS) {
      window.sessionStorage.removeItem(`${SESSION_CACHE_PREFIX}${cacheKey}`)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

/** บันทึกแคชข่าวลง sessionStorage โดยดัก error กรณีพื้นที่เต็มหรือถูกปิดสิทธิ์ใช้งาน */
function writeSessionCache(cacheKey, data) {
  try {
    if (typeof window === 'undefined') return
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${cacheKey}`, JSON.stringify(data))
  } catch {
    // ข้าม error เมื่อพื้นที่เต็มหรือเบราว์เซอร์บล็อก storage ในโหมดจำกัดสิทธิ์
  }
}

/** ปรับข้อมูลสำนักข่าวจาก SerpApi (ซึ่งอาจส่งมาเป็น string หรือ object) ให้เป็น `{ name, icon }` เสมอ */
function normalizeSource(source) {
  if (!source) {
    return { name: 'แหล่งข่าวไม่ระบุ', icon: '' }
  }
  if (typeof source === 'string') {
    return { name: source, icon: '' }
  }
  return {
    name: source.name || 'แหล่งข่าวไม่ระบุ',
    icon: source.icon || '',
  }
}

/** สร้างรหัสข่าวเฉพาะจาก URL ต้นทาง (หรือ fallback จากหัวข้อและวันที่) เพื่อใช้อ้างอิงตอน Bookmark */
function buildArticleId(article, fallbackIndex) {
  if (article?.link) {
    return article.link
  }
  return `${article?.title || 'article'}-${article?.date || fallbackIndex}`
}

/** แปลงข้อมูลข่าว 1 ชิ้นจากโครงสร้างดิบของ Google News ให้อยู่ในรูปแบบมาตรฐานสำหรับ UI */
function normalizeSingleArticle(raw, index, categoryLabel = '') {
  const source = normalizeSource(raw?.source)
  return {
    id: buildArticleId(raw, index),
    position: raw?.position ?? index + 1,
    title: raw?.title || 'ไม่มีพาดหัวข่าว',
    link: raw?.link || '',
    source,
    date: raw?.date || '',
    publishedAt: raw?.published_at || raw?.iso_date || '',
    thumbnail: raw?.thumbnail || raw?.thumbnail_small || '',
    snippet: raw?.snippet || '',
    category: categoryLabel,
    stories: [],
  }
}

/**
 * แปลงรายการ `news_results` จาก SerpApi ให้เป็นรูปแบบเดียวกัน
 * รองรับทั้งข่าวเดี่ยว (`highlight` หรือรายการตรง) และกลุ่มข่าวที่มีข่าวย่อย (`stories`)
 */
export function normalizeNewsResults(rawResults = [], categoryLabel = '') {
  if (!Array.isArray(rawResults)) return []

  const normalized = []
  rawResults.forEach((item, index) => {
    if (!item || typeof item !== 'object') return

    const primaryRaw = item.highlight && typeof item.highlight === 'object' ? item.highlight : item
    if (!primaryRaw.title && !primaryRaw.link) return

    const primary = normalizeSingleArticle(primaryRaw, index, categoryLabel)
    if (!primary.thumbnail && item.thumbnail) {
      primary.thumbnail = item.thumbnail
    }

    if (Array.isArray(item.stories) && item.stories.length > 0) {
      primary.stories = item.stories
        .filter((story) => story && (story.title || story.link))
        .map((story, storyIndex) => normalizeSingleArticle(story, storyIndex, categoryLabel))
    }

    normalized.push(primary)
  })

  return normalized
}

/** ดึงรายการหมวดหมู่ข่าวภาษาไทย (`menu_links` ที่มี `topic_token`) จากผลลัพธ์หน้าแรกของ Google News */
export function normalizeMenuLinks(rawMenuLinks = []) {
  if (!Array.isArray(rawMenuLinks)) return []
  return rawMenuLinks
    .filter((item) => item && typeof item.title === 'string' && typeof item.topic_token === 'string' && item.topic_token.trim().length > 0)
    .map((item) => ({
      title: item.title.trim(),
      topicToken: item.topic_token.trim(),
    }))
}

/** แปลงข้อผิดพลาดจาก SerpApi (เช่น Key ผิด หรือโควตาหมด) ให้เป็น ApiServiceError พร้อมข้อความภาษาไทย */
function mapSerpApiError(status, payload) {
  const rawError = typeof payload?.error === 'string' ? payload.error : ''
  const lower = rawError.toLowerCase()

  if (status === 401 || status === 403 || lower.includes('invalid api key') || lower.includes('api key')) {
    return new ApiServiceError(
      `API Key ของ SerpApi ไม่ถูกต้องหรือหมดสิทธิ์ใช้งาน${rawError ? ` (${rawError})` : ''}`,
      { code: API_ERROR_CODES.UNAUTHORIZED, service: 'news', status },
    )
  }

  if (status === 429 || lower.includes('out of searches') || lower.includes('rate limit')) {
    return new ApiServiceError(
      `โควตาการค้นหาของ SerpApi เต็มหรือถูกจำกัดชั่วคราว${rawError ? ` (${rawError})` : ''}`,
      { code: API_ERROR_CODES.RATE_LIMIT, service: 'news', status },
    )
  }

  return new ApiServiceError(
    `ไม่สามารถดึงข้อมูลข่าวสารจาก SerpApi ได้ในขณะนี้${rawError ? ` (${rawError})` : ''}`,
    { code: API_ERROR_CODES.API_ERROR, service: 'news', status },
  )
}

/**
 * ดึงข่าวรายวันภาษาไทย (หน้าแรก, หมวดหมู่จาก `topicToken`, หรือค้นหาด้วย `query`) ผ่าน Proxy `/api/serpapi`
 * ตามกติกาของ SerpApi ห้ามส่ง `q` พร้อม `topic_token` ดังนั้นถ้ามี `query` ระบบจะเคลียร์ `topicToken` ออกอัตโนมัติ
 */
export async function fetchDailyNews({
  topicToken = '',
  query = '',
  categoryLabel = '',
  forceRefresh = false,
  signal,
} = {}) {
  const apiKey = getSerpApiKey()
  const cleanQuery = String(query || '').trim()
  const cleanTopicToken = cleanQuery ? '' : String(topicToken || '').trim()
  const cacheKey = cleanQuery
    ? `q:${cleanQuery.toLowerCase()}`
    : cleanTopicToken
      ? `topic:${cleanTopicToken}`
      : 'home:th'

  if (!forceRefresh) {
    const memCached = newsMemoryCache.get(cacheKey)
    if (memCached && Date.now() - memCached.fetchedAt < NEWS_CACHE_TTL_MS) {
      return memCached
    }

    const sessionCached = readSessionCache(cacheKey)
    if (sessionCached) {
      newsMemoryCache.set(cacheKey, sessionCached)
      return sessionCached
    }
  }

  const params = new URLSearchParams({
    engine: 'google_news',
    gl: 'th',
    hl: 'th',
    api_key: apiKey,
  })

  if (cleanQuery) {
    params.set('q', cleanQuery)
  } else if (cleanTopicToken) {
    params.set('topic_token', cleanTopicToken)
  }

  let response
  try {
    response = await fetch(`${API_ENDPOINTS.SERPAPI_SEARCH}?${params.toString()}`, { signal })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error
    }
    throw new ApiServiceError(
      'ไม่สามารถเชื่อมต่อ SerpApi Google News ได้ กรุณาตรวจสอบอินเทอร์เน็ตหรือ Vite Proxy',
      { code: API_ERROR_CODES.NETWORK_ERROR, service: 'news' },
    )
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok || payload?.error) {
    throw mapSerpApiError(response.status, payload)
  }

  const result = {
    articles: normalizeNewsResults(payload?.news_results, categoryLabel),
    menuLinks: normalizeMenuLinks(payload?.menu_links),
    fetchedAt: Date.now(),
  }

  newsMemoryCache.set(cacheKey, result)
  writeSessionCache(cacheKey, result)
  return result
}

/** ล้างแคชข่าวทั้งหมดทั้งใน Memory และ sessionStorage */
export function clearNewsCache() {
  newsMemoryCache.clear()
  try {
    if (typeof window === 'undefined') return
    const keysToRemove = []
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i)
      if (key && key.startsWith(SESSION_CACHE_PREFIX)) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach((key) => window.sessionStorage.removeItem(key))
  } catch {
    // ข้าม error หากเข้าถึง sessionStorage ไม่ได้
  }
}
