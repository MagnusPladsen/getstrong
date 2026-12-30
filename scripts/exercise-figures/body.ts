/**
 * Draws the person in an exercise figure from the pose's joints, in the style of the app's muscle map:
 * a flat grey athletic body with an outline around each of its parts, no face and no clothes, and the
 * muscles the exercise works filled in.
 * Everything here is worked out from the joint positions, so a pose never describes the body itself.
 *
 * A muscle is a closed shape built from the same curves as the body part it sits on: where it reaches
 * the edge of a limb or the trunk it reuses that edge, so it can never stick out and needs no clipping.
 */

import type { Body, ColorKey, Equipment, Limbs, MuscleId, MuscleLevel, MuscleLevels, Pose, Toes } from './figure'
import { Pen, add, bentLineData, circleData, cross, cubicSlice, cubicStart, distance, distanceToSegment, dot, jointAngle, loopData, mix, normal, place, reversed, smoothLoop, smoothPath, sub, times, unit } from './geometry'
import type { Cubic, Point } from './geometry'
import { PLAIN_FRONT_TONES, PLAIN_TONES, TONE_FILL, isMovingTone, type LimbTones, type Tone, type Tones } from './tones'

/** +1 or -1: which side of a line something lies on. */
type Side = 1 | -1

/**
 * Shapes of one colour with an outline so overlapping parts stay readable. They share one element, so
 * all the edges are painted before any fill: where two of them meet there is no line between them.
 */
/** The outline class of a part in this tone: far-side parts and parts that stay put get a dimmer one, parts that move a brighter one. */
const outlineOf = (tone: Tone) => `o-${tone}`

/** Marks the outline of a part that moves and carries a lit muscle: where much of the person moves it is drawn a little thicker (`LIT_EDGE_WIDTH` in tones.ts). */
export const LIT_CARRIER = 'lit'

/**
 * `fill` is only given when the shape is not filled with its part's own colour (a worked shoulder or glute).
 * `carriesLit`: a worked muscle is painted on the part, which matters for a part that moves (see `LIT_CARRIER`).
 */
export function outlined(shapes: string[], tone: Tone, fill: ColorKey = TONE_FILL[tone], carriesLit = false): string {
  const data = shapes.join('')
  return data ? `<path d="${data}" class="${fill} ${outlineOf(tone)}${carriesLit && isMovingTone(tone) ? ` ${LIT_CARRIER}` : ''}"/>` : ''
}

/** One muscle on the figure: its id and the path data of its shape (empty when it cannot be drawn). */
type MusclePatch = [MuscleId, string]

/**
 * The patches of the muscles that are worked, as one element per level. Secondary muscles go first, so
 * where two patches touch the primary one keeps its full shape.
 */
function filled(patches: MusclePatch[], muscles: MuscleLevels): string {
  const levels: MuscleLevel[] = ['secondary', 'primary']
  return levels
    .map((level) => {
      const data = patches.filter(([id]) => muscles[id] === level).map(([, shape]) => shape).join('')
      return data ? `<path d="${data}" class="${level}"/>` : ''
    })
    .join('')
}

/** Thin lines in the outline colour of the part they are drawn on, where two muscles meet. */
function seams(lines: string[], tone: Tone): string {
  const data = lines.join('')
  return data ? `<path d="${data}" class="q-${tone}"/>` : ''
}

// ---------------------------------------------------------------------------------------------------
// Limb parts
// ---------------------------------------------------------------------------------------------------

/**
 * The outline of one limb part. `rootRadius` and `tipRadius` are half the width at its two joints.
 * Each side is one curve between them, bent by two control points given as [distance along the part
 * (0–1), distance out from the bone in px]. `flex` is the side the joint below folds toward (biceps,
 * hamstring, calf); `extend` is the other (triceps, quad, shin bone).
 */
interface Profile {
  rootRadius: number
  tipRadius: number
  flex: [number, number, number, number]
  extend: [number, number, number, number]
}

/** Biceps on one side, a fuller triceps on the other. */
const UPPER_ARM: Profile = { rootRadius: 6.6, tipRadius: 4.8, flex: [0.35, 6.2, 0.6, 7.9], extend: [0.3, 8.2, 0.7, 5] }
/**
 * The deltoid: a rounded cap centred on the shoulder joint that tapers to a point down the upper arm.
 * It is drawn over the arm with its own outline, so the arm grows out of it and it turns with the arm.
 */
const SHOULDER_CAP: Profile = { rootRadius: 8.3, tipRadius: 2, flex: [0.45, 8.1, 0.85, 2.8], extend: [0.5, 9.4, 0.85, 3] }
const SMALL_CAP_SCALE = 0.86
/** How far down the upper arm the cap reaches. */
const CAP_LENGTH = 0.46
/** Thick below the elbow, thin at the wrist. */
const FOREARM: Profile = { rootRadius: 4.8, tipRadius: 3.3, flex: [0.3, 7.3, 0.62, 3.3], extend: [0.3, 6.1, 0.7, 3.5] }
/** Quad sweep in front, a flatter hamstring behind. */
const THIGH: Profile = { rootRadius: 10.2, tipRadius: 6.5, flex: [0.4, 10.8, 0.75, 6.3], extend: [0.38, 13.4, 0.8, 6.8] }
/** Calf high on the back of the lower leg, a nearly straight shin in front. */
const SHIN: Profile = { rootRadius: 6.5, tipRadius: 3.9, flex: [0.26, 11.8, 0.62, 3.2], extend: [0.35, 6.4, 0.7, 4.2] }
/** Seen from the front a limb is the same on both sides. */
const FRONT_UPPER_ARM: Profile = { rootRadius: 8, tipRadius: 4.8, flex: [0.3, 7.6, 0.6, 5.8], extend: [0.3, 9.6, 0.62, 4.8] }
const FRONT_THIGH: Profile = { rootRadius: 9.6, tipRadius: 6.5, flex: [0.4, 10.6, 0.78, 6.3], extend: [0.36, 12.4, 0.8, 6.6] }
const FRONT_SHIN: Profile = { rootRadius: 6.5, tipRadius: 3.9, flex: [0.28, 9.2, 0.62, 3.5], extend: [0.28, 9.6, 0.64, 3.5] }

/** The same part with every width multiplied by `factor`. */
function scaled(profile: Profile, factor: number): Profile {
  const side = ([along1, out1, along2, out2]: Profile['flex']): Profile['flex'] => [along1, out1 * factor, along2, out2 * factor]
  return { rootRadius: profile.rootRadius * factor, tipRadius: profile.tipRadius * factor, flex: side(profile.flex), extend: side(profile.extend) }
}

/**
 * A lit muscle on a part that moves stays this far (px) inside the part's edge. The bold outline of the
 * part then runs round the whole silhouette with a thin band of body colour inside it, so the outline
 * and the green both read: a bright muscle that touches a bright outline swallows it.
 */
export const LIT_GAP = 2.6
/** The gap a muscle keeps from the edge of a part in this tone. */
export const litGapOf = (tone: Tone) => (isMovingTone(tone) ? LIT_GAP : 0)
/** No part gets thinner than this (px, half its width) when its edge is moved in for a muscle. */
const MIN_INSET_RADIUS = 1.5

/** The same part with every width reduced by `gap` px: the edge a muscle follows on a part that moves. */
function narrowed(profile: Profile, gap: number): Profile {
  if (gap === 0) return profile
  const less = (out: number) => Math.max(MIN_INSET_RADIUS, out - gap)
  const side = ([along1, out1, along2, out2]: Profile['flex']): Profile['flex'] => [along1, less(out1), along2, less(out2)]
  return { rootRadius: less(profile.rootRadius), tipRadius: less(profile.tipRadius), flex: side(profile.flex), extend: side(profile.extend) }
}

/** A limb part placed between two joints: its two side curves, each running from root to tip. */
interface Part {
  root: Point
  tip: Point
  profile: Profile
  /** The curve on the `normal` side of root→tip, and the one on the other side. */
  sides: [Cubic, Cubic]
  isDot: boolean
}

/** Shorter than this, a limb part points at the viewer and is drawn as a disc. */
const DOT_LENGTH = 1

function part(root: Point, tip: Point, profile: Profile, flexSide: Side): Part {
  const span = distance(root, tip)
  const axis = unit(sub(tip, root), [0, 1])
  const curve = (side: Side, [along1, out1, along2, out2]: Profile['flex']): Cubic => [
    place(root, axis, 0, side * profile.rootRadius),
    place(root, axis, along1 * span, side * out1),
    place(root, axis, along2 * span, side * out2),
    place(root, axis, span, side * profile.tipRadius),
  ]
  return {
    root,
    tip,
    profile,
    sides: [curve(1, flexSide === 1 ? profile.flex : profile.extend), curve(-1, flexSide === 1 ? profile.extend : profile.flex)],
    isDot: span < DOT_LENGTH,
  }
}

/** The whole part as a closed shape with round ends. */
function partData({ root, profile, sides, isDot }: Part): string {
  if (isDot) return circleData(root, Math.max(profile.rootRadius, profile.tipRadius))
  const [first, second] = sides
  return new Pen().move(first[0]).cubic(first).arc(profile.tipRadius, second[3], 0).cubic(reversed(second)).arc(profile.rootRadius, first[0], 0).close().toString()
}

/** Curve parameter where a side curve of a part has run `share` of the way from root to tip. */
function parameterAt(curve: Cubic, origin: Point, axis: Point, target: number): number {
  let [low, high] = [0, 1]
  for (let pass = 0; pass < 24; pass += 1) {
    const middle = (low + high) / 2
    const end = cubicStart(curve, middle)[3]
    if (dot(sub(end, origin), axis) < target) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** Where a part's side curve has run `share` of the way from root to tip. */
function edgeParameter(limb: Part, curve: Cubic, share: number): number {
  const axis = unit(sub(limb.tip, limb.root), [0, 1])
  return parameterAt(curve, limb.root, axis, distance(limb.root, limb.tip) * share)
}

/**
 * A muscle belly on one side of a limb part. It starts and ends in a point ([share of the way from root
 * to tip, px out from the bone]) and in between it follows the limb's own edge, so the limb's outline
 * shapes its outer side. `inset` is how far (px) its inner side stays from the bone: room for the seam.
 */
interface Belly {
  origin: [number, number]
  /** The shares of the part's length between which the belly runs along the edge of the limb. */
  edge: [number, number]
  insertion: [number, number]
  inset: number
}

function bellyData(limb: Part, side: Side, belly: Belly): string {
  if (limb.isDot) return ''
  const span = distance(limb.root, limb.tip)
  const axis = unit(sub(limb.tip, limb.root), [0, 1])
  const curve = limb.sides[side === 1 ? 0 : 1]
  const edge = cubicSlice(curve, edgeParameter(limb, curve, belly.edge[0]), edgeParameter(limb, curve, belly.edge[1]))
  const at = ([share, out]: [number, number]) => place(limb.root, axis, share * span, side * out)
  const [origin, insertion] = [at(belly.origin), at(belly.insertion)]
  // The belly swells out of its point and runs into the edge without a corner, as a muscle does.
  const rise = distance(origin, edge[0]) / 3
  const fall = distance(edge[3], insertion) / 3
  // It leaves the point half way between "straight at the edge" and "straight out", which rounds its head.
  const outward = times(normal(axis), side)
  const swell: Cubic = [origin, add(origin, times(unit(add(unit(sub(edge[0], origin), axis), outward), outward), rise)), sub(edge[0], times(unit(sub(edge[1], edge[0]), axis), rise)), edge[0]]
  const taper: Cubic = [edge[3], add(edge[3], times(unit(sub(edge[3], edge[2]), axis), fall)), add(insertion, times(unit(sub(edge[3], insertion), axis), fall)), insertion]
  const middle = at([(belly.origin[0] + belly.insertion[0]) / 2, belly.inset])
  const inner: Cubic = [insertion, mix(insertion, middle, 2 / 3), mix(origin, middle, 2 / 3), origin]
  return new Pen().move(origin).cubic(swell).cubic(edge).cubic(taper).cubic(inner).close().toString()
}

/** A muscle in the middle of a limb part that touches neither edge: pointed at both ends, `width` px across. */
function lensData(limb: Part, from: number, to: number, width: number): string {
  if (limb.isDot) return ''
  const span = distance(limb.root, limb.tip)
  const axis = unit(sub(limb.tip, limb.root), [0, 1])
  const at = (share: number, out: number) => place(limb.root, axis, share * span, out)
  const [start, end] = [at(from, 0), at(to, 0)]
  // Two cubics with both controls on one side reach three quarters of the way out to their controls.
  const reach = (width / 2) * (4 / 3)
  const [early, late] = [from + (to - from) * 0.3, from + (to - from) * 0.75]
  return new Pen().move(start).cubic([start, at(early, reach), at(late, reach), end]).cubic([end, at(late, -reach), at(early, -reach), start]).close().toString()
}

/** The top of a limb part as a cap: round over the root, down both edges to `edgeTo`, then in to a point at `point` on the bone. */
function capData(limb: Part, edgeTo: number, point: number): string {
  if (limb.isDot) return ''
  const axis = unit(sub(limb.tip, limb.root), [0, 1])
  const [first, second] = limb.sides.map((curve) => cubicSlice(curve, 0, edgeParameter(limb, curve, edgeTo)))
  const tip = mix(limb.root, limb.tip, point)
  const reach = distance(first[3], tip) / 3
  const close = (edge: Cubic): Cubic => [edge[3], add(edge[3], times(unit(sub(edge[3], edge[2]), axis), reach)), add(tip, times(unit(sub(edge[3], tip), axis), reach)), tip]
  return new Pen().move(first[0]).cubic(first).cubic(close(first)).cubic(reversed(close(second))).cubic(reversed(second)).arc(limb.profile.rootRadius, first[0], 0).close().toString()
}

/** The thin dark line along the bone of a limb part, between the muscle on one side and the one on the other. */
function boneSeam(limb: Part, from: number, to: number, bend: number): string {
  if (limb.isDot) return ''
  const axis = unit(sub(limb.tip, limb.root), [0, 1])
  const [start, end] = [mix(limb.root, limb.tip, from), mix(limb.root, limb.tip, to)]
  return bentLineData(start, place(mix(start, end, 0.5), axis, 0, bend), end)
}

/** A joint straighter than this (degrees) does not say which way it bends. */
const STRAIGHT_ANGLE = 166

/** The side of root→joint that `tip` folds toward, or `fallback` when the limb is straight. */
function foldSide(root: Point, joint: Point, tip: Point, fallback: Side): Side {
  if (jointAngle(root, joint, tip) > STRAIGHT_ANGLE) return fallback
  return cross(sub(joint, root), sub(tip, joint)) >= 0 ? 1 : -1
}

/** The side a joint folds toward in the figure's other pose, when it is bent there: a limb does not twist between the two. */
function knownFold(root?: Point, joint?: Point, tip?: Point): Side | undefined {
  if (!root || !joint || !tip || jointAngle(root, joint, tip) > STRAIGHT_ANGLE) return undefined
  return cross(sub(joint, root), sub(tip, joint)) >= 0 ? 1 : -1
}

// ---------------------------------------------------------------------------------------------------
// Hands and feet
// ---------------------------------------------------------------------------------------------------

const FIST_HALF = 4.6
const FIST_CORNER = 3.2

/** A closed fist: a rounded square turned to follow the forearm. */
function fistData(center: Point, axis: Point): string {
  const reach = FIST_HALF - FIST_CORNER
  const corner = (along: number, across: number) => place(center, axis, along, across)
  const pen = new Pen().move(corner(-reach, FIST_HALF))
  pen.line(corner(reach, FIST_HALF)).arc(FIST_CORNER, corner(FIST_HALF, reach), 0)
  pen.line(corner(FIST_HALF, -reach)).arc(FIST_CORNER, corner(reach, -FIST_HALF), 0)
  pen.line(corner(-reach, -FIST_HALF)).arc(FIST_CORNER, corner(-FIST_HALF, -reach), 0)
  pen.line(corner(-FIST_HALF, reach)).arc(FIST_CORNER, corner(-reach, FIST_HALF), 0)
  return pen.close().toString()
}

/** A relaxed open hand: a mitten that carries on from the wrist. */
function mittenData(wrist: Point, axis: Point): string {
  const loop = smoothLoop([place(wrist, axis, -1, 3.1), place(wrist, axis, 4.5, 4.3), place(wrist, axis, 10, 3.2), place(wrist, axis, 11.6, 0), place(wrist, axis, 10, -3.2), place(wrist, axis, 4.5, -4.3), place(wrist, axis, -1, -3.1)])
  return loopData(loop)
}

/** A hand planted on the floor: flat, fingers pointing the way the person faces. */
function flatHandData(wrist: Point, floor: number, direction: Side): string {
  const [top, bottom] = [floor - 5.4, floor - 0.8]
  const [back, front] = [wrist[0] - 4.2 * direction, wrist[0] + 9.5 * direction]
  const radius = (bottom - top) / 2
  const sweep = direction === 1 ? 1 : 0
  return new Pen().move([back, top]).line([front, top]).arc(radius, [front, bottom], sweep).line([back, bottom]).arc(radius, [back, top], sweep).close().toString()
}

/** How close (px) a hand has to be to a piece of equipment to count as holding it. */
const GRIP_REACH = 9
const BAR_REACH = 6
const FLOOR_REACH = 9
/** A hand this close (px) to the middle of the head is resting on it. */
const HEAD_REACH = 14

/** Whether a hand at `hand` is holding something; `inFront` only counts things drawn over the person. */
function isHolding(hand: Point, equipment: Equipment[], inFront = false): boolean {
  return equipment.some((item) => {
    const isOver = item.type !== 'plate' && (item as { layer?: string }).layer !== 'back' && (item as { layer?: string }).layer !== 'middle'
    if (inFront && !isOver) return false
    if (item.type === 'plate') return !item.ghost && distance(hand, item.at) < GRIP_REACH
    if (item.type === 'dumbbell' || item.type === 'kettlebell') return distance(hand, item.at) < GRIP_REACH
    if (item.type === 'bar') return distanceToSegment(hand, item.from, item.to) < BAR_REACH
    if (item.type === 'cable') return distance(hand, item.to) < BAR_REACH || distance(hand, item.from) < BAR_REACH
    return false
  })
}

interface HandContext {
  equipment: Equipment[]
  floor?: number
  /** Which way the person faces across the page, for a hand flat on the floor. */
  direction: Side
  /** The middle of the head: a hand held against it is closed, so no fingers stick out past it. */
  head: Point
}

/** The hand at the end of an arm, and whether it is a fist around something drawn over the person. */
function hand(limbs: Limbs, context: HandContext): { data: string; isOver: boolean } {
  const wrist = limbs.hand as Point
  const axis = unit(sub(wrist, limbs.elbow as Point), [0, 1])
  if (limbs.fist) {
    const knuckleAxis = unit(sub(limbs.fist, wrist), axis)
    const palm = new Pen().move(place(wrist, knuckleAxis, 0, 3.2)).line(place(limbs.fist, knuckleAxis, 0, 3.6)).line(place(limbs.fist, knuckleAxis, 0, -3.6)).line(place(wrist, knuckleAxis, 0, -3.2)).close().toString()
    return { data: palm + fistData(limbs.fist, knuckleAxis), isOver: false }
  }
  if (distance(wrist, context.head) < HEAD_REACH) return { data: fistData(wrist, axis), isOver: false }
  if (isHolding(wrist, context.equipment)) return { data: fistData(place(wrist, axis, 1, 0), axis), isOver: isHolding(wrist, context.equipment, true) }
  if (context.floor !== undefined && context.floor - wrist[1] < FLOOR_REACH && context.floor - wrist[1] > 0 && axis[1] > 0.5) return { data: flatHandData(wrist, context.floor, context.direction), isOver: false }
  return { data: mittenData(wrist, axis), isOver: false }
}

/** A foot in the body colour, shaped like a trainer seen from the side: heel, ankle, toe box and a flat sole. */
function shoe(ankle: Point, toes: Toes, tone: Tone, footAngle = 0): string {
  if (toes === 'none') return ''
  const color = TONE_FILL[tone]
  const [x, y] = ankle
  if (toes === 'front') {
    return `<path d="M${x - 6.5} ${y + 6.5}v-6q0-4.5 4.5-4.5h4q4.5 0 4.5 4.5v6z" class="${color} ${outlineOf(tone)}"/><rect x="${x - 7.5}" y="${y + 6}" width="15" height="2.8" rx="1.4" class="${color}"/>`
  }
  const k = toes === 'left' ? -1 : 1
  const upper = `M${x - 6.6 * k} ${y + 6.4}c${-0.6 * k}-5 ${0.4 * k}-9.6 ${4.4 * k}-10.4h${5.4 * k}c${3 * k} 2.6 ${6.6 * k} 4.3 ${10.6 * k} 5.3c${4.6 * k} 1.1 ${7.2 * k} 2.5 ${7.6 * k} 5.1z`
  const sole = `M${x - 7.2 * k} ${y + 6}h${28.4 * k}q${1.6 * k} 0 ${1.6 * k} 1.4t${-1.6 * k} 1.4h${-28.4 * k}q${-1.2 * k} 0 ${-1.2 * k}-1.4t${1.2 * k}-1.4z`
  const shapes = `<path d="${tidy(upper)}" class="${color} ${outlineOf(tone)}"/><path d="${tidy(sole)}" class="${color}"/>`
  const turn = toes === 'up' ? -90 : footAngle * k
  return turn ? `<g transform="rotate(${turn} ${x} ${y})">${shapes}</g>` : shapes
}

/** Rounds the numbers in hand-written path data and drops needless characters. */
function tidy(data: string): string {
  return data.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, (value) => String(Math.round(Number(value) * 10) / 10).replace(/^(-?)0\./, '$1.')).replace(/ -/g, '-')
}

// ---------------------------------------------------------------------------------------------------
// Arms and legs
// ---------------------------------------------------------------------------------------------------

/** An elbow folded tighter than this (degrees) hides the line between shoulder cap and upper arm. */
const TIGHT_FOLD = 64
/** An elbow folded tighter than this (degrees) lays the forearm against the upper arm. */
const FOLDED_OVER = 100
/** Upper arm lengths on the page (px): full size, and the length at which it is drawn smallest. */
const FULL_UPPER_ARM = 26
const SHORT_UPPER_ARM = 14
const SHORT_ARM_SCALE = 0.9
const SHORT_CAP_SCALE = 0.84

interface ArmDrawing {
  /** The arm with its hand. */
  arm: string
  /** The fist again, to paint over a handle that is drawn over the person. */
  grip: string
  /** The hand alone, for the build checks. */
  hand: string
}

/** What is painted on one arm: muscle patches for the upper arm and the forearm, and the level of the shoulder cap when it is worked. */
interface ArmPaint {
  upper: string
  fore: string
  cap?: MuscleLevel
  /** Biceps or triceps is a primary muscle of the exercise: its belly goes over a shoulder cap that is only secondary. */
  isArmPrimary?: boolean
  /** Draw the upper arm over a folded forearm (a worked biceps must not hide behind it). */
  isUpperOnTop?: boolean
}

/** Works out the muscles of an arm from its two parts; `flexSide` is the side the biceps is on. */
type ArmPainter = (upper: Part, fore: Part, flexSide: Side) => ArmPaint

/** `painter` is left out for a far-side arm, which is never filled in. */
function arm(limbs: Limbs | undefined, tones: LimbTones, straightFlexSide: Side, profiles: [Profile, Profile, Profile?], context: HandContext, painter?: ArmPainter, overUpper = ''): ArmDrawing {
  if (!limbs?.shoulder || !limbs.elbow || !limbs.hand) return { arm: '', grip: '', hand: '' }
  const flexSide = foldSide(limbs.shoulder, limbs.elbow, limbs.hand, straightFlexSide)
  const fold = jointAngle(limbs.shoulder, limbs.elbow, limbs.hand)
  const reach = distance(limbs.shoulder, limbs.elbow)
  // An upper arm that points at the viewer is short on the page: a full-size shoulder would swallow it.
  const shortness = Math.max(0, Math.min(1, (FULL_UPPER_ARM - reach) / (FULL_UPPER_ARM - SHORT_UPPER_ARM)))
  const upper = part(limbs.shoulder, limbs.elbow, scaled(profiles[0], 1 - shortness * (1 - SHORT_ARM_SCALE)), flexSide)
  const fore = part(limbs.elbow, limbs.hand, profiles[1], flexSide)
  const capProfile = profiles[2] && scaled(profiles[2], 1 - shortness * (1 - SHORT_CAP_SCALE))
  const cap = capProfile ? partData(part(limbs.shoulder, mix(limbs.shoulder, limbs.elbow, CAP_LENGTH), capProfile, flexSide)) : ''
  const { upperArm: upperTone, forearm: foreTone } = tones
  // On an arm that moves the muscles follow an edge a little inside the arm's own, see `LIT_GAP`.
  const [upperGap, foreGap] = [litGapOf(upperTone), litGapOf(foreTone)]
  const paint = painter?.(upperGap ? part(limbs.shoulder, limbs.elbow, narrowed(upper.profile, upperGap), flexSide) : upper, foreGap ? part(limbs.elbow, limbs.hand, narrowed(fore.profile, foreGap), flexSide) : fore, flexSide)
  // Folded tight or seen end-on, shoulder and upper arm are one shape: a line between them is only noise.
  // A worked shoulder is still drawn, or the figure would not show it.
  const isOneShape = fold < TIGHT_FOLD || shortness > 0.5
  const { data: handData, isOver } = hand(limbs, context)
  // A lit cap stays whole on top, except over a primary biceps or triceps when the shoulder itself is only secondary.
  const isCapLit = paint?.cap !== undefined && !(paint.isArmPrimary === true && paint.cap === 'secondary')
  // A worked cap on an arm that moves: the cap in the arm's colour with its outline, and the muscle a little smaller on it.
  const litCap = capProfile && paint?.cap && upperGap ? `<path d="${partData(part(limbs.shoulder, mix(limbs.shoulder, limbs.elbow, CAP_LENGTH), narrowed(capProfile, upperGap), flexSide))}" class="${paint.cap}"/>` : ''
  const capShape = isOneShape && !isCapLit ? '' : litCap ? outlined([cap], upperTone, undefined, true) + litCap : outlined([cap], upperTone, paint?.cap)
  // `overUpper` (the front of a worked chest) lies over the root of the upper arm and under the shoulder cap.
  const upperShape = outlined([partData(upper), isOneShape ? cap : ''], upperTone, undefined, Boolean(paint?.upper || paint?.cap)) + overUpper
  const foreShape = outlined([partData(fore), handData], foreTone, undefined, Boolean(paint?.fore)) + (paint?.fore ?? '')
  const upperPaint = paint?.upper ?? ''
  // A worked shoulder stays whole on top (see above). Otherwise the arm muscles go over the lower part of the cap:
  // biceps and triceps come out from under the deltoid, and a belly that starts high reads at phone size.
  const upperArm = isCapLit ? upperShape + upperPaint + capShape : upperShape + capShape + upperPaint
  // In a tight curl the biceps bunches up over the forearm: the forearm goes underneath, so it cannot hide the muscle.
  const isUpperOnTop = paint?.isUpperOnTop === true && fold < FOLDED_OVER
  return {
    arm: isUpperOnTop ? foreShape + upperArm : isCapLit ? upperShape + upperPaint + foreShape + capShape : upperShape + foreShape + capShape + upperPaint,
    grip: isOver ? outlined([handData], foreTone) : '',
    hand: outlined([handData], foreTone),
  }
}

/** What is painted on one leg, over the thigh and over the lower leg. */
interface LegPaint {
  thigh: string
  shin: string
}

/** Works out the muscles of a leg from its two parts; `flexSide` is the side the hamstring and the calf are on. */
type LegPainter = (thigh: Part, shin: Part, flexSide: Side, tones: LimbTones) => LegPaint

/**
 * Thigh, lower leg and foot. Each part has its own outline, so there is a thin line at the knee as
 * there is between the parts of the muscle map. `painter` is left out for a far-side leg.
 */
function leg(hip: Point, limbs: Limbs | undefined, tones: LimbTones, straightFlexSide: Side, profiles: [Profile, Profile], defaultToes: Toes, painter?: LegPainter, isThighOnTop = false): string {
  if (!limbs?.knee || !limbs.ankle) return ''
  const root = limbs.hip ?? hip
  const flexSide = foldSide(root, limbs.knee, limbs.ankle, straightFlexSide)
  const thigh = part(root, limbs.knee, profiles[0], flexSide)
  const shin = part(limbs.knee, limbs.ankle, profiles[1], flexSide)
  const [thighGap, shinGap] = [litGapOf(tones.thigh), litGapOf(tones.shin)]
  const paint = painter?.(thighGap ? part(root, limbs.knee, narrowed(profiles[0], thighGap), flexSide) : thigh, shinGap ? part(limbs.knee, limbs.ankle, narrowed(profiles[1], shinGap), flexSide) : shin, flexSide, tones)
  const upper = outlined([partData(thigh)], tones.thigh, undefined, /class="(?:primary|secondary)"/.test(paint?.thigh ?? '')) + (paint?.thigh ?? '')
  const lower = outlined([partData(shin)], tones.shin, undefined, /class="(?:primary|secondary)"/.test(paint?.shin ?? '')) + (paint?.shin ?? '') + shoe(limbs.ankle, limbs.toes ?? defaultToes, tones.foot, limbs.footAngle)
  // A knee that points at the viewer is closer than the shin below it.
  return isThighOnTop ? lower + upper : upper + lower
}

// ---------------------------------------------------------------------------------------------------
// Side view
// ---------------------------------------------------------------------------------------------------

/**
 * The trunk seen from the side, going down the front from the throat, round under the pelvis and up
 * the back. Each point is [share of the way from hip (0) to neck (1), extra px toward the neck, px
 * toward the chest side]. A man's build: a deep chest with a flat front, a broad upper back and a
 * waist that is nearly straight. The pelvis is close to a circle around the hip joint, so it looks
 * the same however far the hip is folded; the glutes are added on top (see `gluteCenter`).
 */
const TRUNK: [number, number, number][] = [
  [1, 2, 5], // throat
  [0.93, 0, 12.4], // collarbone
  [0.76, 0, 16.8], // chest
  [0.58, 0, 16.4], // under the chest
  [0.4, 0, 13.2],
  [0.2, 0, 12], // waist, front
  [0, 0, 11], // lower belly
  [0, -7.6, 7.8],
  [0, -10.6, 0], // under the pelvis
  [0, -7.6, -7.8],
  [0, 0, -11],
  [0.2, 0, -11], // waist, back
  [0.48, 0, -12.4], // lower back
  [0.76, 0, -15.8], // shoulder blade
  [0.98, 0, -11.4], // trapezius
  [1, 4, -6.2],
]

/**
 * A muscle of the side-view trunk. It follows the trunk's own edge between two places on `TRUNK`
 * (point numbers, with fractions for places between two points) and comes back through the body along
 * `inner`: [share of the way from hip to neck, px toward the chest side] points, listed in the order
 * the way back passes them.
 */
interface TrunkMuscle {
  edge: [number, number]
  inner: [number, number][]
}

/** The pectoral: from the collarbone down the front of the chest, rounded underneath. */
const CHEST: TrunkMuscle = { edge: [0.7, 3.25], inner: [[0.53, 8], [0.56, 0.5], [0.72, -1.5], [0.9, 1.5]] }
/**
 * The front of the pectoral again, painted over the root of the near upper arm when the chest is the
 * primary muscle: the pectoral inserts on the arm, and under a pressing arm the chest would otherwise
 * be a sliver.
 */
const CHEST_FRONT: TrunkMuscle = { edge: [0.7, 3.25], inner: [[0.53, 9], [0.62, 4.4], [0.76, 3.6], [0.9, 4.6]] }
/** How far (px) the inner points of `CHEST_FRONT` move back when the upper arm points straight out of the chest (a push-up, a bench press). */
const CHEST_FRONT_REACH: number[] = [0, 4.6, 5.2, 3.4]
/** The share of an upper arm's direction that points out of the chest: below `from` the arm lies along the trunk, above `to` it presses forward. */
const PRESSING_ARM = { from: 0.15, to: 0.75 }
/** Abdominals and obliques: the front of the waist back to the middle of the side, from under the chest to the lower belly. */
const ABDOMINALS: TrunkMuscle = { edge: [3.08, 5.9], inner: [[0.04, 1.8], [0.3, 0.8], [0.52, 2.4]] }
/** The spinal erectors: the back of the waist, in to just short of the middle of the side. */
const LOWER_BACK: TrunkMuscle = { edge: [10.1, 11.86], inner: [[0.52, -2.6], [0.3, -0.4], [0.04, -2]] }
/** The lat: a fan from the armpit down to a point low on the back, so part of it shows under an arm that is pulled back. */
const LATS: TrunkMuscle = { edge: [11.4, 12.5], inner: [[0.68, -9], [0.8, -5.4], [0.79, 1.2], [0.62, 2.4], [0.46, -2.4], [0.34, -7.4]] }
/** Rhomboids and the middle of the trapezius: the upper back around the shoulder blade. */
const MIDDLE_BACK: TrunkMuscle = { edge: [12.2, 13.62], inner: [[0.88, -4.6], [0.79, -4], [0.67, -5.6], [0.61, -10]] }
/** The top of the trapezius, from the shoulder blade up to the nape. */
const TRAPS: TrunkMuscle = { edge: [13.25, 15], inner: [[1.02, 0.6], [0.93, -1.6], [0.87, -5], [0.82, -9.6]] }

/** The pieces of a closed curve between two places on it, counted in points with fractions. */
function loopSlice(loop: Cubic[], from: number, to: number): Cubic[] {
  const pieces: Cubic[] = []
  for (let index = Math.floor(from); index < Math.ceil(to); index += 1) {
    pieces.push(cubicSlice(loop[index % loop.length], Math.max(0, from - index), Math.min(1, to - index)))
  }
  return pieces
}

/** A closed shape that runs along `edge` and comes back through `inner`, with a corner at both ends of the edge. */
function edgedData(edge: Cubic[], inner: Point[]): string {
  const pen = new Pen().move(edge[0][0])
  for (const cubic of edge) pen.cubic(cubic)
  for (const cubic of smoothPath([edge[edge.length - 1][3], ...inner, edge[0][0]])) pen.cubic(cubic)
  return pen.close().toString()
}

const NECK_WIDTHS: [number, number] = [14.6, 11.4]
/** The glutes: a disc behind the hip joint, on the outside of the fold between back and thigh. */
const GLUTE_RADIUS = 10.8
const GLUTE_OFFSET = 2.4
/**
 * The glute muscle is drawn as its own disc over pelvis and thigh, so it reads in a stand and in a
 * squat alike. With its outline it stays just inside the body's glute disc.
 */
const GLUTE_MUSCLE_RADIUS = 9.4
/** The hip abductors seen from the side: a small patch on the side of the pelvis, above the hip joint. [px up the trunk, px toward the chest] */
const SIDE_ABDUCTORS: Point[] = [
  [13, -1],
  [10, 4.6],
  [4.6, 5.4],
  [2.6, 0],
  [6, -4.6],
  [11, -5],
]

/**
 * Where the glutes sit: behind the hip, half way between the back of the trunk and the back of the
 * thigh. It slides round the hip as the hip folds, so the seat is a round curve in a stand, a hinge
 * and a deep squat alike, and never a corner.
 */
function gluteCenter(body: Body, chest: Side): Point {
  const up = unit(sub(body.neck, body.hip))
  const trunkBack = times(normal(up), -chest)
  const limbs = body.near.knee ? body.near : body.far
  if (!limbs?.knee) return add(body.hip, times(trunkBack, GLUTE_OFFSET))
  const thighBack = times(normal(unit(sub(limbs.knee, limbs.hip ?? body.hip))), chest)
  const between = unit(add(add(trunkBack, thighBack), times(up, -0.35)), trunkBack)
  return add(body.hip, times(between, GLUTE_OFFSET))
}

/** A straight tapering part with round ends, for the neck. */
function taper(from: Point, to: Point, startWidth: number, endWidth: number): Part {
  const side: Profile['flex'] = [1 / 3, startWidth / 2 - (startWidth - endWidth) / 6, 2 / 3, endWidth / 2 + (startWidth - endWidth) / 6]
  return part(from, to, { rootRadius: startWidth / 2, tipRadius: endWidth / 2, flex: side, extend: side }, 1)
}

/** The neck muscles: both sides of the neck, between the trunk and the jaw. */
const NECK: Belly = { origin: [0.1, 0], edge: [0.2, 0.5], insertion: [0.62, 0], inset: 0 }

/** The top of the trapezius runs up the back of the neck to the skull: it still shows when a shrugged shoulder covers the rest. */
const NECK_TRAPS: Belly = { origin: [-0.1, 1], edge: [0.04, 0.66], insertion: [0.8, 1], inset: 0.4 }

function neckMuscle(neck: Part): string {
  return bellyData(neck, 1, NECK) + bellyData(neck, -1, NECK)
}

interface TrunkDrawing {
  /** Path data of trunk, glutes and neck: one shape. */
  shape: string
  /** The front of a primary chest, to paint over the root of the near arm. */
  chestFront: string
  /** The worked muscles of the trunk and the lines between its parts. */
  paint: string
}

/** The side-view trunk with the neck. */
function sideTrunk(body: Body, chest: Side, muscles: MuscleLevels, tone: Tone): TrunkDrawing {
  const up = unit(sub(body.neck, body.hip))
  const front = times(normal(up), chest)
  const at = ([share, out]: [number, number]): Point => add(mix(body.hip, body.neck, share), times(front, out))
  const loop = smoothLoop(TRUNK.map(([share, extra, out]) => add(at([share, out]), times(up, extra))))
  const [neckFrom, neckTo] = [add(body.neck, times(front, -0.8)), add(body.head, times(front, HEAD_FORWARD * 0.6))]
  const neck = taper(neckFrom, neckTo, ...NECK_WIDTHS)
  // On a trunk that moves the muscles follow an edge a little inside the trunk's own, see `LIT_GAP`.
  const gap = litGapOf(tone)
  const litLoop = gap ? smoothLoop(TRUNK.map(([share, extra, out]) => add(at([share, Math.sign(out) * Math.max(0, Math.abs(out) - gap)]), times(up, extra)))) : loop
  const litNeck = gap ? taper(neckFrom, neckTo, NECK_WIDTHS[0] - 2 * gap, NECK_WIDTHS[1] - 2 * gap) : neck
  const patch = (muscle: TrunkMuscle) => edgedData(loopSlice(litLoop, ...muscle.edge), muscle.inner.map(at))
  const patches: MusclePatch[] = [
    ['chest', patch(CHEST)],
    ['abdominals', patch(ABDOMINALS)],
    ['lower_back', patch(LOWER_BACK)],
    ['lats', patch(LATS)],
    ['middle_back', patch(MIDDLE_BACK)],
    ['traps', patch(TRAPS) + bellyData(litNeck, chest === 1 ? -1 : 1, NECK_TRAPS)],
    ['neck', neckMuscle(litNeck)],
  ]
  // Two short lines, under the chest and above the lower back, split the trunk as the muscle map does.
  const lines = [bentLineData(at([0.58, 4.4]), at([0.6, 10]), at([0.58, 15.4])), bentLineData(at([0.46, -3.6]), at([0.45, -8]), at([0.48, -11.6]))]
  // The more the near arm points out of the chest, the more of the pectoral shows over its root.
  const { shoulder, elbow } = body.near
  const forward = shoulder && elbow ? dot(unit(sub(elbow, shoulder)), front) : 0
  const pressing = Math.max(0, Math.min(1, (forward - PRESSING_ARM.from) / (PRESSING_ARM.to - PRESSING_ARM.from)))
  const overArm: TrunkMuscle = { edge: CHEST_FRONT.edge, inner: CHEST_FRONT.inner.map(([share, out], index): [number, number] => [share, out - pressing * CHEST_FRONT_REACH[index]]) }
  const chestFront = muscles.chest === 'primary' ? filled([['chest', patch(overArm)]], muscles) : ''
  return { shape: loopData(loop) + circleData(gluteCenter(body, chest), GLUTE_RADIUS) + partData(neck), chestFront, paint: filled(patches, muscles) + seams(lines, tone) }
}

/** The head in profile, without a face: [px toward the face, px toward the crown] from the head point. The chin and the flat front show which way the person looks. */
const HEAD: Point[] = [
  [0.4, 12.6],
  [7.4, 9.2],
  [10.2, 3.6], // brow
  [10.6, 0.2],
  [10.4, -2.4],
  [10, -4.6],
  [9.6, -9],
  [6.4, -12], // chin
  [-1, -10.2], // jaw
  [-7.6, -8.2],
  [-10.6, -1],
  [-8.2, 8.2],
]

/** The head sits a little in front of the spine, as it does on a person. */
const HEAD_FORWARD = 1.5
const HEAD_SIZE = 0.98

function sideHead(body: Body, chest: Side, tone: Tone): string {
  const up = unit(sub(body.head, body.neck))
  const front = times(normal(up), chest)
  const center = add(body.head, times(front, HEAD_FORWARD))
  return outlined([loopData(smoothLoop(HEAD.map(([forward, above]) => add(add(center, times(front, forward * HEAD_SIZE)), times(up, above * HEAD_SIZE)))))], tone)
}

/**
 * Knees only fold one way, so the turn from thigh to shin tells whether the person is drawn as they
 * stand facing right (positive) or mirrored (negative), whatever the pose. 0 when no knee is bent.
 */
export function kneeTurn(pose: Pose): number {
  let turn = 0
  for (const limbs of [pose.body.near, pose.body.far]) {
    if (!limbs?.knee || !limbs.ankle) continue
    const root = limbs.hip ?? pose.body.hip
    if (jointAngle(root, limbs.knee, limbs.ankle) > STRAIGHT_ANGLE) continue
    turn += Math.sign(cross(sub(limbs.knee, root), sub(limbs.ankle, limbs.knee)))
  }
  return turn
}

/**
 * Which side of the hip→neck line the chest is on: +1 for a person facing right when standing.
 * `otherTurn` is the knee turn of the figure's other pose, for a pose whose own legs are straight.
 */
export function chestSide(pose: Pose, otherTurn = 0): Side {
  const { body } = pose
  const up = unit(sub(body.neck, body.hip))
  if (pose.chest) {
    const wanted: Record<NonNullable<Pose['chest']>, Point> = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }
    return dot(normal(up), wanted[pose.chest]) >= 0 ? 1 : -1
  }
  const turn = kneeTurn(pose) || otherTurn
  if (turn !== 0) return turn > 0 ? 1 : -1
  const toes = body.near.toes ?? body.far?.toes
  return toes === 'left' && up[1] < -0.5 ? -1 : 1
}

/** Biceps: the front of the upper arm, from under the shoulder cap to the fold of the elbow. */
const BICEPS: Belly = { origin: [0.14, 1.2], edge: [0.3, 0.86], insertion: [1, 1.6], inset: 0.6 }
/** Triceps: the back of the upper arm, down to the point of the elbow. */
const TRICEPS: Belly = { origin: [0.12, 1.2], edge: [0.27, 0.9], insertion: [1.03, 3.4], inset: 0.6 }
/**
 * When one of the two is primary and the other is not worked, its belly reaches past the bone and takes most of the upper arm:
 * half an upper arm is a strip about 6 px wide on a phone, too thin to tell biceps from triceps.
 */
const WIDE_BELLY_INSET = -3
/** A primary biceps or triceps is drawn pumped: its side of the upper arm bulges this much more (px). */
const PUMP = 1.3

/** The upper arm with the worked side bulging a little more. */
function pumpedUpperArm(muscles: MuscleLevels): Profile {
  const pump = ([along1, out1, along2, out2]: Profile['flex'], isPumped: boolean): Profile['flex'] => (isPumped ? [along1, out1 + PUMP, along2, out2 + PUMP] : [along1, out1, along2, out2])
  return { ...UPPER_ARM, flex: pump(UPPER_ARM.flex, muscles.biceps === 'primary'), extend: pump(UPPER_ARM.extend, muscles.triceps === 'primary') }
}
/** One half of the forearm. The two halves meet on the bone, so together they are one spindle from elbow to wrist. */
const FOREARM_HALF: Belly = { origin: [-0.02, 0], edge: [0.1, 0.66], insertion: [0.88, 0], inset: 0 }
/** Quadriceps: the front of the thigh, from the hip bone to the knee. */
const QUADRICEPS: Belly = { origin: [-0.12, 3.4], edge: [0.01, 0.9], insertion: [0.99, 2.4], inset: 1.2 }
/** Hamstrings: the back of the thigh, from under the glute to the back of the knee. */
const HAMSTRINGS: Belly = { origin: [0.1, 1.6], edge: [0.3, 0.9], insertion: [0.99, 2.4], inset: 1.2 }
/** Calf: high on the back of the lower leg, running out into the Achilles tendon. */
const CALF: Belly = { origin: [-0.02, 1.4], edge: [0.07, 0.6], insertion: [0.82, 1.3], inset: 1 }
/** The seams along thigh and shin: [from, to] as shares of the part, and how far (px) they bow toward the back of the leg. */
const THIGH_SEAM = { from: 0.2, to: 0.86, bend: 1.5 }
const SHIN_SEAM = { from: 0.14, to: 0.72, bend: 1 }

/** The muscles of a near-side arm seen from the side. */
function sideArmPainter(muscles: MuscleLevels): ArmPainter {
  return (upper, fore, flexSide) => ({
    upper: filled(
      [
        ['biceps', bellyData(upper, flexSide, muscles.biceps === 'primary' && !muscles.triceps ? { ...BICEPS, inset: WIDE_BELLY_INSET } : BICEPS)],
        ['triceps', bellyData(upper, flexSide === 1 ? -1 : 1, muscles.triceps === 'primary' && !muscles.biceps ? { ...TRICEPS, inset: WIDE_BELLY_INSET } : TRICEPS)],
      ],
      muscles,
    ),
    fore: filled([['forearms', bellyData(fore, 1, FOREARM_HALF) + bellyData(fore, -1, FOREARM_HALF)]], muscles),
    cap: muscles.shoulders,
    isArmPrimary: muscles.biceps === 'primary' || muscles.triceps === 'primary',
    isUpperOnTop: muscles.biceps !== undefined,
  })
}

/** The muscles of a near-side leg seen from the side, with the seam between front and back. */
function sideLegPainter(muscles: MuscleLevels): LegPainter {
  return (thigh, shin, flexSide, tones) => ({
    thigh:
      filled(
        [
          ['quadriceps', bellyData(thigh, flexSide === 1 ? -1 : 1, QUADRICEPS)],
          ['hamstrings', bellyData(thigh, flexSide, HAMSTRINGS)],
        ],
        muscles,
      ) + seams([boneSeam(thigh, THIGH_SEAM.from, THIGH_SEAM.to, flexSide * THIGH_SEAM.bend)], tones.thigh),
    shin: filled([['calves', bellyData(shin, flexSide, CALF)]], muscles) + seams([boneSeam(shin, SHIN_SEAM.from, SHIN_SEAM.to, flexSide * SHIN_SEAM.bend)], tones.shin),
  })
}

/** The person in the layers a side-view pose is built from, back to front. */
export interface BodyLayers {
  /** Far arm and far leg, behind everything. */
  behind: string
  trunk: string
  /** Near leg and glute: over things in the `middle` layer. */
  front: string
  /** Head and near arm, in the order they overlap: `head` and `nearArm` in one string. */
  top: string
  head: string
  /** The near arm with its hand, shoulder cap and muscles. */
  nearArm: string
  /** The far hand alone: it is part of `behind`. */
  farHand: string
  /** Whether the head is painted after the near arm, so over it. Only when the pose asks for it. */
  isHeadOverArm: boolean
  /** Fists that close over equipment in the `front` layer. */
  grip: string
}

/**
 * `other` is the figure's other pose. It settles which way the person faces when this pose's legs are
 * straight, and which side the biceps or the hamstring is on when a limb is straight here but bent there.
 */
export function drawSideBody(pose: Pose, other: Pose | undefined, muscles: MuscleLevels, tones: Tones = PLAIN_TONES): BodyLayers {
  const { body } = pose
  const chest = chestSide(pose, other ? kneeTurn(other) : 0)
  const equipment = pose.equipment ?? []
  const up = unit(sub(body.neck, body.hip))
  const front = times(normal(up), chest)
  const direction: Side = Math.abs(front[0]) > 0.3 ? (front[0] > 0 ? 1 : -1) : body.head[0] >= body.hip[0] ? 1 : -1
  const context: HandContext = { equipment, floor: pose.ground, direction, head: body.head }
  // A straight arm hanging down has the biceps in front; a straight leg has the hamstring behind.
  const armSide = (side: 'near' | 'far'): Side => knownFold(other?.body[side]?.shoulder, other?.body[side]?.elbow, other?.body[side]?.hand) ?? (chest === 1 ? -1 : 1)
  const legSide = (side: 'near' | 'far'): Side => knownFold(other?.body[side]?.hip ?? other?.body.hip, other?.body[side]?.knee, other?.body[side]?.ankle) ?? chest
  const upperArm = pumpedUpperArm(muscles)
  // Under a primary chest a shoulder that is not primary itself is drawn smaller, so the chest is what the eye finds first.
  const shoulderCap = muscles.chest === 'primary' && muscles.shoulders !== 'primary' ? scaled(SHOULDER_CAP, SMALL_CAP_SCALE) : SHOULDER_CAP
  const farArm = arm(body.far, tones.far, armSide('far'), [upperArm, FOREARM, shoulderCap], context)
  const trunk = sideTrunk(body, chest, muscles, tones.trunk)
  const nearArm = arm(body.near, tones.near, armSide('near'), [upperArm, FOREARM, shoulderCap], context, sideArmPainter(muscles), trunk.chestFront)
  const farLeg = leg(body.hip, body.far, tones.far, legSide('far'), [THIGH, SHIN], 'right')
  const nearLeg = leg(body.hip, body.near, tones.near, legSide('near'), [THIGH, SHIN], 'right', sideLegPainter(muscles))
  const head = sideHead(body, chest, tones.head)
  // The near arm is closer to the viewer than the head, so wherever the two overlap the whole arm is drawn over the head.
  const isHeadOverArm = pose.nearArm === 'under'
  const abductors = loopData(smoothLoop(SIDE_ABDUCTORS.map(([above, forward]) => add(add(body.hip, times(up, above)), times(front, forward)))))
  const gluteGap = muscles.glutes ? litGapOf(tones.trunk) : 0
  const gluteDisc = (radius: number) => circleData(gluteCenter(body, chest), radius)
  const glute = gluteGap ? outlined([gluteDisc(GLUTE_MUSCLE_RADIUS)], tones.trunk, undefined, true) + `<path d="${gluteDisc(GLUTE_MUSCLE_RADIUS - gluteGap)}" class="${muscles.glutes}"/>` : outlined([gluteDisc(GLUTE_MUSCLE_RADIUS)], tones.trunk, muscles.glutes)
  return {
    behind: farArm.arm + farLeg,
    trunk: outlined([trunk.shape], tones.trunk, undefined, /class="(?:primary|secondary)"/.test(trunk.paint)) + trunk.paint,
    front: nearLeg + filled([['abductors', abductors]], muscles) + glute,
    top: isHeadOverArm ? nearArm.arm + head : head + nearArm.arm,
    head,
    nearArm: nearArm.arm,
    farHand: farArm.hand,
    isHeadOverArm,
    grip: nearArm.grip,
  }
}

// ---------------------------------------------------------------------------------------------------
// Front view
// ---------------------------------------------------------------------------------------------------

/** The head from the front: [px across, px toward the crown], with a square jaw. */
const FRONT_HEAD: Point[] = [
  [0, 12.4],
  [6.6, 10],
  [9.6, 3],
  [9, -4.4],
  [5.6, -10.4],
  [0, -12.2],
  [-5.6, -10.4],
  [-9, -4.4],
  [-9.6, 3],
  [-6.6, 10],
]

/** Half the width of the pelvis outside the hip joint, and the default joints of a front view. */
const HIP_FLARE = 6.8
const DEFAULT_SHOULDER: Point = [15, 8]
const DEFAULT_HIP = 9

/** One side of the front-view trunk, from the neck out along the trapezius and down to the crotch. */
function frontFlank(neck: Point, shoulder: Point, hip: Point, up: Point, out: Point): Point[] {
  const pelvis = add(hip, times(out, HIP_FLARE))
  const flank = (share: number, outward: number) => add(mix(shoulder, pelvis, share), times(out, outward))
  return [
    add(add(neck, times(out, 5.6)), times(up, 8)),
    add(mix(neck, shoulder, 0.5), times(up, 6)), // trapezius
    add(add(shoulder, times(up, 5.6)), times(out, 3.4)),
    flank(0.2, 2.4), // lats, under the armpit
    flank(0.5, 0),
    flank(0.76, -0.8), // waist
    flank(1, 0),
    add(add(hip, times(out, 3)), times(up, -9.5)),
  ]
}

/**
 * The muscles of one half of the front-view trunk, as rings of [share of the half width out from the
 * middle (1 is the flank), share of the way from the shoulder line (0) down to the hip line (1)].
 * They stay a little inside the trunk's edge, so they need no clipping.
 */
const FRONT_CHEST: Point[] = [
  [0.08, 0.06],
  [0.5, 0.02],
  [0.92, 0.07],
  [0.97, 0.2],
  [0.62, 0.33],
  [0.2, 0.34],
  [0.08, 0.24],
]
/** One half of the rectus abdominis; the two halves leave a thin line down the middle. */
const FRONT_ABS: Point[] = [
  [0.05, 0.4],
  [0.26, 0.38],
  [0.47, 0.41],
  [0.5, 0.7],
  [0.4, 0.96],
  [0.05, 1.1],
  [0.05, 0.75],
]
/** The obliques: a slanted patch on the flank, high at the ribs and low toward the groin. */
const FRONT_OBLIQUES: Point[] = [
  [0.6, 0.45],
  [0.95, 0.37],
  [0.97, 0.66],
  [0.84, 0.9],
  [0.55, 1.02],
  [0.58, 0.72],
]
/** The lines across a worked rectus abdominis, as shares of the way from the shoulder line down to the hip line. */
const FRONT_ABS_LINES = [0.56, 0.72, 0.88]
/** How far out from the middle (share of the half width) those lines reach. */
const FRONT_ABS_LINE_REACH = 0.44
/** The lat shows as a wedge under the armpit. */
const FRONT_LATS: Point[] = [
  [1, 0.16],
  [1, 0.34],
  [0.94, 0.52],
  [0.78, 0.44],
  [0.76, 0.2],
]
/** The trapezius between neck and shoulder: [share of the way from neck to shoulder, px above that line]. */
const FRONT_TRAPS: Point[] = [
  [0.22, 5.4],
  [0.52, 5],
  [0.98, 4.6],
  [0.7, 0.6],
  [0.26, -1.6],
]

/** Front deltoid: the round top of the upper arm, in to a point part of the way down. */
const FRONT_SHOULDER = { edgeTo: 0.3, point: 0.54 }
/** Biceps from the front: a spindle down the middle of the upper arm. */
const FRONT_BICEPS = { from: 0.5, to: 0.98, width: 7.6 }
/** Quadriceps from the front: most of the thigh, from its outer edge across the bone. */
const FRONT_QUADRICEPS: Belly = { origin: [0.05, -1], edge: [0.14, 0.88], insertion: [0.98, 0], inset: -4.2 }
/** Adductors: the inside of the thigh, from the groin to the knee. Only the thigh machines show them, so the patch is broad: it reaches past the bone. */
const FRONT_ADDUCTORS: Belly = { origin: [0.0, 1], edge: [0.08, 0.84], insertion: [0.98, 1.6], inset: -2.6 }
/** Hip abductors: the outside of the hip and of the thigh, as broad as the adductors on the other side. A seated thigh is short on the page, so the patch runs its whole length. */
const FRONT_ABDUCTORS: Belly = { origin: [-0.14, 2.4], edge: [-0.02, 0.84], insertion: [0.98, 1.6], inset: -2.2 }
/** The calf shows on both sides of the shin bone. */
const FRONT_CALF: Belly = { origin: [0.01, 2.2], edge: [0.08, 0.5], insertion: [0.68, 1.8], inset: 2.4 }

/** The muscles of an arm seen from the front. The triceps is behind the arm and is not drawn. */
function frontArmPainter(muscles: MuscleLevels): ArmPainter {
  return (upper, fore) => ({
    upper: filled(
      [
        ['biceps', lensData(upper, FRONT_BICEPS.from, FRONT_BICEPS.to, FRONT_BICEPS.width)],
        ['shoulders', capData(upper, FRONT_SHOULDER.edgeTo, FRONT_SHOULDER.point)],
      ],
      muscles,
    ),
    fore: filled([['forearms', bellyData(fore, 1, FOREARM_HALF) + bellyData(fore, -1, FOREARM_HALF)]], muscles),
  })
}

/** The muscles of a leg seen from the front; `otherHip` tells which side of the thigh is the inside. Hamstrings and glutes are behind and are not drawn. */
function frontLegPainter(muscles: MuscleLevels, otherHip: Point): LegPainter {
  return (thigh, shin) => {
    const inner: Side = dot(normal(unit(sub(thigh.tip, thigh.root), [0, 1])), sub(otherHip, thigh.root)) >= 0 ? 1 : -1
    const outer: Side = inner === 1 ? -1 : 1
    return {
      thigh: filled(
        [
          ['quadriceps', bellyData(thigh, outer, FRONT_QUADRICEPS)],
          ['adductors', bellyData(thigh, inner, FRONT_ADDUCTORS)],
          ['abductors', bellyData(thigh, outer, FRONT_ABDUCTORS)],
        ],
        muscles,
      ),
      shin: filled([['calves', bellyData(shin, 1, FRONT_CALF) + bellyData(shin, -1, FRONT_CALF)]], muscles),
    }
  }
}

const FRONT_NECK_WIDTHS: [number, number] = [14.6, 12.4]

/** The person seen from the front, in the layers the pose is built from, back to front. */
export interface FrontBodyLayers {
  /** Legs, trunk and neck with their muscles. */
  under: string
  head: string
  /** Both arms: in a front view each of them is on the viewer's side of the head. */
  arms: string
  /** Whether the head is painted after the arms, so over them. Only when the pose asks for it. */
  isHeadOverArm: boolean
}

export function drawFrontBody(pose: Pose, muscles: MuscleLevels, tones: Tones = PLAIN_FRONT_TONES): string {
  const layers = frontBodyLayers(pose, muscles, tones)
  return layers.under + (layers.isHeadOverArm ? layers.arms + layers.head : layers.head + layers.arms)
}

export function frontBodyLayers(pose: Pose, muscles: MuscleLevels, tones: Tones = PLAIN_FRONT_TONES): FrontBodyLayers {
  const { body } = pose
  const equipment = pose.equipment ?? []
  const nearShoulder = body.near.shoulder ?? add(body.neck, DEFAULT_SHOULDER)
  const farShoulder = body.far?.shoulder ?? add(body.neck, [-DEFAULT_SHOULDER[0], DEFAULT_SHOULDER[1]])
  const nearHip = body.near.hip ?? add(body.hip, [DEFAULT_HIP, 0])
  const farHip = body.far?.hip ?? add(body.hip, [-DEFAULT_HIP, 0])
  const up = unit(sub(body.neck, mix(nearHip, farHip, 0.5)))
  const out = unit(sub(nearShoulder, farShoulder), [1, 0])
  const nearFlank = frontFlank(body.neck, nearShoulder, nearHip, up, out)
  const farFlank = frontFlank(body.neck, farShoulder, farHip, up, times(out, -1))
  const loop = smoothLoop([...nearFlank, ...farFlank.reverse()])
  const neck = taper(body.neck, body.head, ...FRONT_NECK_WIDTHS)

  // Each trunk muscle is drawn twice, once on each half of the body.
  const halves: [Point, Point, Side][] = [
    [nearShoulder, nearHip, 1],
    [farShoulder, farHip, -1],
  ]
  const shoulderMiddle = mix(nearShoulder, farShoulder, 0.5)
  const hipMiddle = mix(nearHip, farHip, 0.5)
  const halfTop = distance(nearShoulder, farShoulder) / 2
  const halfBottom = distance(nearHip, farHip) / 2 + HIP_FLARE
  const onTrunk = (ring: Point[]) => halves.map(([, , side]) => loopData(smoothLoop(ring.map(([across, down]) => add(mix(shoulderMiddle, hipMiddle, down), times(out, side * across * (halfTop + (halfBottom - halfTop) * down)))))))
  const traps = halves.map(([shoulder]) => loopData(smoothLoop(FRONT_TRAPS.map(([along, above]) => add(mix(body.neck, shoulder, along), times(up, above))))))
  const patches: MusclePatch[] = [
    ['chest', onTrunk(FRONT_CHEST).join('')],
    ['abdominals', onTrunk(FRONT_ABS).join('') + onTrunk(FRONT_OBLIQUES).join('')],
    ['lats', onTrunk(FRONT_LATS).join('')],
    ['traps', traps.join('')],
    ['neck', neckMuscle(neck)],
  ]

  const trunkPoint = (across: number, down: number) => add(mix(shoulderMiddle, hipMiddle, down), times(out, across * (halfTop + (halfBottom - halfTop) * down)))
  const absLines = muscles.abdominals ? seams(FRONT_ABS_LINES.map((down) => bentLineData(trunkPoint(-FRONT_ABS_LINE_REACH, down), trunkPoint(0, down + 0.012), trunkPoint(FRONT_ABS_LINE_REACH, down))), tones.trunk) : ''

  const context: HandContext = { equipment, floor: undefined, direction: 1, head: body.head }
  // Seated, the knees are closer to the viewer than the hips: the thighs lie over the trunk and over the shins.
  const isSeated = pose.legs === 'over'
  const nearLeg = leg(body.hip, { ...body.near, hip: nearHip }, tones.near, -1, [FRONT_THIGH, FRONT_SHIN], 'front', frontLegPainter(muscles, farHip), isSeated)
  const farLeg = leg(body.hip, { ...body.far, hip: farHip }, tones.far, 1, [FRONT_THIGH, FRONT_SHIN], 'front', frontLegPainter(muscles, nearHip), isSeated)
  const nearArm = arm(body.near, tones.near, 1, [FRONT_UPPER_ARM, FOREARM], context, frontArmPainter(muscles))
  const farArm = arm(body.far, tones.far, -1, [FRONT_UPPER_ARM, FOREARM], context, frontArmPainter(muscles))
  const headUp = unit(sub(body.head, body.neck))
  const headOut = normal(headUp)
  const face = outlined([loopData(smoothLoop(FRONT_HEAD.map(([across, above]) => add(add(body.head, times(headOut, across)), times(headUp, above)))))], tones.head)
  const trunk = outlined([loopData(loop) + partData(neck)], tones.trunk) + filled(patches, muscles) + absLines
  // Arms lifted in front of the head are closer to the viewer than the head: they are drawn over it, and the pose keeps them off its middle.
  return {
    under: isSeated ? trunk + farLeg + nearLeg : farLeg + nearLeg + trunk,
    head: face,
    arms: farArm.arm + nearArm.arm,
    isHeadOverArm: pose.nearArm === 'under',
  }
}

/** Fists of a front-view pose that close over equipment drawn over the person. */
export function frontGrips(pose: Pose, tones: Tones = PLAIN_FRONT_TONES): string {
  const context: HandContext = { equipment: pose.equipment ?? [], floor: undefined, direction: 1, head: pose.body.head }
  return arm(pose.body.near, tones.near, 1, [FRONT_UPPER_ARM, FOREARM], context).grip + arm(pose.body.far, tones.far, -1, [FRONT_UPPER_ARM, FOREARM], context).grip
}
