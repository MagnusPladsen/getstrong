import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { drawFigure, drawPose, type Figure, type Pose } from './figure'
import { detectMoving, isMovingName, movingSegments, namedSegments, type Segment } from './moving'
import { PLAIN_TONES, tonesOf } from './tones'

/** A test that draws or measures every figure: slow on a busy machine. */
const SLOW_TEST_MS = 30_000

const POSES_DIR = join(__dirname, 'poses')
const figures = new Map(
  readdirSync(POSES_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(join(POSES_DIR, file), 'utf8')) as Figure)
    .map((figure) => [figure.id, figure]),
)

function figureOf(id: string): Figure {
  const figure = figures.get(id)
  if (!figure) throw new Error(`no pose file for ${id}`)
  return figure
}

const moving = (id: string) => [...movingSegments(figureOf(id))].sort()
const sorted = (segments: Segment[]) => [...segments].sort()

describe('moving parts of an exercise figure', () => {
  test('should pick out only the forearm in a curl', () => {
    expect(moving('Dumbbell_Bicep_Curl')).toEqual(sorted(['near forearm', 'far forearm']))
    expect(moving('Concentration_Curls')).toEqual(['near forearm'])
    expect(moving('Barbell_Curl')).toEqual(sorted(['near forearm', 'far forearm']))
  })

  test('should find nothing that moves in a hold', () => {
    expect(moving('Plank')).toEqual([])
    expect(moving('gs_Hollow_Hold')).toEqual([])
    expect(moving('gs_Wall_Sit')).toEqual([])
  })

  test('should pick out the whole arm in a press, and leave the body on the bench alone', () => {
    expect(moving('Dumbbell_Bench_Press')).toEqual(sorted(['near upper arm', 'near forearm', 'far upper arm', 'far forearm']))
  })

  test('should pick out the legs in a squat, not the trunk and the arms they carry', () => {
    expect(moving('Barbell_Squat')).toEqual(sorted(['near thigh', 'near shin', 'far thigh', 'far shin']))
  })

  test('should leave the arms out of a deadlift: they hang straight down while the trunk swings up', () => {
    expect(moving('Barbell_Deadlift')).toEqual(sorted(['head', 'trunk', 'near thigh', 'near shin', 'far thigh', 'far shin']))
  })

  test('should pick out only the arms in a push-up and a pull-up: the body is carried along', () => {
    const arms = sorted(['near upper arm', 'near forearm', 'far upper arm', 'far forearm'])

    expect(moving('Pushups')).toEqual(arms)
    expect(moving('gs_Knee_Push_Up')).toEqual(arms)
    expect(moving('Pullups')).toEqual(arms)
  })

  test('should pick out the trunk in a sit-up, not the arms it carries', () => {
    expect(moving('Sit-Up')).toEqual(sorted(['head', 'trunk']))
  })

  test('should pick out the lower leg and the foot in a leg extension', () => {
    expect(moving('Leg_Extensions')).toEqual(sorted(['near shin', 'near foot', 'far shin', 'far foot']))
  })

  test('should pick out only the foot in a calf raise', () => {
    expect(moving('Standing_Calf_Raises')).toEqual(sorted(['near foot', 'far foot']))
  })

  test('should find the whole arm moving in a shrug, where only the shoulder travels', () => {
    expect([...detectMoving(figureOf('Dumbbell_Shrug').poses)].sort()).toEqual(sorted(['near upper arm', 'near forearm', 'far upper arm', 'far forearm']))
  })

  test('should pick out only the shoulders in a shrug, as its pose asks: a whole arm in a bold outline hides the small trapezius', () => {
    for (const id of ['Dumbbell_Shrug', 'Barbell_Shrug']) expect(moving(id), id).toEqual(sorted(['near upper arm', 'far upper arm']))
  })

  test('should tell the two sides apart when they do different things', () => {
    expect(moving('Dead_Bug')).toEqual(sorted(['near thigh', 'near shin', 'near foot', 'far upper arm', 'far forearm']))
    expect(moving('One-Arm_Dumbbell_Row')).toEqual(sorted(['near upper arm', 'near forearm']))
  })

  test('should pick out both arms in a front view', () => {
    expect(moving('Side_Lateral_Raise')).toEqual(sorted(['near upper arm', 'near forearm', 'far upper arm', 'far forearm']))
  })

  test('should pick out nothing when the whole body moves', () => {
    expect(moving('Burpees')).toEqual([])
    expect(moving('Running_Treadmill')).toEqual([])
  })

  test('should not depend on which pose comes first', () => {
    for (const figure of figures.values()) {
      const [start, end] = figure.poses

      expect([...detectMoving([end, start])].sort()).toEqual([...detectMoving([start, end])].sort())
    }
  }, SLOW_TEST_MS)

  test('should find nothing between a pose and itself', () => {
    for (const figure of figures.values()) expect(detectMoving([figure.poses[0], figure.poses[0]]).size).toBe(0)
  }, SLOW_TEST_MS)
})

describe('moving parts named in a pose file', () => {
  const still: Pose = { label: 'pose', body: { head: [100, 34], neck: [100, 52], hip: [100, 104], near: {} } }

  test('should take a limb part without a side for both sides', () => {
    expect([...namedSegments(['forearm', 'near thigh', 'trunk'])].sort()).toEqual(sorted(['near forearm', 'far forearm', 'near thigh', 'trunk']))
  })

  test('should use the list in place of what the poses show, also when it is empty', () => {
    expect([...movingSegments({ id: 'x', moving: ['head'], poses: [still, still] })]).toEqual(['head'])
    expect(movingSegments({ ...figureOf('Dumbbell_Bicep_Curl'), moving: [] }).size).toBe(0)
  })

  test('should only name parts of the body in every pose file', () => {
    for (const figure of figures.values()) for (const name of figure.moving ?? []) expect(isMovingName(name), `${figure.id}: ${name}`).toBe(true)
    expect(isMovingName('elbow')).toBe(false)
  }, SLOW_TEST_MS)
})

describe('tones of the moving and the still parts', () => {
  test('should leave every part plain when nothing moves', () => {
    expect(tonesOf(new Set(), false)).toBe(PLAIN_TONES)
    expect(tonesOf(undefined, false)).toBe(PLAIN_TONES)
  })

  test('should give moving parts the moving tone and every other part the still tone, darker on the far side', () => {
    const tones = tonesOf(new Set<Segment>(['near forearm', 'far forearm']), false)

    expect(tones.near.forearm).toBe('move')
    expect(tones.far.forearm).toBe('farMove')
    expect(tones.near.upperArm).toBe('still')
    expect(tones.far.thigh).toBe('farStill')
    expect(tones.trunk).toBe('still')
  })

  test('should treat both sides as near in a front view', () => {
    const tones = tonesOf(new Set<Segment>(['far upper arm']), true)

    expect(tones.far.upperArm).toBe('move')
    expect(tones.far.thigh).toBe('still')
  })

  test('should draw a curl with a picked-out forearm and a weaker body, and a plank all plain', () => {
    const curl = drawFigure(figureOf('Dumbbell_Bicep_Curl'), 'dark', { biceps: 'primary' })
    const plank = drawFigure(figureOf('Plank'), 'dark', { abdominals: 'primary' })

    expect(curl).toMatch(/class="v ov"/)
    expect(curl).toMatch(/class="t ot"/)
    expect(curl).not.toMatch(/class="b o"/)
    expect(plank).toMatch(/class="b o"/)
    expect(plank).not.toMatch(/class="[a-z]+ o[tv]"/)
  })

  test('should keep the worked muscles the same on the parts that stay put, and a little inside the edge of the parts that move', () => {
    const [start, end] = figureOf('Dumbbell_Bicep_Curl').poses
    const muscles = { biceps: 'primary', forearms: 'secondary' } as const
    const lit = (drawing: string) => drawing.match(/<path d="[^"]+" class="(?:primary|secondary)"\/>/g) ?? []
    const plain = lit(drawPose(start, end, muscles))
    // The forearm moves, the upper arm stays: the biceps is drawn as ever, the forearm muscle keeps off the bold outline.
    const curling = lit(drawPose(start, end, muscles, start.ground, { segments: new Set<Segment>(['near forearm']), level: 'spot', equipment: new Set([0]) }))

    expect(curling).toHaveLength(plain.length)
    expect(curling.filter((patch) => patch.includes('primary'))).toEqual(plain.filter((patch) => patch.includes('primary')))
    expect(curling.filter((patch) => patch.includes('secondary'))).not.toEqual(plain.filter((patch) => patch.includes('secondary')))
  })
})
