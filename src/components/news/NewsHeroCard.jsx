import { ArrowUpRight, Bookmark, Layers } from 'lucide-react'
import { formatNewsDate } from '../../utils/newsCoverGenerator'
import NewsCoverImage from './NewsCoverImage'

/** การ์ดข่าวเด่นประจำวันขนาดใหญ่สไตล์ Editorial พร้อมสรุปข่าว ข่าวที่เกี่ยวข้อง และปุ่ม Bookmark */
export default function NewsHeroCard({
  article,
  isBookmarked = false,
  onToggleBookmark,
}) {
  if (!article) return null

  const formattedDate = formatNewsDate(article.date, article.publishedAt)
  const relatedStories = Array.isArray(article.stories)
    ? article.stories.slice(0, 3)
    : []

  return (
    <article
      aria-label="ข่าวเด่นประจำวัน"
      className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] shadow-xs transition-colors duration-200 dark:border-[#262C36] dark:bg-[#161B22]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="relative aspect-video w-full overflow-hidden bg-[#ECE9E0] lg:col-span-6 lg:aspect-auto lg:min-h-[320px] dark:bg-[#0E1116]">
          <NewsCoverImage
            thumbnail={article.thumbnail}
            title={article.title}
            sourceName={article.source?.name}
            category={article.category || 'ข่าวเด่นวันนี้'}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-4 p-6 lg:col-span-6">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 text-xs text-[#5B6168] dark:text-[#8B949E]">
                <span className="shrink-0 rounded-full border border-[#E6E2D8] bg-[#F7F6F2] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC]">
                  ข่าวเด่น
                </span>
                <span className="truncate font-semibold text-[#14171A] dark:text-[#F0F6FC]">
                  {article.source?.name}
                </span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">{formattedDate}</span>
              </div>

              <button
                type="button"
                onClick={() => onToggleBookmark?.(article)}
                aria-pressed={isBookmarked}
                aria-label={isBookmarked ? 'นำออกจากข่าวที่บันทึกไว้' : 'บันทึกข่าวนี้'}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isBookmarked
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-[#E6E2D8] bg-[#F7F6F2] text-[#5B6168] hover:text-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#8B949E] dark:hover:text-[#F0F6FC]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 shrink-0 ${isBookmarked ? 'fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-400' : ''}`}
                  aria-hidden="true"
                />
                <span>{isBookmarked ? 'บันทึกแล้ว' : 'บันทึก'}</span>
              </button>
            </div>

            <h3 className="text-xl font-bold leading-snug tracking-tight text-[#14171A] sm:text-2xl dark:text-[#F0F6FC]">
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
              <p className="line-clamp-3 text-sm leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
                {article.snippet}
              </p>
            )}
          </div>

          <div className="space-y-3">
            {relatedStories.length > 0 && (
              <div className="rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] p-3.5 dark:border-[#262C36] dark:bg-[#0E1116]">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
                  <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>ข่าวที่เกี่ยวข้อง ({article.stories.length})</span>
                </div>
                <ul className="space-y-1.5">
                  {relatedStories.map((story) => (
                    <li key={story.id} className="min-w-0 text-xs">
                      {story.link ? (
                        <a
                          href={story.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-baseline justify-between gap-2 text-[#14171A] hover:underline dark:text-[#F0F6FC]"
                        >
                          <span className="truncate font-medium">{story.title}</span>
                          <span className="shrink-0 text-[11px] text-[#5B6168] dark:text-[#8B949E]">
                            {story.source?.name}
                          </span>
                        </a>
                      ) : (
                        <span className="block truncate font-medium text-[#14171A] dark:text-[#F0F6FC]">
                          {story.title}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {article.link && (
              <div>
                <a
                  href={article.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14171A] hover:underline dark:text-[#F0F6FC]"
                >
                  <span>อ่านข่าวต้นฉบับ</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
