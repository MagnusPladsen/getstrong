import type { Exercise, SetEntry } from '@/db/types'
import type { SessionDetail } from '@/session/session-repo'
import type { FinishData } from './finish-data'
import { buildShareCardContent, shareCardFileName } from './share-card'

function exercise(name: string): Exercise {
  return { id: name, name } as Exercise
}

function sets(count: number, kind: SetEntry['kind'] = 'normal'): SetEntry[] {
  return Array.from({ length: count }, (_, index) => ({ id: `${kind}${index}`, done: true, reps: 5, weightKg: 60, kind }) as SetEntry)
}

const data = {
  session: { id: 's', name: 'Push day', startedAt: new Date(2026, 11, 10, 18).getTime() },
  totals: { durationMs: 52 * 60_000, volumeKg: 4200, sets: 9 },
  workoutXp: { records: [{ exercise: exercise('Bench Press') }] },
} as unknown as FinishData

function detailWith(entries: [string, SetEntry[]][]): SessionDetail {
  return { session: data.session, exercises: entries.map(([name, entrySets]) => ({ exercise: exercise(name), sets: entrySets })) } as unknown as SessionDetail
}

describe('buildShareCardContent', () => {
  it('should sum up the workout with time, volume and sets', () => {
    const content = buildShareCardContent(data, detailWith([['Bench Press', sets(3)]]), 'kg')
    expect(content.stats).toEqual([{ label: 'Time', value: '52 min' }, { label: 'Volume', value: '4,200 kg' }, { label: 'Sets', value: '9' }])
  })

  it('should name the exercises that set a record', () => {
    expect(buildShareCardContent(data, detailWith([]), 'kg').records).toEqual(['Bench Press'])
  })

  it('should count working sets only and skip exercises with none done', () => {
    const content = buildShareCardContent(data, detailWith([['Bench Press', [...sets(2, 'warmup'), ...sets(3)]], ['Dips', []]]), 'kg')
    expect(content.exercises).toEqual(['Bench Press · 3 sets'])
  })

  it('should list six exercises and count the rest', () => {
    const many = Array.from({ length: 8 }, (_, index): [string, SetEntry[]] => [`Move ${index}`, sets(1)])
    const content = buildShareCardContent(data, detailWith(many), 'kg')
    expect([content.exercises.length, content.moreExercises, content.exercises[0]]).toEqual([6, 2, 'Move 0 · 1 set'])
  })
})

test('should name the file after the workout', () => {
  expect(shareCardFileName({ title: 'Push day!' } as never)).toBe('getstrong-push-day.png')
})
