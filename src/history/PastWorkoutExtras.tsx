import { useEffect, useState } from 'react'
import { OverflowMenu } from '@/components/OverflowMenu'
import { db } from '@/db/db'
import { loadFinishData, type FinishData } from '@/finish/finish-data'
import { buildStorySlides } from '@/finish/story-slides'
import { WorkoutStory } from '@/finish/WorkoutStory'
import { XpCard } from '@/finish/XpCard'
import { t } from '@/i18n/translate'
import type { WeightUnit } from '@/lib/units'
import { workoutDisplayName } from '@/templates/template-display-name'

type OpenView = 'story' | 'xp' | undefined

function useFinishDataWhen(sessionId: string, isNeeded: boolean): FinishData | undefined {
  const [data, setData] = useState<FinishData>()
  useEffect(() => {
    if (!isNeeded) return
    let isCurrent = true
    void loadFinishData(db, sessionId).then((loaded) => {
      if (isCurrent) setData(loaded)
    })
    return () => {
      isCurrent = false
    }
  }, [sessionId, isNeeded])
  return data
}

function XpDialog({ data, onClose }: { data: FinishData; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 lg:items-center">
      <div role="dialog" aria-modal="true" aria-label={t('history.extras.xpDialog', { name: workoutDisplayName(data.session) })} className="flex w-full max-w-lg flex-col gap-3 rounded-2xl border border-border bg-background p-4">
        <XpCard workoutXp={data.workoutXp} />
        <button type="button" onClick={onClose} className="min-h-11 rounded-full bg-primary font-semibold text-primary-foreground">
          {t('history.extras.close')}
        </button>
      </div>
    </div>
  )
}

/** The ⋯ menu on a finished workout: replay its story or see the XP it earned and why. */
export function PastWorkoutExtras({ sessionId, unit }: { sessionId: string; unit: WeightUnit }) {
  const [openView, setOpenView] = useState<OpenView>()
  const data = useFinishDataWhen(sessionId, openView !== undefined)
  const close = () => setOpenView(undefined)
  return (
    <>
      <OverflowMenu
        label={t('history.extras.menu')}
        items={[
          { label: t('history.extras.story'), onSelect: () => setOpenView('story') },
          { label: t('history.extras.xp'), onSelect: () => setOpenView('xp') },
        ]}
      />
      {data && openView === 'story' && <WorkoutStory data={data} unit={unit} slides={buildStorySlides(data)} startIndex={0} onClose={close} />}
      {data && openView === 'xp' && <XpDialog data={data} onClose={close} />}
    </>
  )
}
