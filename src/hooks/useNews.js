import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { fetchDailyNews } from '../services/newsService'
import { API_ERROR_CODES } from '../services/apiConfig'

const BOOKMARKED_NEWS_KEY = 'dwn_bookmarked_news'

/** กรองและจัดรูปแบบรายการข่าวที่บันทึกไว้ใน localStorage ให้ปลอดภัย */
function sanitizeBookmarks(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const cleaned = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const id = typeof item.id === 'string' ? item.id.trim() : ''
    const title = typeof item.title === 'string' ? item.title.trim() : ''
    if (!id || !title || seen.has(id)) continue
    seen.add(id)
    cleaned.push({
      id,
      title,
      link: typeof item.link === 'string' ? item.link : '',
      source: {
        name: item.source?.name || 'แหล่งข่าวไม่ระบุ',
        icon: item.source?.icon || '',
      },
      date: typeof item.date === 'string' ? item.date : '',
      publishedAt: typeof item.publishedAt === 'string' ? item.publishedAt : '',
      thumbnail: typeof item.thumbnail === 'string' ? item.thumbnail : '',
      snippet: typeof item.snippet === 'string' ? item.snippet : '',
      category: typeof item.category === 'string' ? item.category : '',
      stories: Array.isArray(item.stories) ? item.stories : [],
    })
  }
  return cleaned
}

/**
 * Custom Hook จัดการฟีดข่าวรายวันจาก SerpApi Google News, หมวดหมู่จาก menu_links, การค้นหา และข่าวที่บันทึกไว้
 * แยกตัวกรองของแท็บ "ที่บันทึกไว้" ออกจากการยิง API จริงเพื่อไม่ให้สิ้นเปลืองโควตา SerpApi
 */
export function useNews() {
  const [articles, setArticles] = useState([])
  const [menuLinks, setMenuLinks] = useState([])
  const [activeTopic, setActiveTopic] = useState(null)
  const [activeQuery, setActiveQuery] = useState('')
  const [savedQuery, setSavedQuery] = useState('')
  const [viewMode, setViewMode] = useState('feed')
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [fetchedAt, setFetchedAt] = useState(null)
  const [reloadCounter, setReloadCounter] = useState(0)

  const [rawBookmarks, setRawBookmarks] = useLocalStorage(BOOKMARKED_NEWS_KEY, [])
  const bookmarkedArticles = useMemo(
    () => sanitizeBookmarks(rawBookmarks),
    [rawBookmarks],
  )

  const forceRefreshRef = useRef(false)
  const hasLoadedOnceRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    const shouldForceRefresh = forceRefreshRef.current
    forceRefreshRef.current = false

    let active = true

    async function loadNews() {
      setError(null)
      if (hasLoadedOnceRef.current && shouldForceRefresh) {
        setIsRefreshing(true)
      } else {
        setLoading(true)
      }

      try {
        const requestOptions = activeQuery
          ? {
              query: activeQuery,
              categoryLabel: activeQuery,
              forceRefresh: shouldForceRefresh,
              signal: controller.signal,
            }
          : activeTopic?.topicToken
            ? {
                topicToken: activeTopic.topicToken,
                categoryLabel: activeTopic.title,
                forceRefresh: shouldForceRefresh,
                signal: controller.signal,
              }
            : activeTopic?.fallbackQuery
              ? {
                  query: activeTopic.fallbackQuery,
                  categoryLabel: activeTopic.title,
                  forceRefresh: shouldForceRefresh,
                  signal: controller.signal,
                }
              : {
                  categoryLabel: 'ข่าวเด่นวันนี้',
                  forceRefresh: shouldForceRefresh,
                  signal: controller.signal,
                }

        const data = await fetchDailyNews(requestOptions)
        if (!active) return

        setArticles(data.articles || [])
        setFetchedAt(data.fetchedAt || Date.now())
        // เก็บ menu_links จากหน้าแรกไว้ใช้งานต่อเนื่องแม้เปลี่ยนหมวดหมู่หรือค้นหา
        if (Array.isArray(data.menuLinks) && data.menuLinks.length > 0) {
          setMenuLinks(data.menuLinks)
        }
        hasLoadedOnceRef.current = true
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setError({
          code: err?.code || API_ERROR_CODES.API_ERROR,
          message: err?.message || 'ไม่สามารถดึงข้อมูลข่าวสารได้ในขณะนี้',
        })
        if (!shouldForceRefresh) {
          setArticles([])
        }
      } finally {
        if (active) {
          setLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    loadNews()

    return () => {
      active = false
      controller.abort()
    }
  }, [activeTopic, activeQuery, reloadCounter])

  /** สลับกลับหน้าพาดหัวข่าวเด่นประจำวัน */
  const selectTopHeadlines = useCallback(() => {
    setViewMode('feed')
    setSavedQuery('')
    if (!activeTopic && !activeQuery) {
      setReloadCounter((count) => count + 1)
      return
    }
    setActiveTopic(null)
    setActiveQuery('')
  }, [activeTopic, activeQuery])

  /** เลือกหมวดหมู่ข่าวจากแท็บ (ใช้ topicToken จาก SerpApi หรือ fallbackQuery) */
  const selectTopic = useCallback((topic) => {
    if (!topic) return
    setViewMode('feed')
    setSavedQuery('')
    setActiveQuery('')
    setActiveTopic(topic)
  }, [])

  /** ส่งคำค้นหาข่าว (ในโหมดที่บันทึกไว้จะกรองในเครื่องโดยไม่ยิง API) */
  const submitSearch = useCallback(
    (rawQuery) => {
      const cleaned = String(rawQuery || '').trim()
      if (viewMode === 'saved') {
        setSavedQuery(cleaned)
        return
      }
      if (!cleaned) {
        setActiveQuery('')
        return
      }
      setActiveTopic(null)
      setActiveQuery((prev) => {
        if (prev === cleaned) {
          setReloadCounter((count) => count + 1)
          return prev
        }
        return cleaned
      })
    },
    [viewMode],
  )

  /** ล้างคำค้นหาข่าวที่ใช้งานอยู่ */
  const clearSearch = useCallback(() => {
    if (viewMode === 'saved') {
      setSavedQuery('')
      return
    }
    setActiveQuery('')
  }, [viewMode])

  /** เปิดดูรายการข่าวที่ผู้ใช้บันทึกไว้ใน localStorage */
  const openSavedView = useCallback(() => {
    setViewMode('saved')
  }, [])

  /** รีเฟรชข่าวล่าสุดจาก SerpApi โดยข้ามแคช */
  const refreshNews = useCallback(() => {
    setViewMode('feed')
    forceRefreshRef.current = true
    setReloadCounter((count) => count + 1)
  }, [])

  /** ตรวจสอบว่าข่าวนี้ถูกบันทึกไว้หรือไม่ */
  const isBookmarked = useCallback(
    (articleId) => {
      if (!articleId) return false
      return bookmarkedArticles.some((item) => item.id === articleId)
    },
    [bookmarkedArticles],
  )

  /** บันทึกหรือลบข่าวออกจากรายการโปรดใน localStorage (`dwn_bookmarked_news`) */
  const toggleBookmark = useCallback(
    (article) => {
      if (!article?.id) return false
      let added = false
      setRawBookmarks((prev) => {
        const current = sanitizeBookmarks(prev)
        const exists = current.some((item) => item.id === article.id)
        if (exists) {
          added = false
          return current.filter((item) => item.id !== article.id)
        }
        added = true
        return [article, ...current]
      })
      return added
    },
    [setRawBookmarks],
  )

  const currentSearchTerm = viewMode === 'saved' ? savedQuery : activeQuery

  const displayedArticles = useMemo(() => {
    if (viewMode !== 'saved') {
      return articles
    }
    const q = savedQuery.trim().toLowerCase()
    if (!q) return bookmarkedArticles
    return bookmarkedArticles.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.snippet.toLowerCase().includes(q) ||
        item.source.name.toLowerCase().includes(q),
    )
  }, [viewMode, articles, bookmarkedArticles, savedQuery])

  return {
    articles,
    displayedArticles,
    menuLinks,
    activeTopic,
    activeQuery: currentSearchTerm,
    viewMode,
    loading,
    isRefreshing,
    error,
    fetchedAt,
    bookmarkedCount: bookmarkedArticles.length,
    selectTopHeadlines,
    selectTopic,
    submitSearch,
    clearSearch,
    openSavedView,
    refreshNews,
    toggleBookmark,
    isBookmarked,
  }
}
