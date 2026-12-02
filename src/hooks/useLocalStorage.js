import { useCallback, useState } from 'react'

function resolveInitialValue(initialValue) {
  return typeof initialValue === 'function' ? initialValue() : initialValue
}

/**
 * เชื่อมต่อ React state กับ window.localStorage ตาม key ที่กำหนด
 * ต้องเข้าถึง window.localStorage ภายใน try/catch เพราะบางโหมด (เช่น sandboxed iframe) แค่เรียก property ก็โยน SecurityError ได้
 */
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    const fallback = resolveInitialValue(initialValue)
    if (typeof window === 'undefined') {
      return fallback
    }

    try {
      const storage = window.localStorage
      if (!storage) {
        return fallback
      }
      const item = storage.getItem(key)
      return item !== null ? JSON.parse(item) : fallback
    } catch {
      return fallback
    }
  })

  const setValue = useCallback(
    (value) => {
      setStoredValue((prev) => {
        const valueToStore = typeof value === 'function' ? value(prev) : value

        if (typeof window !== 'undefined') {
          try {
            const storage = window.localStorage
            if (storage) {
              if (valueToStore === undefined) {
                storage.removeItem(key)
              } else {
                storage.setItem(key, JSON.stringify(valueToStore))
              }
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
