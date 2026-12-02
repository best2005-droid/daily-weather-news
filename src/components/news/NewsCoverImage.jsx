import { useState } from 'react'
import { buildEditorialCoverSvg } from '../../utils/newsCoverGenerator'

/**
 * แสดงภาพปกข่าวพร้อมระบบสลับไปใช้ภาพ SVG Editorial Fallback อัตโนมัติ
 * กรณีไม่มี thumbnail หรือโหลดรูปจากสำนักข่าวไม่สำเร็จ เพื่อไม่ให้แสดงไอคอนรูปแตก
 */
export default function NewsCoverImage({
  thumbnail = '',
  title = '',
  sourceName = '',
  category = '',
  className = 'h-full w-full object-cover',
}) {
  const [failedSrc, setFailedSrc] = useState(null)
  const cleanThumb = typeof thumbnail === 'string' ? thumbnail.trim() : ''
  const useFallback = !cleanThumb || failedSrc === cleanThumb
  const src = useFallback
    ? buildEditorialCoverSvg({ title, sourceName, category })
    : cleanThumb

  return (
    <img
      src={src}
      alt={title || 'ภาพประกอบข่าว'}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (!useFallback) {
          setFailedSrc(cleanThumb)
        }
      }}
      className={className}
    />
  )
}
