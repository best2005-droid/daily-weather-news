import { AlertTriangle, Bookmark, KeyRound, Newspaper, RefreshCw } from 'lucide-react'
import { useNews } from '../../hooks/useNews'
import { API_ERROR_CODES } from '../../services/apiConfig'
import { formatUpdatedAt } from '../../utils/weatherFormatters'
import NewsCard from './NewsCard'
import NewsCategoryTabs from './NewsCategoryTabs'
import NewsHeroCard from './NewsHeroCard'

/** แสดงโครงกระดูก (Skeleton) ระหว่างกำลังโหลดข่าวรายวัน */
function NewsLoadingSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6" aria-busy="true" aria-label="กำลังโหลดข่าวรายวัน">
      <div className="h-72 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] dark:border-[#262C36] dark:bg-[#161B22]" />
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="h-80 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] dark:border-[#262C36] dark:bg-[#161B22]" />
        <div className="h-80 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] dark:border-[#262C36] dark:bg-[#161B22]" />
        <div className="h-80 animate-pulse rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] dark:border-[#262C36] dark:bg-[#161B22]" />
      </div>
    </div>
  )
}

/** ส่วนหลักของฟีดข่าวรายวัน (หมวดหมู่ SerpApi + ค้นหา + ข่าวเด่น + กริดข่าว + แท็บที่บันทึกไว้) */
export default function NewsSection() {
  const {
    articles,
    displayedArticles,
    menuLinks,
    activeTopic,
    activeQuery,
    viewMode,
    loading,
    isRefreshing,
    error,
    fetchedAt,
    bookmarkedCount,
    selectTopHeadlines,
    selectTopic,
    submitSearch,
    clearSearch,
    openSavedView,
    refreshNews,
    toggleBookmark,
    isBookmarked,
  } = useNews()

  const isMissingKeyError = error?.code === API_ERROR_CODES.MISSING_API_KEY
  const updatedText = formatUpdatedAt(fetchedAt)
  const showHero = viewMode === 'feed' && displayedArticles.length > 0
  const gridArticles = showHero ? displayedArticles.slice(1) : displayedArticles

  return (
    <section
      aria-label="ข่าวสารรายวัน"
      className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-12"
    >
      <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-5 shadow-xs transition-colors duration-200 sm:p-6 dark:border-[#262C36] dark:bg-[#161B22]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] dark:border-[#262C36] dark:bg-[#0E1116]">
              <Newspaper className="h-5 w-5 text-[#14171A] dark:text-[#F0F6FC]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6168] dark:text-[#8B949E]">
                Daily News · SerpApi Google News{updatedText ? ` · ${updatedText}` : ''}
              </p>
              <h2 className="truncate text-lg font-bold text-[#14171A] sm:text-xl dark:text-[#F0F6FC]">
                ข่าวเด่นและข่าวสารประจำวัน
              </h2>
            </div>
          </div>
        </div>

        <NewsCategoryTabs
          menuLinks={menuLinks}
          activeTopic={activeTopic}
          activeQuery={activeQuery}
          viewMode={viewMode}
          bookmarkedCount={bookmarkedCount}
          isBusy={loading || isRefreshing}
          onSelectTopHeadlines={selectTopHeadlines}
          onSelectTopic={selectTopic}
          onOpenSaved={openSavedView}
          onSubmitSearch={submitSearch}
          onClearSearch={clearSearch}
          onRefresh={refreshNews}
        />

        {activeQuery && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-3.5 py-2 text-xs dark:border-[#262C36] dark:bg-[#0E1116]">
            <span className="text-[#5B6168] dark:text-[#8B949E]">
              {viewMode === 'saved' ? 'กรองข่าวที่บันทึกไว้ด้วยคำว่า' : 'ผลการค้นหาข่าวสำหรับ'}{' '}
              <strong className="text-[#14171A] dark:text-[#F0F6FC]">“{activeQuery}”</strong>
            </span>
            <button
              type="button"
              onClick={clearSearch}
              className="cursor-pointer font-semibold text-[#14171A] hover:underline dark:text-[#F0F6FC]"
            >
              ล้างการค้นหา
            </button>
          </div>
        )}
      </div>

      {viewMode === 'feed' && loading && articles.length === 0 ? (
        <NewsLoadingSkeleton />
      ) : viewMode === 'feed' && error && articles.length === 0 ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 shadow-xs dark:border-[#262C36] dark:bg-[#161B22]"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                {isMissingKeyError ? (
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-bold text-[#14171A] dark:text-[#F0F6FC]">
                  {isMissingKeyError
                    ? 'ยังไม่ได้ตั้งค่า API Key ของ SerpApi'
                    : 'ไม่สามารถดึงข่าวรายวันได้'}
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6168] dark:text-[#8B949E]">
                  {error.message}
                </p>
                {isMissingKeyError && (
                  <p className="text-xs text-[#5B6168] dark:text-[#8B949E]">
                    คัดลอก <code className="rounded bg-[#F7F6F2] px-1.5 py-0.5 dark:bg-[#0E1116]">.env.example</code> เป็น{' '}
                    <code className="rounded bg-[#F7F6F2] px-1.5 py-0.5 dark:bg-[#0E1116]">.env</code> แล้วระบุ{' '}
                    <code className="rounded bg-[#F7F6F2] px-1.5 py-0.5 dark:bg-[#0E1116]">VITE_SERPAPI_KEY</code>
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={refreshNews}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#14171A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition-opacity hover:opacity-90 dark:bg-[#F0F6FC] dark:text-[#0E1116]"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>ลองใหม่</span>
              </button>
              {(activeTopic || activeQuery) && (
                <button
                  type="button"
                  onClick={selectTopHeadlines}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-4 py-2 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#ECE9E0] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC] dark:hover:bg-[#1F2630]"
                >
                  <span>กลับหน้าข่าวเด่นวันนี้</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : displayedArticles.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-8 text-center shadow-xs dark:border-[#262C36] dark:bg-[#161B22]">
          {viewMode === 'saved' ? (
            <Bookmark className="mx-auto h-8 w-8 text-[#5B6168] dark:text-[#8B949E]" aria-hidden="true" />
          ) : (
            <Newspaper className="mx-auto h-8 w-8 text-[#5B6168] dark:text-[#8B949E]" aria-hidden="true" />
          )}
          <h3 className="mt-3 text-base font-bold text-[#14171A] dark:text-[#F0F6FC]">
            {viewMode === 'saved'
              ? activeQuery
                ? 'ไม่พบข่าวที่บันทึกไว้ซึ่งตรงกับคำค้นหา'
                : 'ยังไม่มีข่าวที่บันทึกไว้'
              : 'ไม่พบข่าวสารที่ตรงกับเงื่อนไข'}
          </h3>
          <p className="mt-1 text-sm text-[#5B6168] dark:text-[#8B949E]">
            {viewMode === 'saved'
              ? activeQuery
                ? 'ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองเพื่อดูข่าวที่บันทึกไว้ทั้งหมด'
                : 'กดปุ่มรูปบุ๊กมาร์กบนการ์ดข่าวที่สนใจเพื่อเก็บไว้อ่านภายหลัง'
              : 'ลองเปลี่ยนคำค้นหา หรือกลับไปดูพาดหัวข่าวเด่นประจำวัน'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {activeQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6E2D8] bg-[#F7F6F2] px-4 py-2 text-xs font-semibold text-[#14171A] dark:border-[#262C36] dark:bg-[#0E1116] dark:text-[#F0F6FC]"
              >
                <span>ล้างคำค้นหา</span>
              </button>
            )}
            <button
              type="button"
              onClick={selectTopHeadlines}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#14171A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] dark:bg-[#F0F6FC] dark:text-[#0E1116]"
            >
              <span>กลับหน้าข่าวเด่นวันนี้</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {viewMode === 'feed' && error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span>รีเฟรชข่าวไม่สำเร็จ: {error.message} (กำลังแสดงข้อมูลล่าสุดที่มีอยู่)</span>
              <button
                type="button"
                onClick={refreshNews}
                className="cursor-pointer font-semibold underline"
              >
                ลองอีกครั้ง
              </button>
            </div>
          )}

          {showHero && (
            <NewsHeroCard
              article={displayedArticles[0]}
              isBookmarked={isBookmarked(displayedArticles[0].id)}
              onToggleBookmark={toggleBookmark}
            />
          )}

          {gridArticles.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {gridArticles.map((article) => (
                <NewsCard
                  key={article.id}
                  article={article}
                  isBookmarked={isBookmarked(article.id)}
                  onToggleBookmark={toggleBookmark}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
