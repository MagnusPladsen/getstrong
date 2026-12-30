import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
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
  /** "I am not sure" is chosen: the whole body is lit and the plan keeps to the simple, well-known exercises. */
  isUnsure: boolean
  suggestion?: MuscleSuggestion
  onToggle: (target: GuidedTarget) => void
  /** A quick pick chooses its areas. The person sees the body light up and goes on with Next. */
  onPreset: (preset: PresetId) => void
  onUnsure: () => void
}

const SECTION_LABEL_CLASS = 'text-sm font-medium text-muted-foreground'
/** The Help article that explains how a plan is put together. */
export const GUIDED_HELP_PATH = '/articles/start-with-help'

/** Which area a tapped part of the drawing belongs to. */
const TARGET_OF_SLUG: ReadonlyMap<string, GuidedTarget> = new Map(
  GUIDED_TARGETS.flatMap((target) => TARGET_MUSCLES[target].flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle].map((slug) => [slug, target] as const))),
)
const SELECTABLE_SLUGS: ReadonlySet<string> = new Set(TARGET_OF_SLUG.keys())

function suggestionText(suggestion: MuscleSuggestion): string {
  const area = t(`workout.guided.suggestion.areas.${suggestion.area}`)
  return suggestion.days === undefined ? t('workout.guided.suggestion.never', { area }) : t('workout.guided.suggestion.days', { area, count: suggestion.days })
}

/**
 * Front and back of the body with the chosen areas lit. Tapping a muscle picks or unpicks its area: a shortcut
 * for people who point, while the buttons under it do the same for keyboards and screen readers.
 */
function PickedMuscles({ targets, onToggle }: Pick<MuscleStepProps, 'targets' | 'onToggle'>) {
  const picked = orderedTargets(targets)
  const slugs = picked.flatMap((target) => TARGET_MUSCLES[target]).flatMap((muscle) => MUSCLE_TO_DIAGRAM[muscle])
  const colorBySlug = new Map(slugs.map((slug) => [slug, DIAGRAM_COLORS.full]))
  const label = picked.length > 0 ? t('workout.guided.muscles.diagramPicked', { muscles: listTargets(picked) }) : t('workout.guided.muscles.diagramNone')
  const handleSelect = (slug: string) => {
    const target = TARGET_OF_SLUG.get(slug)
    if (target) onToggle(target)
  }
  const svgClass = 'h-32 w-auto [@media(max-height:619px)]:h-24'
  return (
    <div role="img" aria-label={label} data-guided-diagram className="flex shrink-0 justify-center gap-4">
      <BodySvg side="front" colorBySlug={colorBySlug} selectableSlugs={SELECTABLE_SLUGS} onSelectSlug={handleSelect} className={svgClass} />
      <BodySvg side="back" colorBySlug={colorBySlug} selectableSlugs={SELECTABLE_SLUGS} onSelectSlug={handleSelect} className={svgClass} />
    </div>
  )
}

/** Step 1: what to train. "I am not sure" first, then quick picks and single areas, the body lighting up as you choose. */
export function MuscleStep({ targets, isUnsure, suggestion, onToggle, onPreset, onUnsure }: MuscleStepProps) {
  const activePreset = isUnsure ? undefined : matchingPreset(targets)
  return (
    <div className="flex flex-col gap-3">
      <ChoiceButton isSelected={isUnsure} hint={t('workout.guided.muscles.unsureHint')} onSelect={onUnsure} className="min-h-14">
        {t('workout.guided.muscles.unsure')}
      </ChoiceButton>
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
        <PickedMuscles targets={targets} onToggle={onToggle} />
        <div className="grid grid-cols-2 gap-2">
          {GUIDED_TARGETS.map((target) => (
            <ChoiceButton key={target} isSelected={targets.has(target)} onSelect={() => onToggle(target)}>
              {t(`workout.guided.targets.${target}`)}
            </ChoiceButton>
          ))}
        </div>
      </section>
      <Link to={GUIDED_HELP_PATH} className="flex min-h-11 items-center self-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
        {t('workout.guided.muscles.howItWorks')}
      </Link>
    </div>
  )
}
