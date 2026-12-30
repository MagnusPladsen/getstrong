import { t } from '@/i18n/translate'
import { ChoiceButton } from './ChoiceButton'
import { GUIDED_EQUIPMENT, GUIDED_LEVELS, GUIDED_MINUTES, type GuidedFit } from './guided-settings'

interface FitStepProps {
  fit: GuidedFit
  /** The chosen areas in one line, e.g. "Upper body". */
  training: string
  onChange: (fit: GuidedFit) => void
}

const LABEL_CLASS = 'text-sm font-medium text-muted-foreground'
const SEGMENT_CLASS = 'justify-center px-2 text-center [&_svg]:hidden'

/** Step 2: level, time and equipment. Three questions, each already answered with last time's choice. */
export function FitStep({ fit, training, onChange }: FitStepProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{t('workout.guided.fit.training', { muscles: training })}</p>
      <section aria-labelledby="guided-level" className="flex flex-col gap-2">
        <h3 id="guided-level" className={LABEL_CLASS}>
          {t('workout.guided.fit.level')}
        </h3>
        {GUIDED_LEVELS.map((level) => (
          <ChoiceButton key={level} isSelected={fit.level === level} hint={t(`workout.guided.fit.levels.${level}.text`)} onSelect={() => onChange({ ...fit, level })} className="min-h-14">
            {t(`workout.guided.fit.levels.${level}.name`)}
          </ChoiceButton>
        ))}
      </section>
      <section aria-labelledby="guided-minutes" className="flex flex-col gap-2">
        <h3 id="guided-minutes" className={LABEL_CLASS}>
          {t('workout.guided.fit.minutes')}
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {GUIDED_MINUTES.map((minutes) => (
            <ChoiceButton key={minutes} isSelected={fit.minutes === minutes} onSelect={() => onChange({ ...fit, minutes })} className={SEGMENT_CLASS}>
              {t('workout.guided.fit.minutesOption', { count: minutes })}
            </ChoiceButton>
          ))}
        </div>
      </section>
      <section aria-labelledby="guided-equipment" className="flex flex-col gap-2">
        <h3 id="guided-equipment" className={LABEL_CLASS}>
          {t('workout.guided.fit.equipment')}
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {GUIDED_EQUIPMENT.map((equipment) => (
            <ChoiceButton key={equipment} isSelected={fit.equipment === equipment} onSelect={() => onChange({ ...fit, equipment })} className={SEGMENT_CLASS}>
              {t(`workout.guided.fit.equipmentOptions.${equipment}`)}
            </ChoiceButton>
          ))}
        </div>
      </section>
      <p className="text-sm text-muted-foreground">{t('workout.guided.fit.remembered')}</p>
    </div>
  )
}
