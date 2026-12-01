import { useCallback, useState } from 'react'

function resolveInitialValue(initialValue) {
  return typeof initialValue === 'function' ? initialValue() : initialValue
}

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    const fallback = resolveInitialValue(initialValue)
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback
    }

    try {
      const item = window.localStorage.getItem(key)
      return item !== null ? JSON.parse(item) : fallback
    } catch {
      return fallback
    }
  })

  const setValue = useCallback(
    (value) => {
      setStoredValue((prev) => {
        const valueToStore = typeof value === 'function' ? value(prev) : value

        if (typeof window !== 'undefined' && window.localStorage) {
          try {
            if (valueToStore === undefined) {
              window.localStorage.removeItem(key)
            } else {
              window.localStorage.setItem(key, JSON.stringify(valueToStore))
            }
          } catch {
            // Silently ignore quota or restricted storage errors
          }
        }

        return valueToStore
      })
    },
    [key],
  )

  return [storedValue, setValue]
}
