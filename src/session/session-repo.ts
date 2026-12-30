import { newId, type GetStrongDb } from '@/db/db'
import type { Exercise, Session, SessionExercise, SetEntry, SetKind, SetValues, TemplateExercise } from '@/db/types'
import { JOG_WARMUP_SECONDS } from '@/exercises/default-templates'
import { t } from '@/i18n/translate'
import { templateDisplayName } from '@/templates/template-display-name'
import { loadSessionPlan } from './session-plan'
import { buildPrefilledSet, buildWarmupValues, defaultSetPlan, getPreviousSets, planSets, type SetPlan } from './prefill'

type Direction = 'up' | 'down'

const SET_VALUE_FIELDS = ['weightKg', 'reps', 'durationSec', 'distanceM'] as const

export interface SessionDetail {
  session: Session
  exercises: { sessionExercise: SessionExercise; exercise: Exercise; sets: SetEntry[] }[]
}

function createPrefilledSet(
  sessionExercise: SessionExercise,
  order: number,
  previous: SetEntry[],
  current: SetEntry[],
): SetEntry {
  const set: SetEntry = {
    id: newId(),
    sessionId: sessionExercise.sessionId,
    sessionExerciseId: sessionExercise.id,
    exerciseId: sessionExercise.exerciseId,
    order,
    done: false,
  }
  const values = buildPrefilledSet(previous, current, order)
  for (const field of SET_VALUE_FIELDS) {
    if (values[field] !== undefined) set[field] = values[field]
  }
  if (hasAnyValue(set)) set.isPrefilled = true
  return set
}

function createPlannedSets(
  sessionExercise: SessionExercise,
  plan: SetPlan,
  previous: SetEntry[],
  isAssisted = false,
): SetEntry[] {
  return planSets(plan, previous, isAssisted).map(({ kind, values }, order) => {
    const set: SetEntry = {
      id: newId(),
      sessionId: sessionExercise.sessionId,
      sessionExerciseId: sessionExercise.id,
      exerciseId: sessionExercise.exerciseId,
      order,
      done: false,
    }
    for (const field of SET_VALUE_FIELDS) {
      if (values[field] !== undefined) set[field] = values[field]
    }
    if (kind && kind !== 'normal') set.kind = kind
    if (hasAnyValue(set)) set.isPrefilled = true
    return set
  })
}

function createSessionExercise(sessionId: string, exerciseId: string, order: number): SessionExercise {
  return { id: newId(), sessionId, exerciseId, order, note: '' }
}

function hasAnyValue(set: SetEntry): boolean {
  return SET_VALUE_FIELDS.some((field) => set[field] !== undefined)
}

function sortByOrder<Row extends { order: number }>(rows: Row[]): Row[] {
  return [...rows].sort((first, second) => first.order - second.order)
}

async function listSessionExercises(db: GetStrongDb, sessionId: string): Promise<SessionExercise[]> {
  return sortByOrder(await db.sessionExercises.where('sessionId').equals(sessionId).toArray())
}

async function listSets(db: GetStrongDb, sessionExerciseId: string): Promise<SetEntry[]> {
  return sortByOrder(await db.sets.where('sessionExerciseId').equals(sessionExerciseId).toArray())
}

async function renumberSessionExercises(db: GetStrongDb, sessionId: string): Promise<void> {
  const rows = await listSessionExercises(db, sessionId)
  await db.sessionExercises.bulkPut(rows.map((row, index) => ({ ...row, order: index })))
}

async function renumberSets(db: GetStrongDb, sessionExerciseId: string): Promise<void> {
  const rows = await listSets(db, sessionExerciseId)
  await db.sets.bulkPut(rows.map((row, index) => ({ ...row, order: index })))
}

async function swapWithNeighbour<Row extends { order: number }>(
  rows: Row[],
  isTarget: (row: Row) => boolean,
  direction: Direction,
  save: (changed: Row[]) => Promise<unknown>,
): Promise<void> {
  const index = rows.findIndex(isTarget)
  const neighbourIndex = direction === 'up' ? index - 1 : index + 1
  if (index === -1 || neighbourIndex < 0 || neighbourIndex >= rows.length) return
  const target = rows[index]
  const neighbour = rows[neighbourIndex]
  await save([
    { ...target, order: neighbour.order },
    { ...neighbour, order: target.order },
  ])
}

async function withExerciseFlags(db: GetStrongDb, entries: PlanEntry[]) {
  const exercises = await db.exercises.bulkGet(entries.map((entry) => entry.exerciseId))
  return entries.flatMap((entry, index) => {
    const exercise = exercises[index]
    return exercise ? [{ ...entry, isAssisted: exercise.isAssisted === true }] : []
  })
}

/** A template-style entry that may also say how many reps to fill in when the exercise is new to the person. */
export type PlanEntry = TemplateExercise & { reps?: number }

/** A ready list of exercises to start a workout with, when it comes from neither a template nor a past workout. */
export interface StartPlan {
  name: string
  entries: PlanEntry[]
}

interface LoadedPlan {
  name: string
  templateId?: string
  entries: (PlanEntry & { isAssisted: boolean })[]
}

async function loadTemplatePlan(db: GetStrongDb, templateId: string): Promise<LoadedPlan> {
  const template = await db.templates.get(templateId)
  if (!template || template.archived) throw new Error('Template not found')
  return { name: templateDisplayName(template), templateId: template.id, entries: await withExerciseFlags(db, template.exercises) }
}

async function loadRepeatPlan(db: GetStrongDb, sessionId: string): Promise<LoadedPlan> {
  const { session, entries } = await loadSessionPlan(db, sessionId)
  return { name: session.name, templateId: session.templateId, entries: await withExerciseFlags(db, entries) }
}

async function loadGivenPlan(db: GetStrongDb, plan: StartPlan): Promise<LoadedPlan> {
  return { name: plan.name, entries: await withExerciseFlags(db, plan.entries) }
}

function loadPlan(db: GetStrongDb, opts: StartSessionOptions): Promise<LoadedPlan> | undefined {
  if (opts.plan) return loadGivenPlan(db, opts.plan)
  if (opts.templateId) return loadTemplatePlan(db, opts.templateId)
  if (opts.repeatSessionId) return loadRepeatPlan(db, opts.repeatSessionId)
  return undefined
}

async function addTemplateExercises(
  db: GetStrongDb,
  sessionId: string,
  entries: (PlanEntry & { isAssisted: boolean })[],
): Promise<void> {
  const sessionSupersetIds = new Map<string, string>()
  const sessionExercises = entries.map((entry, order) => {
    const sessionExercise = createSessionExercise(sessionId, entry.exerciseId, order)
    if (entry.supersetId) {
      if (!sessionSupersetIds.has(entry.supersetId)) sessionSupersetIds.set(entry.supersetId, newId())
      sessionExercise.supersetId = sessionSupersetIds.get(entry.supersetId)
    }
    return sessionExercise
  })
  const sets: SetEntry[] = []
  for (const [index, sessionExercise] of sessionExercises.entries()) {
    const previous = await getPreviousSets(db, sessionExercise.exerciseId, sessionId)
    const { sets: setCount, warmupSets = 0, durationSec, reps } = entries[index]
    const plan = { sets: setCount, warmupSets, durationSec, reps }
    sets.push(...createPlannedSets(sessionExercise, plan, previous, entries[index].isAssisted))
  }
  await db.sessionExercises.bulkAdd(sessionExercises)
  await db.sets.bulkAdd(sets)
}

/** The open workout, if any. Reads the table in one go: a Dexie `.filter()` walks it row by row, which is many times slower. */
export async function getActiveSession(db: GetStrongDb): Promise<Session | undefined> {
  return (await db.sessions.toArray()).find((session) => session.endedAt === undefined)
}

const WARMUP_PLAN: SetPlan = { sets: 1, warmupSets: 1, durationSec: JOG_WARMUP_SECONDS }

async function insertWarmupExercise(db: GetStrongDb, sessionId: string, exerciseId: string): Promise<void> {
  const existing = await listSessionExercises(db, sessionId)
  await db.sessionExercises.bulkPut(existing.map((row) => ({ ...row, order: row.order + 1 })))
  const sessionExercise = createSessionExercise(sessionId, exerciseId, 0)
  await db.sessionExercises.add(sessionExercise)
  const previous = await getPreviousSets(db, exerciseId, sessionId)
  await db.sets.bulkAdd(createPlannedSets(sessionExercise, WARMUP_PLAN, previous))
}

export async function templateStartsWithCardio(db: GetStrongDb, templateId: string): Promise<boolean> {
  const firstExerciseId = (await db.templates.get(templateId))?.exercises[0]?.exerciseId
  const firstExercise = firstExerciseId ? await db.exercises.get(firstExerciseId) : undefined
  return firstExercise?.group === 'cardio'
}

interface StartSessionOptions {
  templateId?: string
  repeatSessionId?: string
  /** Exercises worked out elsewhere, e.g. by Start with help. */
  plan?: StartPlan
  warmupExerciseId?: string
  now?: number
}

export function startSession(db: GetStrongDb, opts: StartSessionOptions): Promise<Session> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.templates, db.exercises], async () => {
    if (await getActiveSession(db)) throw new Error('A workout is already in progress')
    const loaded = await loadPlan(db, opts)
    const session: Session = {
      id: newId(),
      name: loaded?.name ?? t('session.defaultName'),
      templateId: loaded?.templateId,
      startedAt: opts.now ?? Date.now(),
      comment: '',
    }
    await db.sessions.add(session)
    if (loaded) await addTemplateExercises(db, session.id, loaded.entries)
    if (opts.warmupExerciseId) await insertWarmupExercise(db, session.id, opts.warmupExerciseId)
    return session
  })
}

export function addExerciseToSession(
  db: GetStrongDb,
  sessionId: string,
  exerciseId: string,
  plan?: SetPlan,
): Promise<SessionExercise> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.exercises], async () => {
    const order = await db.sessionExercises.where('sessionId').equals(sessionId).count()
    const sessionExercise = createSessionExercise(sessionId, exerciseId, order)
    await db.sessionExercises.add(sessionExercise)
    const isFinished = (await db.sessions.get(sessionId))?.endedAt !== undefined
    if (isFinished) {
      await db.sets.add(createPrefilledSet(sessionExercise, 0, [], []))
      return sessionExercise
    }
    const exercise = await db.exercises.get(exerciseId)
    const previous = await getPreviousSets(db, exerciseId, sessionId)
    const setPlan = plan ?? defaultSetPlan(exercise?.setType ?? 'weight_reps')
    await db.sets.bulkAdd(createPlannedSets(sessionExercise, setPlan, previous, exercise?.isAssisted))
    return sessionExercise
  })
}

export function removeExerciseFromSession(db: GetStrongDb, sessionExerciseId: string): Promise<void> {
  return db.transaction('rw', [db.sessionExercises, db.sets], async () => {
    const sessionExercise = await db.sessionExercises.get(sessionExerciseId)
    if (!sessionExercise) return
    await db.sets.where('sessionExerciseId').equals(sessionExerciseId).delete()
    await db.sessionExercises.delete(sessionExerciseId)
    await renumberSessionExercises(db, sessionExercise.sessionId)
  })
}

function planFromSets(sets: SetEntry[]): SetPlan | undefined {
  if (sets.length === 0) return undefined
  const warmupSets = sets.filter((set) => set.kind === 'warmup').length
  return { sets: sets.length, warmupSets }
}

export function replaceExerciseInSession(db: GetStrongDb, sessionExerciseId: string, exerciseId: string): Promise<void> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets, db.exercises], async () => {
    const sessionExercise = await db.sessionExercises.get(sessionExerciseId)
    const exercise = await db.exercises.get(exerciseId)
    if (!sessionExercise || !exercise) return
    const oldSets = await db.sets.where('sessionExerciseId').equals(sessionExerciseId).toArray()
    const replaced: SessionExercise = { ...sessionExercise, exerciseId, note: '' }
    const previous = await getPreviousSets(db, exerciseId, sessionExercise.sessionId)
    const plan = planFromSets(oldSets) ?? defaultSetPlan(exercise.setType)
    await db.sets.bulkDelete(oldSets.map((set) => set.id))
    await db.sessionExercises.put(replaced)
    await db.sets.bulkAdd(createPlannedSets(replaced, plan, previous, exercise.isAssisted))
  })
}

export function moveExercise(db: GetStrongDb, sessionExerciseId: string, direction: Direction): Promise<void> {
  return db.transaction('rw', db.sessionExercises, async () => {
    const sessionExercise = await db.sessionExercises.get(sessionExerciseId)
    if (!sessionExercise) return
    const siblings = await listSessionExercises(db, sessionExercise.sessionId)
    await swapWithNeighbour(siblings, (row) => row.id === sessionExerciseId, direction, (changed) =>
      db.sessionExercises.bulkPut(changed),
    )
  })
}

/** Moves the exercise at `fromIndex` to `toIndex` in a workout, as after a drag. */
export function reorderExercise(db: GetStrongDb, sessionId: string, fromIndex: number, toIndex: number): Promise<void> {
  return db.transaction('rw', db.sessionExercises, async () => {
    const ordered = await listSessionExercises(db, sessionId)
    if (fromIndex === toIndex || !ordered[fromIndex] || !ordered[toIndex]) return
    const [moved] = ordered.splice(fromIndex, 1)
    ordered.splice(toIndex, 0, moved)
    const changed = ordered.flatMap((row, order) => (row.order === order ? [] : [{ ...row, order }]))
    await db.sessionExercises.bulkPut(changed)
  })
}

export function addSet(db: GetStrongDb, sessionExerciseId: string): Promise<SetEntry> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets], async () => {
    const sessionExercise = await db.sessionExercises.get(sessionExerciseId)
    if (!sessionExercise) throw new Error('Session exercise not found')
    const current = await listSets(db, sessionExerciseId)
    const isFinished = (await db.sessions.get(sessionExercise.sessionId))?.endedAt !== undefined
    const previous = isFinished ? [] : await getPreviousSets(db, sessionExercise.exerciseId, sessionExercise.sessionId)
    const set = createPrefilledSet(sessionExercise, current.length, previous, isFinished ? [] : current)
    await db.sets.add(set)
    return set
  })
}

async function requireSet(db: GetStrongDb, setId: string): Promise<SetEntry> {
  const set = await db.sets.get(setId)
  if (!set) throw new Error('Set not found')
  return set
}

export function updateSet(db: GetStrongDb, setId: string, patch: Partial<SetValues>): Promise<void> {
  return db.transaction('rw', db.sets, async () => {
    const updated: SetEntry = { ...(await requireSet(db, setId)) }
    delete updated.isPrefilled
    for (const field of SET_VALUE_FIELDS) {
      if (!(field in patch)) continue
      if (patch[field] === undefined) delete updated[field]
      else updated[field] = patch[field]
    }
    await db.sets.put(updated)
  })
}

export function setSetKind(db: GetStrongDb, setId: string, kind: SetKind): Promise<void> {
  return db.transaction('rw', db.sets, async () => {
    const updated: SetEntry = { ...(await requireSet(db, setId)) }
    if (kind === 'normal') delete updated.kind
    else updated.kind = kind
    await db.sets.put(updated)
  })
}

export function isWorkingSet(set: SetEntry): boolean {
  return set.kind !== 'warmup'
}

export function applyTargetWeight(db: GetStrongDb, sessionExerciseId: string, weightKg: number, reps: number): Promise<void> {
  return db.transaction('rw', [db.sets, db.exercises], async () => {
    const sets = (await listSets(db, sessionExerciseId)).filter((set) => !set.done)
    const exercise = sets[0] ? await db.exercises.get(sets[0].exerciseId) : undefined
    const warmups = sets.filter((set) => set.kind === 'warmup')
    const changed = sets.map((set): SetEntry => {
      if (set.kind !== 'warmup') return { ...set, weightKg, reps, isPrefilled: true }
      if (exercise?.isAssisted) return set
      const values = buildWarmupValues(weightKg, warmups.indexOf(set), warmups.length)
      return { ...set, ...values, isPrefilled: true }
    })
    await db.sets.bulkPut(changed)
  })
}

export function setSetRpe(db: GetStrongDb, setId: string, rpe: number | undefined): Promise<void> {
  return db.transaction('rw', db.sets, async () => {
    const updated: SetEntry = { ...(await requireSet(db, setId)) }
    if (rpe === undefined) delete updated.rpe
    else updated.rpe = rpe
    await db.sets.put(updated)
  })
}

export function linkSupersetWithNext(db: GetStrongDb, sessionExerciseId: string): Promise<void> {
  return db.transaction('rw', db.sessionExercises, async () => {
    const current = await db.sessionExercises.get(sessionExerciseId)
    if (!current) return
    const siblings = await listSessionExercises(db, current.sessionId)
    const next = siblings[siblings.findIndex((row) => row.id === sessionExerciseId) + 1]
    if (!next) return
    const supersetId = current.supersetId ?? next.supersetId ?? newId()
    await db.sessionExercises.bulkPut([
      { ...current, supersetId },
      { ...next, supersetId },
    ])
  })
}

export function leaveSuperset(db: GetStrongDb, sessionExerciseId: string): Promise<void> {
  return db.transaction('rw', db.sessionExercises, async () => {
    const current = await db.sessionExercises.get(sessionExerciseId)
    if (!current?.supersetId) return
    const remaining = (await listSessionExercises(db, current.sessionId)).filter(
      (row) => row.supersetId === current.supersetId && row.id !== sessionExerciseId,
    )
    const leaving = [current, ...(remaining.length === 1 ? remaining : [])]
    await db.sessionExercises.bulkPut(
      leaving.map((row) => {
        const updated = { ...row }
        delete updated.supersetId
        return updated
      }),
    )
  })
}

export function removeSet(db: GetStrongDb, setId: string): Promise<SetEntry | undefined> {
  return db.transaction('rw', db.sets, async () => {
    const set = await db.sets.get(setId)
    if (!set) return undefined
    await db.sets.delete(setId)
    await renumberSets(db, set.sessionExerciseId)
    return set
  })
}

export function restoreSet(db: GetStrongDb, set: SetEntry): Promise<void> {
  return db.transaction('rw', [db.sessionExercises, db.sets], async () => {
    if (!(await db.sessionExercises.get(set.sessionExerciseId))) return
    const siblings = await listSets(db, set.sessionExerciseId)
    await db.sets.bulkPut(siblings.map((row) => (row.order >= set.order ? { ...row, order: row.order + 1 } : row)))
    await db.sets.add(set)
    await renumberSets(db, set.sessionExerciseId)
  })
}

export function moveSet(db: GetStrongDb, setId: string, direction: Direction): Promise<void> {
  return db.transaction('rw', db.sets, async () => {
    const set = await db.sets.get(setId)
    if (!set) return
    const siblings = await listSets(db, set.sessionExerciseId)
    await swapWithNeighbour(siblings, (row) => row.id === setId, direction, (changed) =>
      db.sets.bulkPut(changed),
    )
  })
}

export function toggleSetDone(db: GetStrongDb, setId: string, now: number = Date.now()): Promise<SetEntry> {
  return db.transaction('rw', db.sets, async () => {
    const toggled: SetEntry = { ...(await requireSet(db, setId)) }
    toggled.done = !toggled.done
    if (toggled.done) {
      toggled.completedAt = now
      delete toggled.isPrefilled
    } else delete toggled.completedAt
    await db.sets.put(toggled)
    return toggled
  })
}

function isDroppedOnFinish(set: SetEntry): boolean {
  return !set.done && (!hasAnyValue(set) || set.isPrefilled === true)
}

export function countSetsToDrop(sets: SetEntry[]): number {
  return sets.filter(isDroppedOnFinish).length
}

async function dropEmptySetsAndExercises(db: GetStrongDb, sessionId: string): Promise<void> {
  const sets = await db.sets.where('sessionId').equals(sessionId).toArray()
  await db.sets.bulkDelete(sets.filter(isDroppedOnFinish).map((set) => set.id))
  const sessionExercises = await listSessionExercises(db, sessionId)
  for (const sessionExercise of sessionExercises) {
    const remainingSets = await db.sets.where('sessionExerciseId').equals(sessionExercise.id).count()
    const hasNote = sessionExercise.note.trim() !== ''
    if (remainingSets === 0 && !hasNote) await db.sessionExercises.delete(sessionExercise.id)
    else await renumberSets(db, sessionExercise.id)
  }
  await renumberSessionExercises(db, sessionId)
}

export function finishSession(db: GetStrongDb, sessionId: string, now: number = Date.now()): Promise<void> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets], async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) throw new Error('Session not found')
    await db.sessions.put({ ...session, endedAt: now })
    await dropEmptySetsAndExercises(db, sessionId)
  })
}

export function discardSession(db: GetStrongDb, sessionId: string): Promise<void> {
  return db.transaction('rw', [db.sessions, db.sessionExercises, db.sets], async () => {
    await db.sets.where('sessionId').equals(sessionId).delete()
    await db.sessionExercises.where('sessionId').equals(sessionId).delete()
    await db.sessions.delete(sessionId)
  })
}

export function getSessionDetail(db: GetStrongDb, sessionId: string): Promise<SessionDetail> {
  return db.transaction('r', [db.sessions, db.sessionExercises, db.sets, db.exercises], async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) throw new Error('Session not found')
    const sessionExercises = await listSessionExercises(db, sessionId)
    const exercises = await db.exercises.bulkGet(sessionExercises.map((row) => row.exerciseId))
    const sets = await db.sets.where('sessionId').equals(sessionId).toArray()
    return {
      session,
      exercises: sessionExercises.flatMap((sessionExercise, index) => {
        const exercise = exercises[index]
        if (!exercise) return []
        const ownSets = sortByOrder(sets.filter((set) => set.sessionExerciseId === sessionExercise.id))
        return [{ sessionExercise, exercise, sets: ownSets }]
      }),
    }
  })
}

export interface FinishedSessionEdit {
  name: string
  startedAt: number
  durationMin: number
}

export const MAX_SESSION_MINUTES = 24 * 60

function validateSessionEdit(edit: FinishedSessionEdit, now: number): void {
  if (edit.name.trim() === '') throw new Error(t('session.errors.nameMissing'))
  if (!Number.isFinite(edit.startedAt) || edit.startedAt > now) throw new Error(t('session.errors.startInFuture'))
  const isWholeMinutes = Number.isInteger(edit.durationMin)
  if (!isWholeMinutes || edit.durationMin < 1 || edit.durationMin > MAX_SESSION_MINUTES) {
    throw new Error(t('session.errors.durationRange', { max: String(MAX_SESSION_MINUTES) }))
  }
}

/** Renames and re-times a finished workout; set timestamps move with the start. */
export async function updateFinishedSession(
  db: GetStrongDb,
  sessionId: string,
  edit: FinishedSessionEdit,
  now: number = Date.now(),
): Promise<void> {
  validateSessionEdit(edit, now)
  await db.transaction('rw', [db.sessions, db.sets], async () => {
    const session = await db.sessions.get(sessionId)
    if (!session || session.endedAt === undefined) throw new Error('Session not found')
    const shiftMs = edit.startedAt - session.startedAt
    await db.sessions.update(sessionId, {
      name: edit.name.trim(),
      startedAt: edit.startedAt,
      endedAt: edit.startedAt + edit.durationMin * 60_000,
    })
    await db.sets
      .where('sessionId')
      .equals(sessionId)
      .modify((set) => {
        if (set.completedAt !== undefined) set.completedAt += shiftMs
      })
  })
}

export function deleteSession(db: GetStrongDb, sessionId: string): Promise<void> {
  return discardSession(db, sessionId)
}

export function calculateVolumeKg(entries: { exercise: Exercise; sets: SetEntry[] }[]): number {
  return entries
    .filter((entry) => entry.exercise.setType === 'weight_reps')
    .flatMap((entry) => entry.sets)
    .filter((set) => set.done && isWorkingSet(set))
    .reduce((total, set) => total + (set.weightKg ?? 0) * (set.reps ?? 0), 0)
}

export interface FinishedSessionSummary {
  session: Session
  durationMs: number
  exerciseCount: number
  volumeKg: number
}

function groupBySessionId<Row extends { sessionId: string }>(rows: Row[]): Map<string, Row[]> {
  const groups = new Map<string, Row[]>()
  for (const row of rows) groups.set(row.sessionId, [...(groups.get(row.sessionId) ?? []), row])
  return groups
}

export function listFinishedSessions(db: GetStrongDb): Promise<FinishedSessionSummary[]> {
  return db.transaction('r', [db.sessions, db.sessionExercises, db.sets, db.exercises], async () => {
    const finished = (await db.sessions.toArray()).filter((session) => session.endedAt !== undefined)
    const finishedIds = new Set(finished.map((session) => session.id))
    const isFinished = (row: { sessionId: string }) => finishedIds.has(row.sessionId)
    const sessionExercisesById = groupBySessionId((await db.sessionExercises.toArray()).filter(isFinished))
    const setsById = groupBySessionId((await db.sets.toArray()).filter(isFinished))
    const exercises = new Map((await db.exercises.toArray()).map((exercise) => [exercise.id, exercise]))
    return finished
      .sort((first, second) => second.startedAt - first.startedAt)
      .map((session) => {
        const sessionExercises = sessionExercisesById.get(session.id) ?? []
        const sets = setsById.get(session.id) ?? []
        const entries = sessionExercises.flatMap((sessionExercise) => {
          const exercise = exercises.get(sessionExercise.exerciseId)
          if (!exercise) return []
          return [{ exercise, sets: sets.filter((set) => set.sessionExerciseId === sessionExercise.id) }]
        })
        return {
          session,
          durationMs: (session.endedAt ?? session.startedAt) - session.startedAt,
          exerciseCount: sessionExercises.length,
          volumeKg: calculateVolumeKg(entries),
        }
      })
  })
}
