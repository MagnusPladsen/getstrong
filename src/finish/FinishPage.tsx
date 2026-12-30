import { useLiveQuery } from 'dexie-react-hooks'
import { Image as ImageIcon, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { db } from '@/db/db'
import { buildWorkoutSummary } from '@/history/workout-summary'
import { saveFile } from '@/lib/save-file'
import { formatDurationMinutes, formatVolume } from '@/history/format-session'
import { shareText } from '@/lib/share-text'
import { showToast } from '@/lib/toast'
import { usePublishedHeight } from '@/lib/use-published-height'
import type { WeightUnit } from '@/lib/units'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { workoutDisplayName } from '@/templates/template-display-name'
import { pickFunFact } from '@/motivation/fun-facts'
import { getSessionDetail } from '@/session/session-repo'
import { getSetting } from '@/settings/settings-repo'
import { Confetti } from './Confetti'
import { QuoteCard } from '@/motivation/QuoteCard'
import { renderShareCard } from './draw-share-card'
import { SaveTemplateCard } from './SaveTemplateCard'
import { loadFinishData, type FinishData } from './finish-data'
import { buildShareCardContent, shareCardFileName } from './share-card'
import { buildStorySlides, percentChange, slideIndexForTile, type FinishTile } from './story-slides'
import { WorkoutStory } from './WorkoutStory'
import { XpCard } from './XpCard'

type Loaded = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; data: FinishData; unit: WeightUnit }

function useFinishData(sessionId: string): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' })
  useEffect(() => {
    let isCurrent = true
    void (async () => {
      const data = await loadFinishData(db, sessionId)
      const unit = await getSetting<WeightUnit>(db, 'unit', 'kg')
      if (isCurrent) setLoaded(data ? { status: 'ready', data, unit } : { status: 'missing' })
    })()
    return () => {
      isCurrent = false
    }
  }, [sessionId])
  return loaded
}

interface Tile {
  key: FinishTile
  label: string
  value: string
  note?: string
  /** A change for the better gets the accent colour; a drop stays grey. */
  isNoteGood?: boolean
}

function buildTiles(data: FinishData, unit: WeightUnit): Tile[] {
  const volumeChange = data.previous && percentChange(data.totals.volumeKg, data.previous.volumeKg)
  return [
    { key: 'time', label: t('finish.stats.time'), value: formatDurationMinutes(data.totals.durationMs) },
    {
      key: 'volume',
      label: t('finish.stats.volume'),
      value: formatVolume(data.totals.volumeKg, unit),
      note: volumeChange !== undefined && volumeChange !== 0 ? `${volumeChange > 0 ? '+' : '−'}${Math.abs(volumeChange)}%` : undefined,
      isNoteGood: volumeChange !== undefined && volumeChange > 0,
    },
    { key: 'sets', label: t('finish.stats.sets'), value: `${data.totals.sets}` },
    { key: 'records', label: t('finish.stats.records'), value: `${data.workoutXp.records.length}` },
  ]
}

/** The Done bar's height, so toasts on this page rise above it instead of covering it. */
const BAR_HEIGHT_VARIABLE = '--gs-finish-bar-height'

/** Done, always in reach: a bar fixed above the tab bar (and clear of its raised centre button), outside the clipped page. */
function DoneBar({ sessionId }: { sessionId: string }) {
  const barRef = usePublishedHeight<HTMLDivElement>(BAR_HEIGHT_VARIABLE)
  return (
    <div
      ref={barRef}
      className="pointer-events-none fixed inset-x-0 z-30 bg-background px-4 pb-[calc(var(--gs-tab-bar-overhang)+0.5rem)] lg:left-[var(--gs-sidebar-width)] lg:pb-4"
      style={{
        bottom: 'calc(var(--gs-tab-bar-height) + var(--gs-rest-banner-height, 0px) + var(--gs-workout-bar-height, 0px) + env(safe-area-inset-bottom))',
      }}
    >
      {/* The fade above the bar is not part of its height, so a toast sits just over the button. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-full h-6 bg-gradient-to-t from-background to-transparent" />
      <Link
        to={`/history/${sessionId}`}
        replace
        className="pointer-events-auto mx-auto flex min-h-12 max-w-xl items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground shadow-lg lg:max-w-2xl"
      >
        {t('finish.done')}
      </Link>
    </div>
  )
}

export default function FinishPage() {
  const { sessionId = '' } = useParams()
  const loaded = useFinishData(sessionId)
  const detail = useLiveQuery(() => getSessionDetail(db, sessionId).catch(() => undefined), [sessionId])
  const [storyStart, setStoryStart] = useState<number>()
  if (loaded.status === 'loading') return null
  if (loaded.status === 'missing') return <NotFoundMessage title={t('finish.notFound')} backTo="/history" backLabel={t('finish.backToHistory')} />
  const { data, unit } = loaded
  const slides = buildStorySlides(data)
  const sessionName = workoutDisplayName(data.session)
  const funFact = pickFunFact(data.session.id, data.totals.volumeKg, data.totals.durationMs / 60_000)

  async function handleShareImage() {
    if (!detail) return
    try {
      const content = buildShareCardContent(data, detail, unit)
      await saveFile(await renderShareCard(content), shareCardFileName(content))
    } catch {
      showToast(t('finish.imageFailed'))
    }
  }

  async function handleShare() {
    if (!detail) return
    const outcome = await shareText(sessionName, buildWorkoutSummary(detail, unit))
    if (outcome === 'copied') showToast(t('finish.copied'))
    if (outcome === 'failed') showToast(t('finish.shareFailed'))
  }

  return (
    <>
    <main className="relative mx-auto flex max-w-xl flex-col gap-4 overflow-hidden p-4 pb-[var(--gs-finish-bar-space)] [--gs-finish-bar-space:5.5rem] lg:max-w-2xl">
      <Confetti />
      <header className="pt-4 text-center">
        <h1 className="font-display text-4xl font-bold motion-safe:animate-[gs-pop_600ms_ease-out]">{t('finish.title')}</h1>
        <p className="mt-1 text-muted-foreground">{sessionName}</p>
      </header>
      <section aria-label={t('finish.stats.label')} className="grid grid-cols-2 gap-2">
        {buildTiles(data, unit).map((tile) => (
          <button
            key={tile.key}
            type="button"
            onClick={() => setStoryStart(slideIndexForTile(slides, tile.key))}
            className="flex flex-col items-start rounded-2xl bg-card p-4 text-left hover:bg-secondary"
          >
            <span className="text-xs text-muted-foreground">{tile.label}</span>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className={cn('whitespace-nowrap font-display text-2xl font-bold', tile.key === 'records' && data.workoutXp.records.length > 0 && 'text-primary')}>
                {tile.value}
              </span>
              {tile.note && <span className={cn('text-sm font-bold', tile.isNoteGood ? 'text-primary' : 'text-muted-foreground')}>{tile.note}</span>}
            </span>
          </button>
        ))}
      </section>
      <XpCard workoutXp={data.workoutXp} />
      {funFact && <p className="rounded-2xl bg-card p-4 text-sm">{funFact}</p>}
      <button
        type="button"
        onClick={() => setStoryStart(0)}
        className="relative flex min-h-14 items-center justify-center gap-3 overflow-hidden rounded-2xl bg-card p-[2px] font-semibold"
      >
        <span
          aria-hidden="true"
          className="absolute inset-[-50%] bg-[conic-gradient(var(--gs-accent),transparent_35%,var(--gs-accent)_70%,transparent)] motion-safe:animate-[gs-spin_3s_linear_infinite]"
        />
        <span className="relative flex size-full min-h-[52px] items-center justify-center rounded-[14px] bg-card">{t('finish.watchStory')}</span>
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void handleShareImage()}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium"
        >
          <ImageIcon aria-hidden="true" className="size-5" />
          {t('finish.shareImage')}
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium"
        >
          <Share2 aria-hidden="true" className="size-5" />
          {t('finish.shareText')}
        </button>
      </div>
      <SaveTemplateCard sessionId={data.session.id} />
      <QuoteCard seed={data.session.id} />
      {storyStart !== undefined && (
        <WorkoutStory data={data} unit={unit} slides={slides} startIndex={storyStart} onClose={() => setStoryStart(undefined)} />
      )}
    </main>
    <DoneBar sessionId={data.session.id} />
    </>
  )
}
