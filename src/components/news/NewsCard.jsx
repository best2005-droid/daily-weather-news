import { ArrowUpRight, Bookmark, Layers } from 'lucide-react'
import { formatNewsDate } from '../../utils/newsCoverGenerator'
import NewsCoverImage from './NewsCoverImage'

/** การ์ดข่าวรายวันใน Bento Grid พร้อมปุ่ม Bookmark และภาพปก SVG Fallback อัตโนมัติ */
export default function NewsCard({
  article,
  isBookmarked = false,
  onToggleBookmark,
}) {
  if (!article) return null

  const formattedDate = formatNewsDate(article.date, article.publishedAt)
  const relatedCount = Array.isArray(article.stories) ? article.stories.length : 0

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-[#262C36] dark:bg-[#161B22]">
      <div className="relative aspect-video w-full overflow-hidden bg-[#ECE9E0] dark:bg-[#0E1116]">
        <NewsCoverImage
          thumbnail={article.thumbnail}
          title={article.title}
          sourceName={article.source?.name}
          category={article.category || 'ข่าวรายวัน'}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
        />

        <button
          type="button"
          onClick={() => onToggleBookmark?.(article)}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? 'นำออกจากข่าวที่บันทึกไว้' : 'บันทึกข่าวนี้'}
          className={`absolute right-3 top-3 inline-flex cursor-pointer items-center justify-center rounded-xl border p-2 backdrop-blur-sm transition-colors ${
            isBookmarked
              ? 'border-amber-300 bg-amber-50/95 text-amber-700 dark:border-amber-600 dark:bg-amber-950/90 dark:text-amber-300'
              : 'border-[#E6E2D8]/90 bg-[#FFFFFF]/90 text-[#14171A] hover:bg-[#FFFFFF] dark:border-[#262C36] dark:bg-[#0E1116]/85 dark:text-[#F0F6FC]'
          }`}
        >
          <Bookmark
            className={`h-4 w-4 shrink-0 ${isBookmarked ? 'fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-400' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 min-w-0 flex-col justify-between gap-3 p-5">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-[#5B6168] dark:text-[#8B949E]">
            <span className="truncate font-semibold text-[#14171A] dark:text-[#F0F6FC]">
              {article.source?.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{formattedDate}</span>
          </div>

          <h3 className="line-clamp-3 text-base font-bold leading-snug text-[#14171A] dark:text-[#F0F6FC]">
            {article.link ? (
              <a
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {article.title}
              </a>
            ) : (
              article.title
            )}
          </h3>

          {article.snippet && (
            <p className="line-clamp-2 text-xs leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
              {article.snippet}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#E6E2D8]/80 pt-3 text-xs dark:border-[#262C36]/80">
          {relatedCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-[#5B6168] dark:text-[#8B949E]">
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{relatedCount} ข่าวที่เกี่ยวข้อง</span>
            </span>
          ) : (
            <span className="truncate text-[#5B6168] dark:text-[#8B949E]">
              {article.category || 'Google News'}
            </span>
          )}

          {article.link && (
            <a
              href={article.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#14171A] hover:underline dark:text-[#F0F6FC]"
            >
              <span>อ่านต่อ</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
