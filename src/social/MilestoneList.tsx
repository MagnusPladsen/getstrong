import { formatSessionDay } from '@/history/format-session'
import { describeMilestone, type SharedMilestone } from './milestones'

/** A friend's or public profile's latest level-ups, achievements and records, newest first. Renders nothing when empty. */
export function MilestoneList({ milestones }: { milestones: SharedMilestone[] }) {
  if (milestones.length === 0) return null
  return (
    <section aria-label="Milestones" className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">Milestones</h2>
      <ul className="flex flex-col gap-2">
        {milestones.map((milestone) => (
          <li key={`${milestone.kind}-${milestone.at}`} className="flex items-center justify-between gap-3 rounded-xl bg-card px-4 py-3">
            <span className="font-medium">{describeMilestone(milestone)}</span>
            <span className="shrink-0 text-sm text-muted-foreground">{formatSessionDay(milestone.at)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
