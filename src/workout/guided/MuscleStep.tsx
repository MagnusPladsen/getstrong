import { ArrowRight } from 'lucide-react'
import { BodySvg } from '@/exercises/BodyFigure'
import { DIAGRAM_COLORS, MUSCLE_TO_DIAGRAM } from '@/exercises/muscles'
import { t } from '@/i18n/translate'
import { cn } from '@/lib/utils'
import { ChoiceButton } from './ChoiceButton'
import { GUIDED_TARGETS, TARGET_MUSCLES, type GuidedTarget } from './exercise-traits'
import type { MuscleSuggestion } from './guided-data'
import { listTargets, matchingPreset, orderedTargets, PRESET_IDS, type PresetId } from './presets'

interface MuscleStepProps {
  targets: ReadonlySet<GuidedTarget>
  suggestion?: MuscleSuggestion
  onToggle: (target: GuidedTarget) => void
  /** A quick pick chooses its areas and goes straight on. */
  onPreset: (preset: PresetId) => void
}

const SECTION_LABEL_CLASS = 'text-sm font-medium text-muted-foreground'

function suggestionText(suggestion: MuscleSuggestion): string {
  const area = t(`workout.guided.suggestion.areas.${suggestion.area}`)
  return suggestion.days === undefined ? t('workout.guided.suggestion.never', { area }) : t('workout.guided.suggestion.days', { area, count: suggestion.days })
}

/** Front and back of the body with the chosen areas lit. */
function PickedMuscles({ targets }: { targets: ReadonlySet<GuidedTarget> }) {
  const picked = orderedTargets(targets)
  const slugs = picked.flatMap((target) => TARGET_MUSCLES[target]).flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle])
  const colorBySlug = new Map(slugs.map((slug) => [slug, DIAGRAM_COLORS.full]))
  const label = picked.length > 0 ? t('workout.guided.muscles.diagramPicked', { muscles: listTargets(picked) }) : t('workout.guided.muscles.diagramNone')
  return (
    <div role="img" aria-label={label} className="flex shrink-0 justify-center gap-3 [@media(max-height:619px)]:hidden">
      <BodySvg side="front" colorBySlug={colorBySlug} className="h-28 w-auto" />
      <BodySvg side="back" colorBySlug={colorBySlug} className="h-28 w-auto" />
    </div>
  )
}

/** Step 1: what to train. Quick picks first, single areas under them, the body lighting up as you choose. */
export function MuscleStep({ targets, suggestion, onToggle, onPreset }: MuscleStepProps) {
  const activePreset = matchingPreset(targets)
  return (
    <div className="flex flex-col gap-3">
      {suggestion && (
        <button
          type="button"
          onClick={() => onPreset(suggestion.area)}
          className="flex min-h-14 items-center gap-3 rounded-xl border border-primary/50 bg-primary/10 px-3 py-2 text-left active:bg-primary/20"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm text-muted-foreground">{suggestionText(suggestion)}</span>
            <span className="font-semibold">{t(`workout.guided.suggestion.pick.${suggestion.area}`)}</span>
          </span>
          <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
        </button>
      )}
      <section aria-labelledby="guided-presets" className="flex flex-col gap-2">
        <h3 id="guided-presets" className={SECTION_LABEL_CLASS}>
          {t('workout.guided.muscles.presets')}
        </h3>
        <div className="flex flex-wrap gap-2">
          {PRESET_IDS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={activePreset === preset}
              onClick={() => onPreset(preset)}
              className={cn(
                'flex min-h-11 items-center rounded-full border px-3.5 font-semibold active:bg-secondary',
                activePreset === preset ? 'border-primary bg-primary/15' : 'border-border bg-card',
              )}
            >
              {t(`workout.guided.presets.${preset}`)}
            </button>
          ))}
        </div>
      </section>
      <section aria-labelledby="guided-own" className="flex flex-col gap-2">
        <h3 id="guided-own" className={SECTION_LABEL_CLASS}>
          {t('workout.guided.muscles.own')}
        </h3>
        <PickedMuscles targets={targets} />
        <div className="grid grid-cols-2 gap-2">
          {GUIDED_TARGETS.map((target) => (
            <ChoiceButton key={target} isSelected={targets.has(target)} onSelect={() => onToggle(target)}>
              {t(`workout.guided.targets.${target}`)}
            </ChoiceButton>
          ))}
        </div>
      </section>
    </div>
  )
}
