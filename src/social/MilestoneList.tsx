import type { ReactNode } from 'react'
import { formatSessionDay } from '@/history/format-session'
import { describeMilestone, type SharedMilestone } from './milestones'
import { t } from '@/i18n/translate'

/** A friend's or public profile's latest level-ups, achievements and records, newest first. Renders nothing when empty. */
export function MilestoneList({ milestones, renderAction }: { milestones: SharedMilestone[]; renderAction?: (milestone: SharedMilestone) => ReactNode }) {
  if (milestones.length === 0) return null
  return (
    <section aria-label={t('social.milestones.title')} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{t('social.milestones.title')}</h2>
      <ul className="flex flex-col gap-2">
        {milestones.map((milestone) => (
          <li key={milestone.kind === 'achievement' ? `achievement-${milestone.achievementId}` : `${milestone.kind}-${milestone.at}`} className="flex items-center justify-between gap-3 rounded-xl bg-card px-4 py-3">
            <span className="flex flex-col">
              <span className="font-medium">{describeMilestone(milestone)}</span>
              <span className="text-sm text-muted-foreground">{formatSessionDay(milestone.at)}</span>
            </span>
            {renderAction?.(milestone)}
          </li>
        ))}
      </ul>
    </section>
  )
}
