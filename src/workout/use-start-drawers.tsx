import { useState, type ReactNode } from 'react'
import { GuidedStartSheet } from './guided/GuidedStartSheet'
import { PastWorkoutDrawer } from './PastWorkoutDrawer'
import { TemplateDrawer } from './TemplateDrawer'

export type StartDrawer = 'templates' | 'workouts' | 'help'

interface StartHandlers {
  onStartTemplate: (templateId: string) => void
  onRepeat: (sessionId: string) => void
  /** Called when Start with help has started its workout. */
  onGuidedStarted: () => void
}

interface StartDrawersProps extends StartHandlers {
  popularTemplateIds?: ReadonlySet<string>
}

interface StartDrawers {
  openDrawer: StartDrawer | undefined
  open: (drawer: StartDrawer) => void
  /** The open drawer, to render outside the chooser. */
  drawers: ReactNode
}

/**
 * The three things behind the chooser's lower buttons: the template drawer, the past workout drawer and
 * Start with help. A choice closes its drawer first, so the warm-up question or the workout never opens underneath it.
 */
export function useStartDrawers({ popularTemplateIds, onStartTemplate, onRepeat, onGuidedStarted }: StartDrawersProps): StartDrawers {
  const [openDrawer, setOpenDrawer] = useState<StartDrawer>()
  const close = () => setOpenDrawer(undefined)

  function choose(start: () => void) {
    close()
    start()
  }

  const drawers = (
    <>
      {openDrawer === 'templates' && <TemplateDrawer popularTemplateIds={popularTemplateIds} onStart={(templateId) => choose(() => onStartTemplate(templateId))} onClose={close} />}
      {openDrawer === 'workouts' && <PastWorkoutDrawer onRepeat={(sessionId) => choose(() => onRepeat(sessionId))} onHelp={() => setOpenDrawer('help')} onClose={close} />}
      {openDrawer === 'help' && <GuidedStartSheet onClose={close} onStarted={() => choose(onGuidedStarted)} />}
    </>
  )
  return { openDrawer, open: setOpenDrawer, drawers }
}
