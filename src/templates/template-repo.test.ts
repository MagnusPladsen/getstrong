import { createDb, type GetStrongDb } from '@/db/db'
import {
  archiveTemplate,
  createTemplate,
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
