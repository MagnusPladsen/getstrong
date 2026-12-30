import { EXERCISE_SEED_VERSION } from '@/db/exercise-sync'
import { createDb, type GetStrongDb } from '@/db/db'
import type { Exercise } from '@/db/types'
import { exportData, importData, saveBackup } from './backup'

const customExercise: Exercise = {
  id: 'custom-1',
  name: 'Cable Fly',
  group: 'chest',
  equipment: 'cable',
  primaryMuscles: ['chest'],
  secondaryMuscles: [],
  instructions: [],
  setType: 'weight_reps',
  isCustom: true,
  archived: false,
}

const NOT_A_BACKUP = 'This is not a GetStrong backup'
const NEWER_VERSION = 'This backup is from a newer version of GetStrong'

let source: GetStrongDb
let target: GetStrongDb
let counter = 0

async function seed(database: GetStrongDb): Promise<void> {
  await database.exercises.add(customExercise)
  await database.templates.add({ id: 't1', name: 'Push', exercises: [], isDefault: false, archived: false } as never)
  await database.sessions.add({ id: 's1', name: 'Push', startedAt: 1, endedAt: 2 } as never)
  await database.sessionExercises.add({ id: 'se1', sessionId: 's1', exerciseId: 'custom-1', order: 0 } as never)
  await database.sets.add({ id: 'set1', sessionId: 's1', sessionExerciseId: 'se1', exerciseId: 'custom-1', order: 0 } as never)
  await database.stickyNotes.add({ exerciseId: 'custom-1', text: 'Slow tempo', updatedAt: 3 })
  await database.settings.bulkAdd([
    { key: 'unit', value: 'lb' },
    { key: 'activeRest', value: { endsAt: 5 } },
    { key: 'exerciseSeedVersion', value: EXERCISE_SEED_VERSION },
  ])
}

beforeEach(() => {
  counter += 1
  source = createDb(`backup-source-${counter}`)
  target = createDb(`backup-target-${counter}`)
})

afterEach(async () => {
  await source.delete()
  await target.delete()
})

function emptyTablesWithout(skipped: string): Record<string, unknown[]> {
  return Object.fromEntries(source.tables.filter((table) => table.name !== skipped).map((table) => [table.name, []]))
}

function validBackup(overrides: Record<string, unknown> = {}): string {
  const tables = Object.fromEntries(source.tables.map((table) => [table.name, [] as unknown[]]))
  return JSON.stringify({ app: 'getstrong', schemaVersion: 2, exportedAt: 'now', tables, ...overrides })
}

const SYNC_TABLES = ['outbox', 'syncState']

function dataTableNames(db: GetStrongDb): string[] {
  return db.tables.map((table) => table.name).filter((name) => !SYNC_TABLES.includes(name))
}

describe('exportData', () => {
  it('exports every table and leaves out the transient activeRest row', async () => {
    await seed(source)
    const file = await exportData(source)
    expect(file.app).toBe('getstrong')
    expect(file.schemaVersion).toBe(2)
    expect(new Date(file.exportedAt).toISOString()).toBe(file.exportedAt)
    expect(Object.keys(file.tables).sort()).toEqual(dataTableNames(source).sort())
    expect(file.tables.settings).toEqual([
      { key: 'exerciseSeedVersion', value: EXERCISE_SEED_VERSION },
      { key: 'unit', value: 'lb' },
    ])
  })
})

describe('round trip', () => {
  it('imports an export into an empty db with every table intact', async () => {
    await seed(source)
    const file = await exportData(source)
    const counts = await importData(target, JSON.stringify(file))
    expect(counts).toEqual({ sessions: 1, exercises: 1 })
    for (const table of source.tables.filter((candidate) => dataTableNames(source).includes(candidate.name))) {
      const expected = (await table.toArray()).filter((row) => !(table.name === 'settings' && row.key === 'activeRest'))
      expect(await target.table(table.name).toArray()).toEqual(expected)
    }
  })
})

describe('older backups', () => {
  it('should import a version-1 backup that has no journal table', async () => {
    const json = validBackup({ schemaVersion: 1, tables: emptyTablesWithout('journal') })
    await expect(importData(target, json)).resolves.toEqual({ sessions: 0, exercises: 0 })
  })

  it('should keep existing journal entries when restoring a version-1 backup', async () => {
    await target.journal.add({ date: '2026-12-08', notes: 'keep me', updatedAt: 1 })
    await importData(target, validBackup({ schemaVersion: 1, tables: emptyTablesWithout('journal') }))
    expect(await target.journal.count()).toBe(1)
  })
})

describe('backups from before the exercise cleanup', () => {
  it('should move sets of merged exercises onto the kept exercise', async () => {
    const tables = Object.fromEntries(source.tables.map((table) => [table.name, [] as unknown[]]))
    tables.exercises = [{ ...customExercise, id: 'Barbell_Full_Squat', name: 'Barbell Full Squat', isCustom: false }]
    tables.sets = [{ id: 'set1', sessionId: 's1', sessionExerciseId: 'se1', exerciseId: 'Barbell_Full_Squat', order: 0, done: true }]
    await importData(target, validBackup({ tables }))
    expect((await target.sets.get('set1'))?.exerciseId).toBe('Barbell_Squat')
  })
})

describe('invalid imports leave existing rows unchanged', () => {
  const cases: [string, () => string, string][] = [
    ['invalid JSON', () => 'not json{', NOT_A_BACKUP],
    ['wrong app', () => validBackup({ app: 'other' }), NOT_A_BACKUP],
    ['tables not an object', () => validBackup({ tables: 'x' }), NOT_A_BACKUP],
    ['a missing table', () => validBackup({ tables: { exercises: [] } }), NOT_A_BACKUP],
    ['schemaVersion not a number', () => validBackup({ schemaVersion: '1' }), NOT_A_BACKUP],
    ['schemaVersion 3', () => validBackup({ schemaVersion: 3 }), NEWER_VERSION],
    ['a version-2 backup without the journal table', () => validBackup({ tables: { ...emptyTablesWithout('journal') } }), NOT_A_BACKUP],
  ]
  it.each(cases)('%s', async (_name, buildJson, message) => {
    await target.exercises.add(customExercise)
    await expect(importData(target, buildJson())).rejects.toThrow(message)
    expect(await target.exercises.toArray()).toEqual([customExercise])
  })

  it('reports a row Dexie rejects as a damaged backup and keeps old data', async () => {
    await target.exercises.add(customExercise)
    const tables = Object.fromEntries(source.tables.map((table) => [table.name, [] as unknown[]]))
    tables.exercises = [{ name: 'no primary key' }]
    const json = JSON.stringify({ app: 'getstrong', schemaVersion: 2, exportedAt: 'now', tables })
    await expect(importData(target, json)).rejects.toThrow('This backup is damaged and was not imported.')
    expect(await target.exercises.toArray()).toEqual([customExercise])
  })

  it('rolls back when a row fails mid-import', async () => {
    await target.exercises.add(customExercise)
    const tables = Object.fromEntries(source.tables.map((table) => [table.name, [] as unknown[]]))
    tables.exercises = [{ ...customExercise, id: 'new-1' }]
    tables.sessions = [{ id: 'dup' }, { id: 'dup' }]
    const json = JSON.stringify({ app: 'getstrong', schemaVersion: 2, exportedAt: 'now', tables })
    await expect(importData(target, json)).rejects.toThrow('This backup is damaged and was not imported.')
    expect(await target.exercises.toArray()).toEqual([customExercise])
    expect(await target.sessions.count()).toBe(0)
  })
})

describe('saveBackup', () => {
  const createObjectURL = vi.fn(() => 'blob:test')
  const revokeObjectURL = vi.fn()
  let clicked: string[]

  beforeEach(() => {
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    clicked = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download)
    })
    Object.assign(navigator, { canShare: undefined, share: undefined })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    revokeObjectURL.mockClear()
  })

  function expectedFileName(): string {
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, '0')
    return `getstrong-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
  }

  it('downloads through a temporary link and revokes the URL only after a delay', async () => {
    const backup = await exportData(source)
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    await saveBackup(backup)
    expect(clicked).toEqual([expectedFileName()])
    expect(revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(40_000)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test')
  })

  it('shares the file when the browser can share files', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { canShare: () => true, share })
    await saveBackup(await exportData(source))
    expect(share).toHaveBeenCalledTimes(1)
    expect(share.mock.calls[0][0].files[0].name).toBe(expectedFileName())
    expect(clicked).toEqual([])
  })

  it('stays silent when the user cancels the share', async () => {
    Object.assign(navigator, {
      canShare: () => true,
      share: vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError')),
    })
    await saveBackup(await exportData(source))
    expect(clicked).toEqual([])
  })

  it('falls back to the download link when sharing fails', async () => {
    Object.assign(navigator, { canShare: () => true, share: vi.fn().mockRejectedValue(new Error('nope')) })
    await saveBackup(await exportData(source))
    expect(clicked).toEqual([expectedFileName()])
  })
})

describe('target reps in templates', () => {
  it('should come back from a backup as they were saved', async () => {
    const exercises = [{ exerciseId: 'custom-1', sets: 3, warmupSets: 1, reps: 8, repsTo: 12 }, { exerciseId: 'custom-1', sets: 2 }]
    await source.exercises.add(customExercise)
    await source.templates.add({ id: 't-reps', name: 'Push', exercises, isDefault: false, archived: false, updatedAt: 4 })
    const json = JSON.stringify(await exportData(source))
    expect(JSON.parse(json).tables.templates[0].exercises).toEqual(exercises)
    await importData(target, json)
    expect((await target.templates.get('t-reps'))?.exercises).toEqual(exercises)
  })

  it('should read a backup made before target reps existed', async () => {
    const templates = [{ id: 't-old', name: 'Old', exercises: [{ exerciseId: 'custom-1', sets: 3 }], isDefault: false, archived: false, updatedAt: 1 }]
    const tables = { ...Object.fromEntries(source.tables.map((table) => [table.name, [] as unknown[]])), templates }
    await importData(target, validBackup({ tables }))
    expect((await target.templates.get('t-old'))?.exercises).toEqual([{ exerciseId: 'custom-1', sets: 3 }])
  })
})
