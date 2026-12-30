import { useLiveQuery } from 'dexie-react-hooks'
import { BicepsFlexed, CirclePlay, History, Star, TrendingUp, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { db } from '@/db/db'
import { ProgressSection } from '@/progress/ProgressSection'
import { RepMaxSection } from '@/progress/RepMaxSection'
import { getExercise } from './exercise-repo'
import { getFavoriteIds, toggleFavorite } from './favorites-repo'
import { ExerciseMuscles } from './MuscleDiagram'
import { formatEquipmentLabel, formatMuscleLabel } from './muscles'
import { StickyNoteEditor } from './StickyNoteEditor'
import { ExerciseHistorySection } from './ExerciseHistorySection'
import { ExerciseThumb } from './ExerciseThumb'
import { CustomBadge } from './CustomBadge'
import { ExerciseHowTo } from './ExerciseHowTo'
import { readHowToContent } from './how-to-content'
import { BackButton } from '@/components/BackButton'
import { NotFoundMessage } from '@/components/NotFoundMessage'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'

/** Leaves room for the sticky section bar when a section is scrolled to. Keep in step with the bar's height. */
const SECTION_SCROLL_CLASS = 'scroll-mt-[calc(env(safe-area-inset-top)+5.25rem)] lg:scroll-mt-24'

interface PageSection {
  id: string
  label: string
  icon: LucideIcon
}

/** How far below the section bar a heading may sit and still count as the section being read. */
const CURRENT_SECTION_SLACK_PX = 32

function scrollToSection(sectionId: string) {
  const isReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  document.getElementById(sectionId)?.scrollIntoView({ behavior: isReducedMotion ? 'auto' : 'smooth', block: 'start' })
}

/** On wide screens the muscles sit in a side column that stays in view, so scrolling never "arrives" at them. */
function isInPinnedColumn(section: HTMLElement): boolean {
  return section.parentElement !== null && getComputedStyle(section.parentElement).position === 'sticky'
}

/** Events that mean the person took over scrolling after a jump. */
const MANUAL_SCROLL_EVENTS = ['touchstart', 'wheel', 'keydown'] as const

/** Follows the page scroll: which section is being read, and whether the bar is pinned to the top. */
function useSectionBar(sectionIds: string[]) {
  const barRef = useRef<HTMLElement>(null)
  const jumpTargetRef = useRef<string | undefined>(undefined)
  const [state, setState] = useState({ currentId: sectionIds[0], isPinned: false })
  const idsKey = sectionIds.join(' ')

  useEffect(() => {
    const ids = idsKey.split(' ')
    let frame = 0

    function measure() {
      frame = 0
      const bar = barRef.current
      if (!bar) return
      const barBox = bar.getBoundingClientRect()
      const pinnedTop = Number.parseFloat(getComputedStyle(bar).top) || 0
      const isPinned = window.scrollY > 0 && barBox.top <= pinnedTop + 1
      const readingLine = barBox.bottom + CURRENT_SECTION_SLACK_PX
      let currentId = ids[0]
      for (const id of ids) {
        const section = document.getElementById(id)
        // A section with no boxes is not laid out (hidden, or no layout engine), so it cannot be the one being read.
        if (!section || section.getClientRects().length === 0 || isInPinnedColumn(section)) continue
        if (section.getBoundingClientRect().top <= readingLine) currentId = id
      }
      currentId = jumpTargetRef.current ?? currentId
      setState((previous) => (previous.currentId === currentId && previous.isPinned === isPinned ? previous : { currentId, isPinned }))
    }

    function handleScroll() {
      if (frame === 0) frame = requestAnimationFrame(measure)
    }

    function handleManualScroll() {
      jumpTargetRef.current = undefined
    }

    measure()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)
    for (const type of MANUAL_SCROLL_EVENTS) window.addEventListener(type, handleManualScroll, { passive: true })
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      for (const type of MANUAL_SCROLL_EVENTS) window.removeEventListener(type, handleManualScroll)
    }
  }, [idsKey])

  /** Scrolls to a section and keeps it marked until the person scrolls by hand (short pages cannot bring the last sections to the top). */
  function jumpTo(sectionId: string) {
    jumpTargetRef.current = sectionId
    setState((previous) => ({ ...previous, currentId: sectionId }))
    scrollToSection(sectionId)
  }

  return { barRef, jumpTo, ...state }
}

/** Buttons for the main parts of the page. Stays under the top edge while scrolling, so every part is one tap away. */
function SectionBar({ sections }: { sections: PageSection[] }) {
  const { barRef, jumpTo, currentId, isPinned } = useSectionBar(sections.map((section) => section.id))
  return (
    <nav
      ref={barRef}
      aria-label={t('exercises.detail.jumpTo')}
      className={cn(
        'sticky top-[env(safe-area-inset-top)] z-20 -mx-4 bg-background px-4 py-2 lg:top-0 lg:col-span-2 lg:mx-0 lg:px-0',
        'before:absolute before:inset-x-0 before:bottom-full before:hidden before:h-[env(safe-area-inset-top)] before:bg-background',
        isPinned && 'border-b border-border before:block',
      )}
    >
      <ul className="grid auto-cols-fr grid-flow-col gap-1.5">
        {sections.map(({ id, label, icon: Icon }) => {
          const isCurrent = id === currentId
          return (
            <li key={id} className="min-w-0">
              <button
                type="button"
                aria-current={isCurrent ? 'true' : undefined}
                onClick={() => jumpTo(id)}
                className={cn(
                  'flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center text-xs leading-tight font-medium text-balance',
                  isCurrent ? 'border-primary bg-card text-foreground' : 'border-border bg-card text-muted-foreground',
                )}
              >
                <Icon aria-hidden="true" className={cn('size-5 shrink-0', isCurrent && 'text-primary')} />
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** The same star as in the exercise list, so a lift can be favourited from its own page. */
function FavouriteToggle({ exerciseId, name }: { exerciseId: string; name: string }) {
  const isFavourite = useLiveQuery(async () => (await getFavoriteIds(db)).has(exerciseId), [exerciseId], false)
  return (
    <button
      type="button"
      aria-pressed={isFavourite}
      aria-label={t('exercises.list.favourite', { name })}
      onClick={() => void toggleFavorite(db, exerciseId)}
      className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card"
    >
      <Star aria-hidden="true" className={cn('size-5', isFavourite ? 'fill-primary text-primary' : 'text-muted-foreground')} />
    </button>
  )
}

export default function ExerciseDetailPage() {
  const { exerciseId = '' } = useParams()
  const exercise = useLiveQuery(
    async () => (await getExercise(db, exerciseId)) ?? null,
    [exerciseId],
  )

  // The back link shows at once; the name and the rest follow when the exercise has been read.
  if (exercise === undefined) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:max-w-5xl">
        <BackButton fallback="/exercises" label={t('exercises.title')} />
      </main>
    )
  }
  if (exercise === null) return <NotFoundMessage title={t('exercises.notFound')} backTo="/exercises" backLabel={t('exercises.backToList')} />
  const hasHowTo = !readHowToContent(exercise).isEmpty
  const sections: PageSection[] = [
    ...(hasHowTo ? [{ id: 'exercise-how-to', label: t('exercises.detail.howTo'), icon: CirclePlay }] : []),
    { id: 'exercise-muscles', label: t('exercises.detail.muscles'), icon: BicepsFlexed },
    { id: 'exercise-progress', label: t('exercises.detail.progress'), icon: TrendingUp },
    { id: 'exercise-history', label: t('exercises.detail.history'), icon: History },
  ]

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10">
      <div className="lg:col-span-2">
        <BackButton fallback="/exercises" label={t('exercises.title')} />
      </div>
      {/* When the name would get too narrow next to the star and Edit, they move to a line of their own. */}
      <header className="-mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 lg:col-span-2">
        <ExerciseThumb exerciseId={exercise.id} name={exercise.name} muscles={exercise.primaryMuscles} className="size-16 rounded-xl" />
        <div className={cn('flex flex-1 flex-col items-start gap-1', exercise.isCustom ? 'min-w-44' : 'min-w-36')}>
          <h1 className="text-2xl leading-tight font-bold">{exercise.name}</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {formatMuscleLabel(exercise.group)} · {formatEquipmentLabel(exercise.equipment)}
            {exercise.isCustom && <CustomBadge />}
          </p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <FavouriteToggle exerciseId={exercise.id} name={exercise.name} />
          {exercise.isCustom && (
            <Link
              to={`/exercises/${exercise.id}/edit`}
              className="flex min-h-11 items-center rounded-lg border border-border px-4"
            >
              {t('exercises.detail.edit')}
            </Link>
          )}
        </div>
      </header>
      <SectionBar key={exercise.id} sections={sections} />
      {hasHowTo && (
        <section id="exercise-how-to" aria-labelledby="exercise-how-to-heading" className={cn('flex flex-col gap-4 lg:col-start-1 lg:row-start-4', SECTION_SCROLL_CLASS)}>
          <h2 id="exercise-how-to-heading" className="text-lg font-semibold">{t('exercises.detail.howTo')}</h2>
          <ExerciseHowTo exercise={exercise} />
          <ArticleTeaser slug="control-beats-heavy" />
        </section>
      )}
      <div className={cn('flex flex-col gap-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-4', hasHowTo && 'lg:row-span-2')}>
        <section id="exercise-muscles" aria-labelledby="exercise-muscles-heading" className={cn('flex flex-col gap-4', SECTION_SCROLL_CLASS)}>
          <h2 id="exercise-muscles-heading" className="text-lg font-semibold">{t('exercises.detail.muscles')}</h2>
          <ExerciseMuscles primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
        </section>
        <StickyNoteEditor key={exercise.id} exerciseId={exercise.id} />
      </div>
      <div className={cn('flex flex-col gap-6 lg:col-start-1', hasHowTo ? 'lg:row-start-5' : 'lg:row-start-4')}>
        <div id="exercise-progress" className={cn('flex flex-col gap-6', SECTION_SCROLL_CLASS)}>
          <ProgressSection key={`progress-${exercise.id}`} exercise={exercise} />
          <RepMaxSection key={`rep-max-${exercise.id}`} exercise={exercise} />
        </div>
        <ExerciseHistorySection key={`history-${exercise.id}`} exercise={exercise} scrollClassName={SECTION_SCROLL_CLASS} />
      </div>
    </main>
  )
}
