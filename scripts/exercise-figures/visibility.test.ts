import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import seed from '../../src/exercises/exercise-seed.json'
import { MUSCLE_IDS, type Figure, type MuscleId, type MuscleLevels, type Pose } from './figure'
import { MIN_ARROW_HEAD_GAP, MIN_ARROW_LINE_GAP, MIN_PRIMARY_AREA, arrowGaps, flattenPath, headArmReport, litAreas } from './visibility'
import curlPoses from './poses/Dumbbell_Bicep_Curl.json'
import squatPoses from './poses/Barbell_Squat.json'

/** A test that draws or measures every figure: slow on a busy machine. */
const SLOW_TEST_MS = 30_000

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

describe('headArmReport', () => {
  const [standing] = curl.poses
  const { head } = standing.body
  /** The curl's standing pose with the near arm lifted so that it runs up past the head, `forward` px in front of its middle. */
  const armRaised = (forward: number): Pose => {
    const shoulder = standing.body.near.shoulder ?? standing.body.neck
    return { ...standing, equipment: [], body: { ...standing.body, near: { ...standing.body.near, shoulder, elbow: [head[0] + forward, head[1]], hand: [head[0] + forward, head[1] - 29] }, far: undefined } }
  }

  test('should find nothing wrong with an arm that hangs clear of the head', () => {
    expect(headArmReport(standing, undefined, {})).toEqual({ errors: [], warnings: [] })
  })

  test('should draw a raised near arm over the head, not the head over the arm', () => {
    const report = headArmReport(armRaised(14), undefined, {})

    expect(report.errors).toEqual([])
  })

  test('should fail when the pose puts the head over the near arm', () => {
    const report = headArmReport({ ...armRaised(14), nearArm: 'under' }, undefined, {})

    expect(report.errors).toHaveLength(1)
    expect(report.errors[0]).toContain('head is drawn over the near arm')
  })

  test('should warn when the near arm runs through the middle of the head', () => {
    const { errors, warnings } = headArmReport(armRaised(1), undefined, {})

    expect(errors).toEqual([])
    expect(warnings.some((warning) => warning.includes('% of the head'))).toBe(true)
    expect(warnings.some((warning) => warning.includes('from the middle of the head'))).toBe(true)
  })

  test('should accept a fist resting at the ear', () => {
    const shoulder = standing.body.near.shoulder ?? standing.body.neck
    const atTheEar: Pose = { ...standing, equipment: [], body: { ...standing.body, near: { ...standing.body.near, shoulder, elbow: [head[0] + 34, head[1] - 12], hand: [head[0] + 7, head[1] - 2.5] }, far: undefined } }

    expect(headArmReport(atTheEar, undefined, {})).toEqual({ errors: [], warnings: [] })
  })
})

describe('arrowGaps', () => {
  const [standing, curled] = curl.poses
  const hand = standing.body.near.hand ?? standing.body.hip
  /** The curl's standing pose with one arrow pointing up, ending `away` px to the right of the hand. */
  const withArrow = (away: number): Pose => {
    const [x, y] = [hand[0] + away, hand[1]]
    return { ...standing, equipment: [{ type: 'motion', d: `M${x} ${y + 34} L${x} ${y} M${x - 5} ${y + 6} L${x} ${y} L${x + 5} ${y + 6}` }] }
  }

  test('should give nothing for a pose without an arrow', () => {
    expect(arrowGaps({ ...standing, equipment: [] }, curled, {})).toBeUndefined()
  })

  test('should measure a wide gap around an arrow that is out in the open', () => {
    const gaps = arrowGaps(withArrow(60), curled, {})

    expect(gaps?.head).toBeGreaterThan(MIN_ARROW_HEAD_GAP)
    expect(gaps?.line).toBeGreaterThan(MIN_ARROW_LINE_GAP)
  })

  test('should find an arrow that is drawn on the hand', () => {
    const gaps = arrowGaps(withArrow(0), curled, {})

    expect(gaps?.head).toBeLessThan(1)
    expect(gaps?.line).toBeLessThan(1)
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
  }, SLOW_TEST_MS)

  const headNotes = (kind: 'errors' | 'warnings') =>
    figures.flatMap((figure) => {
      const muscles = workedMuscles(figure.id)
      return figure.poses.flatMap((pose, index) => headArmReport(pose, figure.poses[1 - index], muscles)[kind].map((note) => `${figure.id}: ${note} in "${pose.label}"`))
    })

  test('should never draw the head over a near arm', () => {
    expect(headNotes('errors')).toEqual([])
  }, SLOW_TEST_MS)

  test('should keep the head readable behind the arms', () => {
    expect(headNotes('warnings')).toEqual([])
  }, SLOW_TEST_MS)

  test('should keep every motion arrow clear of the person and the equipment', () => {
    const crowded = figures.flatMap((figure) => {
      const muscles = workedMuscles(figure.id)
      return figure.poses.flatMap((pose, index) => {
        const gaps = arrowGaps(pose, figure.poses[1 - index], muscles)
        return gaps && (gaps.head < MIN_ARROW_HEAD_GAP || gaps.line < MIN_ARROW_LINE_GAP) ? [`${figure.id}: head ${gaps.head.toFixed(1)}, line ${gaps.line.toFixed(1)}`] : []
      })
    })

    expect(crowded).toEqual([])
  }, SLOW_TEST_MS)
})
