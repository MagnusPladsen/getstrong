import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { XpBar } from '@/profile/xp-parts'
import { levelProgress } from '@/xp/levels'
import type { WorkoutXp } from '@/xp/xp-engine'
import { useElapsed } from './use-elapsed'

const FIRST_LINE_MS = 400
const LINE_GAP_MS = 500
const COUNT_TAIL_MS = 700

function easeOut(fraction: number): number {
  return 1 - (1 - fraction) ** 3
}

/** The workout's XP: lines appear one by one, the total counts up and the level bar fills. */
export function XpCard({ workoutXp }: { workoutXp: WorkoutXp }) {
  const [runKey, setRunKey] = useState(0)
  const { lines, xp, xpBefore } = workoutXp
  const countEndMs = FIRST_LINE_MS + LINE_GAP_MS * lines.length + COUNT_TAIL_MS
  const elapsed = useElapsed(countEndMs, runKey)
  const visibleLines = lines.filter((_, index) => elapsed >= FIRST_LINE_MS + LINE_GAP_MS * index)
  const countFraction = easeOut(Math.max(0, Math.min(1, (elapsed - FIRST_LINE_MS) / (countEndMs - FIRST_LINE_MS))))
  const shownXp = Math.round(xp * countFraction)
  const before = levelProgress(xpBefore)
  const now = levelProgress(xpBefore + shownXp)
  const isDone = elapsed >= countEndMs
  const isLevelUp = now.level > before.level
  const final = levelProgress(xpBefore + xp)

  if (!workoutXp.isCounted) {
    return (
      <section aria-label={t('finish.xp.label')} className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">
        {t('finish.xp.notCounted')}
      </section>
    )
  }

  return (
    <section aria-label={t('finish.xp.earned')} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <p className="sr-only">
        {t('finish.xp.summary', { xp, level: final.level, left: final.xpToNext, next: final.level + 1 })}
      </p>
      <div aria-hidden="true" className="flex items-baseline justify-between">
        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('finish.xp.earned')}</span>
        <span className="font-display text-4xl font-bold tabular-nums text-primary">+{shownXp}</span>
      </div>
      <ul aria-hidden="true" className="flex flex-col gap-1.5 text-sm">
        {visibleLines.map((line) => (
          <li key={`${line.kind}-${line.label}`} className="flex justify-between gap-3 motion-safe:animate-[gs-line-in_300ms_ease-out]">
            <span className={cn(line.kind === 'achievement' && 'font-semibold')}>{line.label}</span>
            <span className="font-bold tabular-nums">+{line.xp}</span>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="flex items-center gap-3 border-t border-border pt-3">
        <span
          key={now.level}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground motion-safe:animate-[gs-pop_500ms_ease-out]"
        >
          {now.level}
        </span>
        <div className="flex flex-1 flex-col gap-1.5">
          <XpBar fraction={now.fraction} className="h-2 [&>span]:transition-none" />
          <span className="flex justify-between text-xs text-muted-foreground">
            <span>{now.rank.name}</span>
            <span>{isDone && final.levelCostXp > 0 ? t('finish.xp.toNext', { left: final.xpToNext, next: final.level + 1 }) : t('finish.xp.level', { level: now.level })}</span>
          </span>
        </div>
      </div>
      {isLevelUp && <p aria-hidden="true" className="font-display text-xl font-bold text-primary motion-safe:animate-[gs-pop_500ms_ease-out]">{t('finish.xp.levelUp')}</p>}
      {isDone && (
        <button type="button" onClick={() => setRunKey((key) => key + 1)} className="flex min-h-9 items-center gap-1.5 self-end text-xs text-muted-foreground">
          <RotateCcw aria-hidden="true" className="size-3.5" />
          {t('finish.xp.replay')}
        </button>
      )}
    </section>
  )
}
