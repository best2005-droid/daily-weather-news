import { useCallback, useEffect } from 'react'
import { useLocalStorage } from './useLocalStorage'

const THEME_STORAGE_KEY = 'dwn_theme'

function normalizeTheme(value) {
  return value === 'dark' ? 'dark' : 'light'
}

/**
 * จัดการสถานะธีม Light/Dark ลงใน localStorage (คีย์ dwn_theme) และสลับคลาส .dark + colorScheme บน <html>
 */
export function useTheme() {
  const [rawTheme, setRawTheme] = useLocalStorage(THEME_STORAGE_KEY, 'light')
  const theme = normalizeTheme(rawTheme)
  const isDark = theme === 'dark'

  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }
    const root = document.documentElement
    root.classList.toggle('dark', isDark)
    root.style.colorScheme = theme
  }, [isDark, theme])

  const setTheme = useCallback(
    (nextTheme) => {
      setRawTheme((prev) => {
        const current = normalizeTheme(prev)
        const resolved =
          typeof nextTheme === 'function' ? nextTheme(current) : nextTheme
        return normalizeTheme(resolved)
      })
    },
    [setRawTheme],
  )

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [setTheme])

  return { theme, isDark, toggleTheme, setTheme }
}
