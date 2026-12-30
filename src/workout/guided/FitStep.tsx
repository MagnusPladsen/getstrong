import { t } from '@/i18n/translate'
import { ChoiceButton } from './ChoiceButton'
import type { GuidedEquipment } from './exercise-traits'
import { GUIDED_LEVELS, GUIDED_MINUTES, HOME_EQUIPMENT, toggleEquipment, type GuidedFit } from './guided-settings'

interface FitStepProps {
  fit: GuidedFit
  /** The chosen areas in one line, e.g. "Upper body". */
  training: string
  onChange: (fit: GuidedFit) => void
}

const LABEL_CLASS = 'text-sm font-medium text-muted-foreground'
const SEGMENT_CLASS = 'justify-center px-2 text-center [&_svg]:hidden'
const EQUIPMENT_LABEL_KEYS = {
  gym: 'workout.guided.fit.equipmentOptions.gym',
  dumbbells: 'workout.guided.fit.equipmentOptions.dumbbells',
  bench: 'workout.guided.fit.equipmentOptions.bench',
  bands: 'workout.guided.fit.equipmentOptions.bands',
  'pullup-bar': 'workout.guided.fit.equipmentOptions.pullupBar',
} as const satisfies Record<GuidedEquipment, string>

/** Step 2: level, equipment and time. Each is already answered with last time's choice, so most people only tap "Show my plan". */
export function FitStep({ fit, training, onChange }: FitStepProps) {
  const isGym = fit.equipment.includes('gym')
  const toggle = (option: GuidedEquipment) => onChange({ ...fit, equipment: toggleEquipment(fit.equipment, option) })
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
      <section aria-labelledby="guided-equipment" className="flex flex-col gap-2">
        <h3 id="guided-equipment" className={LABEL_CLASS}>
          {t('workout.guided.fit.equipment')}
        </h3>
        <ChoiceButton isSelected={isGym} hint={t('workout.guided.fit.gymHint')} onSelect={() => toggle('gym')} className="min-h-14">
          {t(EQUIPMENT_LABEL_KEYS.gym)}
        </ChoiceButton>
        <p id="guided-home" className="pt-1 text-sm text-muted-foreground">
          {t('workout.guided.fit.home')}
        </p>
        <div role="group" aria-labelledby="guided-home" className="grid grid-cols-2 gap-2">
          {HOME_EQUIPMENT.map((option) => (
            <ChoiceButton key={option} isSelected={fit.equipment.includes(option)} onSelect={() => toggle(option)}>
              {t(EQUIPMENT_LABEL_KEYS[option])}
            </ChoiceButton>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{t('workout.guided.fit.homeHint')}</p>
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
      <p className="text-sm text-muted-foreground">{t('workout.guided.fit.remembered')}</p>
    </div>
  )
}
