import type { GetStrongDb } from '@/db/db'
import type { Template } from '@/db/types'
import { intlLocale, t } from '@/i18n/translate'
import { loadSessionPlan } from '@/session/session-plan'
import { templateDisplayName, workoutDisplayName } from './template-display-name'
import { isSameTemplatePlan, sessionEntriesForTemplate } from './template-repo'

const FIRST_NAME_SUFFIX = 2

/** How many exercises and sets a plan holds, for a "5 exercises · 16 sets" line. */
export interface PlanSize {
  exerciseCount: number
  setCount: number
}

/** The template a workout was started from, and whether the workout still matches it. */
export interface SourceTemplate {
  template: Template
  name: string
  size: PlanSize
  /** The workout's size as the template would store it, without a warm-up added at the start. */
  workoutSize: PlanSize
  /**
   * True when the workout added to or rearranged the template: new or swapped exercises, another order, more sets
   * or other supersets. A workout that only did less (skipped sets or exercises) has not changed the plan.
   */
  hasChanged: boolean
}

/** What saving a workout as a template would store, and how it relates to the templates you have. */
export interface SessionTemplateDraft {
  /** The workout's own name, used as the template name when it is still free. */
  workoutName: string
  /** `workoutName`, or that name with a number when a template already uses it. */
  suggestedName: string
  /** Names of the templates you can see, lower-cased, to warn about a double. */
  takenNames: string[]
  size: PlanSize
  exerciseNames: string[]
  /** Set when the workout was started from a template that still exists. */
  source?: SourceTemplate
  /** A template you have that already plans exactly this workout, so saving it again would only make a double. */
  savedAs?: Template
}

function sizeOf(exercises: Template['exercises']): PlanSize {
  return { exerciseCount: exercises.length, setCount: exercises.reduce((sum, entry) => sum + entry.sets, 0) }
}

/** "5 exercises · 16 sets" for a plan of that size. */
export function describePlanSize(size: PlanSize): string {
  return `${t('templates.exerciseCount', { count: size.exerciseCount })} · ${t('templates.setCount', { count: size.setCount })}`
}

/** Lower-cases and trims a template name so "Push day " and "push Day" count as the same. */
export function normalizeTemplateName(name: string): string {
  return name.trim().toLocaleLowerCase(intlLocale())
}

/** `name` when no template uses it, otherwise "name 2", "name 3" and so on. */
export function distinctTemplateName(name: string, takenNames: readonly string[]): string {
  const taken = new Set(takenNames)
  if (!taken.has(normalizeTemplateName(name))) return name
  let suffix = FIRST_NAME_SUFFIX
  while (taken.has(normalizeTemplateName(`${name} ${suffix}`))) suffix += 1
  return `${name} ${suffix}`
}

/** True when a workout only did less than its template: the same exercises in the same order, some skipped, none with more sets. */
export function isShortenedPlan(workout: Template['exercises'], template: Template['exercises']): boolean {
  let templateIndex = 0
  for (const entry of workout) {
    while (templateIndex < template.length && template[templateIndex].exerciseId !== entry.exerciseId) templateIndex += 1
    const planned = template[templateIndex]
    if (!planned || entry.sets > planned.sets || (entry.warmupSets ?? 0) > (planned.warmupSets ?? 0)) return false
    templateIndex += 1
  }
  return true
}

/** The template that plans exactly these entries: the one the workout came from if it fits, else the newest that does. */
function findMatchingTemplate(entries: Template['exercises'], templates: Template[], sourceId: string | undefined): Template | undefined {
  if (entries.length === 0) return undefined
  return [...templates]
    .sort((first, second) => Number(second.id === sourceId) - Number(first.id === sourceId) || second.updatedAt - first.updatedAt)
    .find((template) => isSameTemplatePlan(sessionEntriesForTemplate(entries, template), template.exercises))
}

/** Reads a workout the way the "Save as template" sheet and the finish page need it. */
export async function loadSessionTemplateDraft(db: GetStrongDb, sessionId: string): Promise<SessionTemplateDraft | undefined> {
  const session = await db.sessions.get(sessionId)
  if (!session) return undefined
  const { entries } = await loadSessionPlan(db, sessionId)
  const templates = (await db.templates.toArray()).filter((template) => !template.archived)
  const exercises = await db.exercises.bulkGet(entries.map((entry) => entry.exerciseId))
  const takenNames = templates.map((template) => normalizeTemplateName(templateDisplayName(template)))
  const workoutName = workoutDisplayName(session)
  const template = templates.find((candidate) => candidate.id === session.templateId)
  const adapted = template && sessionEntriesForTemplate(entries, template)
  return {
    workoutName,
    suggestedName: distinctTemplateName(workoutName, takenNames),
    takenNames,
    size: sizeOf(entries),
    exerciseNames: exercises.flatMap((exercise) => (exercise ? [exercise.name] : [])),
    source: template &&
      adapted && {
        template,
        name: templateDisplayName(template),
        size: sizeOf(template.exercises),
        workoutSize: sizeOf(adapted),
        hasChanged: !isSameTemplatePlan(adapted, template.exercises) && !isShortenedPlan(adapted, template.exercises),
      },
    savedAs: findMatchingTemplate(entries, templates, session.templateId),
  }
}
