import { CircleCheck, Dumbbell, Trophy, X } from 'lucide-react'
import { ArticleTeaser } from '@/help/ArticleTeaser'
import { useState } from 'react'
import { t } from '@/i18n/translate'

const DISMISSED_KEY = 'getstrong.howItWorksDismissed'

function buildSteps() {
  return [
    { Icon: Dumbbell, title: t('home.howItWorks.startTitle'), text: t('home.howItWorks.startText') },
    { Icon: CircleCheck, title: t('home.howItWorks.tickTitle'), text: t('home.howItWorks.tickText') },
    { Icon: Trophy, title: t('home.howItWorks.finishTitle'), text: t('home.howItWorks.finishText') },
  ]
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

function saveDismissed(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Without storage the guide simply shows again next time.
  }
}

/** Three-step guide for someone who has not finished a workout yet. */
export function HowItWorksCard() {
  const [isDismissed, setIsDismissed] = useState(readDismissed)
  if (isDismissed) return null

  function handleDismiss() {
    saveDismissed()
    setIsDismissed(true)
  }

  return (
    <section aria-labelledby="how-it-works-title" className="flex flex-col gap-3 rounded-xl bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 id="how-it-works-title" className="font-semibold">
          {t('home.howItWorks.title')}
        </h2>
        <button type="button" aria-label={t('home.howItWorks.hide')} onClick={handleDismiss} className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground">
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <ol className="flex flex-col gap-3">
        {buildSteps().map(({ Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Icon className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="font-medium">{title}</span>
              <span className="text-sm text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <ArticleTeaser slug="your-first-8-weeks-of-lifting" />
    </section>
  )
}
