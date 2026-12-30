/**
 * Works out which parts of the body move in an exercise, by comparing the start and the end pose.
 * The figure then draws those parts at full strength and the parts that stay put a little weaker,
 * so the eye finds the movement first.
 */

import type { Figure, Limbs, Point, Pose } from './figure'

export const LIMB_PARTS = ['upper arm', 'forearm', 'thigh', 'shin', 'foot'] as const
export type LimbPart = (typeof LIMB_PARTS)[number]
export type BodySide = 'near' | 'far'
/** One part of the person that is drawn as a unit: the hand belongs to the forearm, the neck to the trunk. */
export type Segment = 'head' | 'trunk' | `${BodySide} ${LimbPart}`
/** What a pose file may list under `moving`: a segment, or a limb part without its side for both sides. */
export type MovingName = Segment | LimbPart

export const SEGMENTS: Segment[] = ['head', 'trunk', ...(['near', 'far'] as const).flatMap((side) => LIMB_PARTS.map((part): Segment => `${side} ${part}`))]

/**
 * A bone counts as moving when it turns by about this much (degrees) or more between the two poses.
 * Measured as the change of the bone's vector, so a bone that shortens toward the viewer counts too.
 */
const MIN_TURN = 15
/** The trunk leans a little in many exercises it does not drive (rows, pulldowns): it has to turn this far. */
const MIN_TRUNK_TURN = 24
/** A trunk that turns less than this share of what the thighs turn is carried by the legs (a squat). */
const TRUNK_SHARE_OF_THIGH = 0.5
/** The least a hand or an ankle must travel (px) from its shoulder or hip for a forearm or a shin that keeps its direction to count as moving (a press, a knee raise). */
const MIN_TRAVEL = 9
/** A shoulder that rises or drops this far (px) against the neck moves the whole arm (shrugs); a fist that turns this far about the wrist moves the forearm. */
const MIN_SHOULDER_SHIFT = 4
/** The foot turns by itself when its angle changes this much (degrees): a calf raise. */
const MIN_FOOT_TURN = 15

/** A far bone whose vector is within this many px of the near one's, in both poses, is doing the same thing. */
const MIRROR_REACH = 8

/** The bones of the arms and the legs: when every one of them moves, the whole body does. */
const BONES: LimbPart[] = ['upper arm', 'forearm', 'thigh', 'shin']
const JOINTS = { 'upper arm': ['shoulder', 'elbow'], forearm: ['elbow', 'hand'], thigh: ['hip', 'knee'], shin: ['knee', 'ankle'], foot: ['knee', 'ankle'] } as const

const between = (from: Point, to: Point): Point => [to[0] - from[0], to[1] - from[1]]
const length = ([x, y]: Point) => Math.hypot(x, y)
const turned = ([x, y]: Point, radians: number): Point => [x * Math.cos(radians) - y * Math.sin(radians), x * Math.sin(radians) + y * Math.cos(radians)]
const degrees = (radians: number) => (radians * 180) / Math.PI

/** The way the trunk points on the page, hip to neck, in radians. */
const trunkAngle = (pose: Pose) => Math.atan2(pose.body.neck[1] - pose.body.hip[1], pose.body.neck[0] - pose.body.hip[0])

/** The angle between two vectors, in degrees (0–180). */
function angleBetween(first: Point, second: Point): number {
  const sizes = length(first) * length(second)
  return sizes === 0 ? 0 : degrees(Math.acos(Math.max(-1, Math.min(1, (first[0] * second[0] + first[1] * second[1]) / sizes))))
}

/** The change of a bone's vector that a turn of `turn` degrees makes, for a bone of the given length. */
const chord = (boneLength: number, turn: number) => 2 * boneLength * Math.sin((turn * Math.PI) / 360)

/** The vector between two joints in the start and in the end pose. */
type Span = [Point, Point]

function span(startFrom?: Point, startTo?: Point, endFrom?: Point, endTo?: Point): Span | undefined {
  return startFrom && startTo && endFrom && endTo ? [between(startFrom, startTo), between(endFrom, endTo)] : undefined
}

/**
 * Compares a figure's two poses. A limb only counts as moving when it changes both on the page and
 * against the trunk: an arm that hangs straight down while the trunk swings up (a deadlift) does not
 * move on the page, and legs that tip with the whole body (a push-up) are only carried along.
 */
class Comparison {
  /** How far the trunk turns from the start to the end pose, in radians. */
  private readonly trunkTurn: number

  constructor(
    private readonly start: Pose,
    private readonly end: Pose,
  ) {
    this.trunkTurn = trunkAngle(end) - trunkAngle(start)
  }

  /** How far a vector changes (px): the smaller of the change on the page and the change against the trunk. */
  shift(vectors: Span | undefined): number {
    if (!vectors) return 0
    const [first, second] = vectors
    return Math.min(length(between(first, second)), length(between(first, turned(second, -this.trunkTurn))))
  }

  /** True when the bone turns (or shortens toward the viewer) enough. */
  turns(vectors: Span | undefined): boolean {
    if (!vectors) return false
    return this.shift(vectors) >= chord(Math.max(length(vectors[0]), length(vectors[1])), MIN_TURN)
  }

  private limb(side: BodySide): Segment[] {
    const [first, second]: (Limbs | undefined)[] = [this.start.body[side], this.end.body[side]]
    if (!first || !second) return []
    const moving: Segment[] = []
    const [startHip, endHip] = [first.hip ?? this.start.body.hip, second.hip ?? this.end.body.hip]
    // A shrug: the shoulder travels against the neck.
    const isShrug = this.shift(span(this.start.body.neck, first.shoulder, this.end.body.neck, second.shoulder)) >= MIN_SHOULDER_SHIFT
    const isUpperArmMoving = isShrug || this.turns(span(first.shoulder, first.elbow, second.shoulder, second.elbow))
    if (isUpperArmMoving && first.elbow && second.elbow) moving.push(`${side} upper arm`)
    const isWristMoving = this.shift(span(first.hand, first.fist, second.hand, second.fist)) >= MIN_SHOULDER_SHIFT
    const isHandCarried = isUpperArmMoving && this.shift(span(first.shoulder, first.hand, second.shoulder, second.hand)) >= MIN_TRAVEL
    if (first.hand && second.hand && (isShrug || isWristMoving || isHandCarried || this.turns(span(first.elbow, first.hand, second.elbow, second.hand)))) moving.push(`${side} forearm`)
    const isThighMoving = this.turns(span(startHip, first.knee, endHip, second.knee))
    if (isThighMoving) moving.push(`${side} thigh`)
    const isAnkleCarried = isThighMoving && this.shift(span(startHip, first.ankle, endHip, second.ankle)) >= MIN_TRAVEL
    const isShinMoving = isAnkleCarried || this.turns(span(first.knee, first.ankle, second.knee, second.ankle))
    if (isShinMoving) moving.push(`${side} shin`)
    const isFootTurning = Math.abs((first.footAngle ?? 0) - (second.footAngle ?? 0)) >= MIN_FOOT_TURN || (first.toes ?? 'right') !== (second.toes ?? 'right')
    // A foot that stays planted while the leg above it works (a squat) is not moving.
    const isFootCarried = isShinMoving && first.ankle !== undefined && second.ankle !== undefined && length(between(first.ankle, second.ankle)) >= MIN_TRAVEL
    if (first.ankle && second.ankle && (isFootTurning || isFootCarried)) moving.push(`${side} foot`)
    return moving
  }

  /** The trunk moves when it turns far enough, the hips fold with it, and the legs do not turn much more. */
  private isTrunkMoving(): boolean {
    const turn = Math.abs(degrees(Math.atan2(Math.sin(this.trunkTurn), Math.cos(this.trunkTurn))))
    if (turn < MIN_TRUNK_TURN) return false
    const thighs = (['near', 'far'] as const).map((side) => span(this.start.body[side]?.hip ?? this.start.body.hip, this.start.body[side]?.knee, this.end.body[side]?.hip ?? this.end.body.hip, this.end.body[side]?.knee)).filter((vectors) => vectors !== undefined)
    if (thighs.length === 0) return true
    // Legs that keep their angle to the trunk: the whole body tips as one plank, carried by the arms.
    const isHipFolding = thighs.some((vectors) => length(between(vectors[0], turned(vectors[1], -this.trunkTurn))) >= chord(Math.max(length(vectors[0]), length(vectors[1])), MIN_TURN))
    const thighTurn = Math.max(...thighs.map(([first, second]) => angleBetween(first, second)))
    return isHipFolding && turn >= thighTurn * TRUNK_SHARE_OF_THIGH
  }

  /** True when the far limb does what the near limb does: the same bone, drawn a few px behind it, in both poses. */
  private isMirrored(bone: LimbPart): boolean {
    const [from, to] = JOINTS[bone]
    const joint = (pose: Pose, side: BodySide, name: keyof Limbs & ('shoulder' | 'elbow' | 'hand' | 'hip' | 'knee' | 'ankle')) => pose.body[side]?.[name] ?? (name === 'hip' ? pose.body.hip : undefined)
    return [this.start, this.end].every((pose) => {
      const [nearFrom, nearTo, farFrom, farTo] = [joint(pose, 'near', from), joint(pose, 'near', to), joint(pose, 'far', from), joint(pose, 'far', to)]
      return nearFrom !== undefined && nearTo !== undefined && farFrom !== undefined && farTo !== undefined && length(between(between(nearFrom, nearTo), between(farFrom, farTo))) <= MIRROR_REACH
    })
  }

  moving(): Set<Segment> {
    const moving = new Set<Segment>()
    // The head goes where the trunk goes.
    if (this.isTrunkMoving()) for (const segment of ['trunk', 'head'] as const) moving.add(segment)
    for (const side of ['near', 'far'] as const) for (const segment of this.limb(side)) moving.add(segment)
    // Seen from the side, a far limb that shadows the near one gets the near one's verdict: the few px between them must not split the pair.
    if (this.start.view !== 'front') {
      for (const bone of BONES) {
        if (!this.isMirrored(bone)) continue
        const parts: LimbPart[] = bone === 'shin' ? ['shin', 'foot'] : [bone]
        for (const part of parts) {
          if (moving.has(`near ${part}`)) moving.add(`far ${part}`)
          else moving.delete(`far ${part}`)
        }
      }
    }
    return moving
  }
}

/**
 * The segments that move between the two poses, worked out from the joints alone. Empty when nothing
 * moves (a plank) and when the whole body does (running, a burpee): then there is nothing to pick out.
 */
export function detectMoving([start, end]: readonly [Pose, Pose]): Set<Segment> {
  const moving = new Comparison(start, end).moving()
  const hasLimb = (side: BodySide, bone: LimbPart) => (bone === 'upper arm' || bone === 'forearm' ? start.body[side]?.hand !== undefined && end.body[side]?.hand !== undefined : start.body[side]?.ankle !== undefined && end.body[side]?.ankle !== undefined)
  const drawn = (['near', 'far'] as const).flatMap((side) => BONES.filter((bone) => hasLimb(side, bone)).map((bone): Segment => `${side} ${bone}`))
  const hasArmsAndLegs = drawn.some((segment) => segment.endsWith('upper arm')) && drawn.some((segment) => segment.endsWith('thigh'))
  const isWholeBody = hasArmsAndLegs && drawn.every((segment) => moving.has(segment))
  return isWholeBody ? new Set() : moving
}

/** True for a name a pose file may list under `moving`. */
export function isMovingName(name: string): name is MovingName {
  return (SEGMENTS as string[]).includes(name) || (LIMB_PARTS as readonly string[]).includes(name)
}

/** The segments a pose file names under `moving`: a limb part without a side stands for both sides. */
export function namedSegments(names: readonly MovingName[]): Set<Segment> {
  const segments = new Set<Segment>()
  for (const name of names) {
    if ((LIMB_PARTS as readonly string[]).includes(name)) for (const side of ['near', 'far'] as const) segments.add(`${side} ${name as LimbPart}`)
    else segments.add(name as Segment)
  }
  return segments
}

/** The moving segments of a figure: the list in its pose file when it has one, else what the poses show. */
export function movingSegments(figure: Figure): Set<Segment> {
  return figure.moving ? namedSegments(figure.moving) : detectMoving(figure.poses)
}
