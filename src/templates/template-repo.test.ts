import { createDb, type GetStrongDb } from '@/db/db'
import type { SessionExercise, SetEntry, SetKind } from '@/db/types'
import {
  archiveTemplate,
  createTemplate,
  createTemplateFromSession,
  discardUntouchedTemplate,
  NEW_TEMPLATE_NAME,
  duplicateTemplate,
  listTemplates,
  updateTemplate,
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

describe('discardUntouchedTemplate', () => {
  it('should archive a new template that was left empty and unnamed', async () => {
    const template = await createTemplate(db, NEW_TEMPLATE_NAME)
    await discardUntouchedTemplate(db, template.id)
    expect(await listTemplates(db)).toEqual([])
  })

  it('should keep a new template once it has a name of its own', async () => {
    const template = await createTemplate(db, 'Leg day')
    await discardUntouchedTemplate(db, template.id)
    expect((await listTemplates(db)).map((item) => item.name)).toEqual(['Leg day'])
  })
})
