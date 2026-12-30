import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import seed from '../../src/exercises/exercise-seed.json'
import { MUSCLE_IDS, type Figure, type MuscleId, type MuscleLevels } from './figure'
import { MIN_PRIMARY_AREA, flattenPath, litAreas } from './visibility'
import curlPoses from './poses/Dumbbell_Bicep_Curl.json'
import squatPoses from './poses/Barbell_Squat.json'

const curl = curlPoses as unknown as Figure
const squat = squatPoses as unknown as Figure
const POSES_DIR = join(__dirname, 'poses')

/** The muscles the seed lists for an exercise, as the build passes them to the figure. */
function workedMuscles(id: string): MuscleLevels {
  const exercise = seed.find((entry) => entry.id === id)
  const isMuscle = (value: string): value is MuscleId => (MUSCLE_IDS as readonly string[]).includes(value)
  const levels: MuscleLevels = {}
  for (const muscle of exercise?.secondaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'secondary'
  for (const muscle of exercise?.primaryMuscles ?? []) if (isMuscle(muscle)) levels[muscle] = 'primary'
  return levels
}

describe('flattenPath', () => {
  test('should follow relative lines and close the shape', () => {
    const [outline] = flattenPath('M10 10l20 0l0 20z')

    expect(outline.isClosed).toBe(true)
    expect(outline.points).toEqual([[10, 10], [30, 10], [30, 30]])
  })

  test('should end an arc and a curve where the path data says', () => {
    const [outline] = flattenPath('M0 0a10 10 0 0 1 20 0c0 10 10 10 10 20')

    expect(outline.points.at(-1)).toEqual([30, 20])
    expect(outline.points.some(([x, y]) => Math.abs(x - 10) < 0.01 && Math.abs(y + 10) < 0.01)).toBe(true)
  })
})

describe('litAreas', () => {
  const [start, end] = curl.poses

  test('should find nothing lit when no muscle is worked', () => {
    expect(litAreas(start, end, {})).toEqual({ primary: 0, secondary: 0 })
  })

  test('should measure a lit muscle that is in plain view', () => {
    const { primary, secondary } = litAreas(start, end, { biceps: 'primary', quadriceps: 'secondary' })

    expect(primary).toBeGreaterThan(MIN_PRIMARY_AREA)
    expect(secondary).toBeGreaterThan(MIN_PRIMARY_AREA)
  })

  test('should not count a muscle that something is drawn over', () => {
    const muscles: MuscleLevels = { quadriceps: 'primary' }
    const [standing, squatting] = squat.poses
    const inTheOpen = litAreas(standing, squatting, muscles).primary
    const plate = { type: 'plate' as const, at: standing.body.near.knee ?? standing.body.hip, layer: 'front' as const }

    const behindAPlate = litAreas({ ...standing, equipment: [...(standing.equipment ?? []), plate] }, squatting, muscles).primary

    expect(behindAPlate).toBeLessThan(inTheOpen / 2)
  })
})

describe('every exercise figure', () => {
  const figures = readdirSync(POSES_DIR).filter((file) => file.endsWith('.json')).map((file) => JSON.parse(readFileSync(join(POSES_DIR, file), 'utf8')) as Figure)

  test('should show a primary muscle in plain view in both poses', () => {
    const hidden = figures.flatMap((figure) => {
      const muscles = workedMuscles(figure.id)
      if (!Object.values(muscles).includes('primary')) return []
      return figure.poses.flatMap((pose, index) => (litAreas(pose, figure.poses[1 - index], muscles).primary < MIN_PRIMARY_AREA ? [`${figure.id}: ${pose.label}`] : []))
    })

    expect(hidden).toEqual([])
  })
})
