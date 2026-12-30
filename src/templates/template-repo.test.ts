import { createDb, type GetStrongDb } from '@/db/db'
import { LOCALES } from '@/i18n/locales'
import { messagesIn } from '@/i18n/translate'
import type { SessionExercise, SetEntry, SetKind } from '@/db/types'
import {
  archiveTemplate,
  createTemplate,
  createTemplateFromSession,
  isSameTemplatePlan,
  updateTemplateFromSession,
  discardUntouchedTemplate,
  PLACEHOLDER_NAMES,
  newTemplateName,
  duplicateTemplate,
  listArchivedTemplates,
  listTemplates,
  unarchiveTemplate,
  updateTemplate,
  withTargetReps,
} from './template-repo'

let db: GetStrongDb

beforeEach(() => {
  db = createDb(`template-repo-${crypto.randomUUID()}`)
})

afterEach(() => {
  db.close()
})

test('createTemplate trims the name and starts empty', async () => {
  const template = await createTemplate(db, '  Upper A  ')
  expect(template).toMatchObject({ name: 'Upper A', isDefault: false, archived: false, exercises: [] })
  expect(await db.templates.get(template.id)).toEqual(template)
})

test('createTemplate and updateTemplate reject empty names', async () => {
  await expect(createTemplate(db, '   ')).rejects.toThrow('Name is required')
  const template = await createTemplate(db, 'Upper A')
  await expect(updateTemplate(db, template.id, { name: ' ' })).rejects.toThrow('Name is required')
})

test('updateTemplate renames and bumps updatedAt', async () => {
  const template = await createTemplate(db, 'Upper A')
  await db.templates.update(template.id, { updatedAt: 1 })
  await updateTemplate(db, template.id, { name: ' Upper B ' })
  const stored = await db.templates.get(template.id)
  expect(stored?.name).toBe('Upper B')
  expect(stored?.updatedAt).toBeGreaterThan(1)
})

test('updateTemplate stores exercises with set counts in the given order', async () => {
  const template = await createTemplate(db, 'Upper A')
  const exercises = [
    { exerciseId: 'a', sets: 3 },
    { exerciseId: 'b', sets: 5 },
  ]
  await updateTemplate(db, template.id, { exercises })
  expect((await db.templates.get(template.id))?.exercises).toEqual(exercises)

  const reordered = [exercises[1], exercises[0]]
  await updateTemplate(db, template.id, { exercises: reordered })
  expect((await db.templates.get(template.id))?.exercises).toEqual(reordered)
})

test('duplicateTemplate of a default gives an editable copy', async () => {
  await db.templates.add({
    id: 'push',
    name: 'Push Day',
    isDefault: true,
    archived: false,
    exercises: [{ exerciseId: 'a', sets: 3 }],
    updatedAt: 1,
  })
  const copy = await duplicateTemplate(db, 'push')
  expect(copy).toMatchObject({
    name: 'Push Day (copy)',
    isDefault: false,
    archived: false,
    exercises: [{ exerciseId: 'a', sets: 3 }],
  })
  expect(copy.id).not.toBe('push')
  await updateTemplate(db, copy.id, { name: 'My Push' })
  expect((await db.templates.get(copy.id))?.name).toBe('My Push')
})

test('archiveTemplate hides the template from the list but keeps the row', async () => {
  const template = await createTemplate(db, 'Upper A')
  await archiveTemplate(db, template.id)
  expect(await listTemplates(db)).toEqual([])
  expect((await db.templates.get(template.id))?.archived).toBe(true)
})

test('unarchiveTemplate puts the template back in the list', async () => {
  const template = await createTemplate(db, 'Upper A')
  await archiveTemplate(db, template.id)
  await unarchiveTemplate(db, template.id)
  expect((await listTemplates(db)).map((listed) => listed.id)).toEqual([template.id])
})

test('listArchivedTemplates shows what can be restored, without new templates that were left empty', async () => {
  const kept = await createTemplate(db, 'Upper A')
  const leftEmpty = await createTemplate(db, newTemplateName())
  await createTemplate(db, 'Still active')
  await archiveTemplate(db, kept.id)
  await discardUntouchedTemplate(db, leftEmpty.id)
  expect((await listArchivedTemplates(db)).map((listed) => listed.id)).toEqual([kept.id])
})

test('listTemplates puts defaults first, then sorts by name', async () => {
  await createTemplate(db, 'Zed')
  await createTemplate(db, 'Alpha')
  await db.templates.add({
    id: 'leg',
    name: 'Leg Day',
    isDefault: true,
    archived: false,
    exercises: [],
    updatedAt: 1,
  })
  expect((await listTemplates(db)).map((template) => template.name)).toEqual(['Leg Day', 'Alpha', 'Zed'])
})

async function seedFinishedSession(rows: { exerciseId: string; kinds: SetKind[]; supersetId?: string }[]) {
  await db.sessions.add({ id: 'session', name: 'Push Day', startedAt: 1, endedAt: 2, comment: '' })
  const sessionExercises: SessionExercise[] = rows.map((row, order) => ({
    id: `row-${order}`,
    sessionId: 'session',
    exerciseId: row.exerciseId,
    order,
    note: '',
    supersetId: row.supersetId,
  }))
  const sets: SetEntry[] = rows.flatMap((row, order) =>
    row.kinds.map((kind, setOrder) => ({
      id: `set-${order}-${setOrder}`,
      sessionId: 'session',
      sessionExerciseId: `row-${order}`,
      exerciseId: row.exerciseId,
      order: setOrder,
      done: true,
      kind,
    })),
  )
  await db.sessionExercises.bulkAdd(sessionExercises)
  await db.sets.bulkAdd(sets)
}

test('should copy exercise order and set counts when saving a workout as a template', async () => {
  await seedFinishedSession([
    { exerciseId: 'bench', kinds: ['warmup', 'normal', 'normal', 'failure'] },
    { exerciseId: 'fly', kinds: ['normal', 'drop'] },
  ])
  const template = await createTemplateFromSession(db, 'session')
  expect(await db.templates.get(template.id)).toMatchObject({
    name: 'Push Day',
    isDefault: false,
    exercises: [
      { exerciseId: 'bench', sets: 4, warmupSets: 1 },
      { exerciseId: 'fly', sets: 2 },
    ],
  })
})

test('should skip exercises without sets when saving a workout as a template', async () => {
  await seedFinishedSession([
    { exerciseId: 'bench', kinds: ['normal'] },
    { exerciseId: 'stretch', kinds: [] },
  ])
  const template = await createTemplateFromSession(db, 'session')
  expect(template.exercises.map((entry) => entry.exerciseId)).toEqual(['bench'])
})

test('should keep supersets with fresh ids and dissolve lone ones when saving a workout as a template', async () => {
  await seedFinishedSession([
    { exerciseId: 'curl', kinds: ['normal'], supersetId: 'pair' },
    { exerciseId: 'pushdown', kinds: ['normal'], supersetId: 'pair' },
    { exerciseId: 'raise', kinds: ['normal'], supersetId: 'lone' },
    { exerciseId: 'shrug', kinds: [], supersetId: 'lone' },
  ])
  const { exercises } = await createTemplateFromSession(db, 'session')
  expect(exercises[0].supersetId).toBeDefined()
  expect(exercises[0].supersetId).not.toBe('pair')
  expect(exercises[1].supersetId).toBe(exercises[0].supersetId)
  expect(exercises[2].supersetId).toBeUndefined()
})

test('should reject saving a missing workout as a template', async () => {
  await expect(createTemplateFromSession(db, 'missing')).rejects.toThrow('Workout not found')
})

test('should save a workout as a template under the name given', async () => {
  await seedFinishedSession([{ exerciseId: 'bench', kinds: ['normal', 'normal'] }])
  const template = await createTemplateFromSession(db, 'session', '  Heavy push  ')
  expect(await db.templates.get(template.id)).toMatchObject({ name: 'Heavy push', exercises: [{ exerciseId: 'bench', sets: 2 }] })
  await expect(createTemplateFromSession(db, 'session', '  ')).rejects.toThrow('Name is required')
})

describe('updateTemplateFromSession', () => {
  async function seedTemplate(exercises: { exerciseId: string; sets: number; durationSec?: number }[]) {
    const template = await createTemplate(db, 'Push Day')
    await updateTemplate(db, template.id, { exercises })
    return template.id
  }

  it('should make the template match the workout and keep its name', async () => {
    const templateId = await seedTemplate([{ exerciseId: 'bench', sets: 3 }])
    await seedFinishedSession([
      { exerciseId: 'bench', kinds: ['warmup', 'normal', 'normal', 'normal'] },
      { exerciseId: 'fly', kinds: ['normal', 'normal'] },
    ])
    await updateTemplateFromSession(db, templateId, 'session')
    expect(await db.templates.get(templateId)).toMatchObject({
      name: 'Push Day',
      exercises: [
        { exerciseId: 'bench', sets: 4, warmupSets: 1 },
        { exerciseId: 'fly', sets: 2 },
      ],
    })
  })

  it('should hand back the old exercises so the update can be undone', async () => {
    const before = [
      { exerciseId: 'bench', sets: 3 },
      { exerciseId: 'dip', sets: 2 },
    ]
    const templateId = await seedTemplate(before)
    await seedFinishedSession([{ exerciseId: 'fly', kinds: ['normal'] }])
    const previous = await updateTemplateFromSession(db, templateId, 'session')
    expect(previous).toEqual(before)
    await updateTemplate(db, templateId, { exercises: previous })
    expect((await db.templates.get(templateId))?.exercises).toEqual(before)
  })

  it('should keep the planned duration of exercises the template already had', async () => {
    const templateId = await seedTemplate([{ exerciseId: 'plank', sets: 3, durationSec: 45 }])
    await seedFinishedSession([
      { exerciseId: 'plank', kinds: ['normal', 'normal'] },
      { exerciseId: 'bench', kinds: ['normal'] },
    ])
    await updateTemplateFromSession(db, templateId, 'session')
    expect((await db.templates.get(templateId))?.exercises).toEqual([
      { exerciseId: 'plank', sets: 2, durationSec: 45 },
      { exerciseId: 'bench', sets: 1 },
    ])
  })

  it('should keep a warm-up that was done first, so the template holds its own warm-up', async () => {
    const templateId = await seedTemplate([{ exerciseId: 'bench', sets: 2 }])
    await seedFinishedSession([
      { exerciseId: 'treadmill', kinds: ['warmup'] },
      { exerciseId: 'bench', kinds: ['normal', 'normal', 'normal'] },
    ])
    await updateTemplateFromSession(db, templateId, 'session')
    expect((await db.templates.get(templateId))?.exercises).toEqual([
      { exerciseId: 'treadmill', sets: 1, warmupSets: 1 },
      { exerciseId: 'bench', sets: 3 },
    ])
  })

  it('should cap set counts at the template limit', async () => {
    const templateId = await seedTemplate([{ exerciseId: 'bench', sets: 2 }])
    await seedFinishedSession([{ exerciseId: 'bench', kinds: Array.from({ length: 12 }, () => 'normal' as const) }])
    await updateTemplateFromSession(db, templateId, 'session')
    expect((await db.templates.get(templateId))?.exercises).toEqual([{ exerciseId: 'bench', sets: 10 }])
  })

  it('should reject an archived or missing template and leave it alone', async () => {
    const templateId = await seedTemplate([{ exerciseId: 'bench', sets: 2 }])
    await archiveTemplate(db, templateId)
    await seedFinishedSession([{ exerciseId: 'fly', kinds: ['normal'] }])
    await expect(updateTemplateFromSession(db, templateId, 'session')).rejects.toThrow('Template not found')
    await expect(updateTemplateFromSession(db, 'nope', 'session')).rejects.toThrow('Template not found')
    expect((await db.templates.get(templateId))?.exercises).toEqual([{ exerciseId: 'bench', sets: 2 }])
  })
})

describe('isSameTemplatePlan', () => {
  const plan = [
    { exerciseId: 'curl', sets: 3, supersetId: 'a' },
    { exerciseId: 'pushdown', sets: 3, supersetId: 'a' },
    { exerciseId: 'raise', sets: 2, warmupSets: 1 },
  ]

  it('should match plans that only differ in superset ids and planned durations', () => {
    const other = [
      { exerciseId: 'curl', sets: 3, supersetId: 'z' },
      { exerciseId: 'pushdown', sets: 3, supersetId: 'z' },
      { exerciseId: 'raise', sets: 2, warmupSets: 1, durationSec: 30 },
    ]
    expect(isSameTemplatePlan(plan, other)).toBe(true)
  })

  it.each([
    ['an exercise is missing', plan.slice(0, 2)],
    ['the order changed', [plan[1], plan[0], plan[2]]],
    ['a set count changed', [plan[0], plan[1], { ...plan[2], sets: 3 }]],
    ['the warm-up sets changed', [plan[0], plan[1], { exerciseId: 'raise', sets: 2 }]],
    ['a superset was unlinked', [{ exerciseId: 'curl', sets: 3 }, { exerciseId: 'pushdown', sets: 3 }, plan[2]]],
  ])('should not match when %s', (_reason, other) => {
    expect(isSameTemplatePlan(plan, other)).toBe(false)
  })
})

describe('discardUntouchedTemplate', () => {
  it('should archive a new template that was left empty and unnamed', async () => {
    const template = await createTemplate(db, newTemplateName())
    await discardUntouchedTemplate(db, template.id)
    expect(await listTemplates(db)).toEqual([])
  })

  it('should keep a new template once it has a name of its own', async () => {
    const template = await createTemplate(db, 'Leg day')
    await discardUntouchedTemplate(db, template.id)
    expect((await listTemplates(db)).map((item) => item.name)).toEqual(['Leg day'])
  })
})

test('should know the new template placeholder name of every language', () => {
  expect([...PLACEHOLDER_NAMES].sort()).toEqual(LOCALES.map((locale) => messagesIn(locale).templates.newName).sort())
})

describe('target reps', () => {
  const entry = { exerciseId: 'bench', sets: 3 }

  it('should keep one number or a range', () => {
    expect(withTargetReps(entry, 8, undefined)).toEqual({ ...entry, reps: 8 })
    expect(withTargetReps(entry, 8, 12)).toEqual({ ...entry, reps: 8, repsTo: 12 })
  })

  it('should drop a range that does not go up, and take a lone top number as the target', () => {
    expect(withTargetReps(entry, 10, 10)).toEqual({ ...entry, reps: 10 })
    expect(withTargetReps(entry, 12, 8)).toEqual({ ...entry, reps: 12 })
    expect(withTargetReps(entry, undefined, 12)).toEqual({ ...entry, reps: 12 })
  })

  it('should clear the target, and refuse numbers that make no sense', () => {
    expect(withTargetReps({ ...entry, reps: 8, repsTo: 12 }, undefined, undefined)).toEqual(entry)
    expect(withTargetReps(entry, 0, 500)).toEqual(entry)
    expect(withTargetReps(entry, 2.5, undefined)).toEqual(entry)
  })

  it('should leave a template saved before target reps existed exactly as it was', async () => {
    const old = { id: 'old', name: 'Old push', isDefault: false, archived: false, exercises: [{ exerciseId: 'bench', sets: 3, warmupSets: 1 }], updatedAt: 5 }
    await db.templates.add(old)
    db.close()
    await db.open()
    expect(await db.templates.get('old')).toEqual(old)
    expect((await listTemplates(db)).map((template) => template.exercises)).toEqual([old.exercises])
  })

  it('should copy the target reps when a template is duplicated', async () => {
    const template = await createTemplate(db, 'Push')
    await updateTemplate(db, template.id, { exercises: [{ exerciseId: 'bench', sets: 3, reps: 8, repsTo: 12 }] })
    expect((await duplicateTemplate(db, template.id)).exercises).toEqual([{ exerciseId: 'bench', sets: 3, reps: 8, repsTo: 12 }])
  })

  it('should keep the target reps when the template is updated from a workout', async () => {
    const template = await createTemplate(db, 'Push')
    await updateTemplate(db, template.id, { exercises: [{ exerciseId: 'bench', sets: 3, reps: 8, repsTo: 12 }] })
    await seedFinishedSession([
      { exerciseId: 'bench', kinds: ['normal', 'normal', 'normal', 'normal'] },
      { exerciseId: 'fly', kinds: ['normal', 'normal'] },
    ])
    await updateTemplateFromSession(db, template.id, 'session')
    expect((await db.templates.get(template.id))?.exercises).toEqual([
      { exerciseId: 'bench', sets: 4, reps: 8, repsTo: 12 },
      { exerciseId: 'fly', sets: 2 },
    ])
  })
})
