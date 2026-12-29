import { CalendarClock, EllipsisVertical, Play, Share2, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ActionSheet } from '@/components/ActionSheet'
import { BottomSheet } from '@/components/BottomSheet'
import { db } from '@/db/db'
import { loadFinishData, type FinishData } from '@/finish/finish-data'
import { buildStorySlides } from '@/finish/story-slides'
import { WorkoutStory } from '@/finish/WorkoutStory'
import { XpCard } from '@/finish/XpCard'
import { t } from '@/i18n/translate'
import { dismissToast } from '@/lib/toast'
import type { WeightUnit } from '@/lib/units'
import { workoutDisplayName } from '@/templates/template-display-name'

type OpenView = 'menu' | 'story' | 'xp' | undefined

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

function XpSheet({ data, onClose }: { data: FinishData; onClose: () => void }) {
  return (
    <BottomSheet ariaLabel={t('history.extras.xpDialog', { name: workoutDisplayName(data.session) })} onClose={onClose}>
      <XpCard workoutXp={data.workoutXp} />
      <button type="button" onClick={onClose} className="min-h-12 rounded-2xl bg-primary font-semibold text-primary-foreground">
        {t('history.extras.close')}
      </button>
    </BottomSheet>
  )
}

interface PastWorkoutExtrasProps {
  sessionId: string
  unit: WeightUnit
  onShare: () => void
  onEditDetails: () => void
  onDelete: () => void
}

/** The ⋮ button on a finished workout and its sheet: share, replay the story, see the XP, change the date, delete. */
export function PastWorkoutExtras({ sessionId, unit, onShare, onEditDetails, onDelete }: PastWorkoutExtrasProps) {
  const [openView, setOpenView] = useState<OpenView>()
  const data = useFinishDataWhen(sessionId, openView === 'story' || openView === 'xp')
  const close = () => setOpenView(undefined)
  return (
    <>
      <button
        type="button"
        aria-label={t('history.extras.menu')}
        aria-haspopup="dialog"
        onClick={() => {
          dismissToast()
          setOpenView('menu')
        }}
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border active:bg-secondary"
      >
        <EllipsisVertical aria-hidden="true" className="size-5" />
      </button>
      {openView === 'menu' && (
        <ActionSheet
          title={t('history.extras.menu')}
          onClose={close}
          groups={[
            [
              { label: t('history.detail.share'), icon: <Share2 />, onSelect: onShare },
              { label: t('history.extras.story'), icon: <Play />, onSelect: () => setOpenView('story') },
              { label: t('history.extras.xp'), icon: <Sparkles />, onSelect: () => setOpenView('xp') },
            ],
            [{ label: t('history.detail.editDetails'), icon: <CalendarClock />, onSelect: onEditDetails }],
            [{ label: t('history.detail.delete'), icon: <Trash2 />, onSelect: onDelete, isDestructive: true }],
          ]}
        />
      )}
      {data && openView === 'story' && <WorkoutStory data={data} unit={unit} slides={buildStorySlides(data)} startIndex={0} onClose={close} />}
      {data && openView === 'xp' && <XpSheet data={data} onClose={close} />}
    </>
  )
}
