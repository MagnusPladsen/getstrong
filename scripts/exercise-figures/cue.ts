/**
 * The cue that picks out what moves in a figure: which parts of the person, which pieces of equipment,
 * and how strong the cue has to be. A forearm or a foot is a few px wide in the small preview, so the
 * less of the person moves, the stronger the cue is drawn.
 */

import { movingSegments, type Segment } from './moving'
import type { Equipment, Figure, Limbs, Pose } from './figure'

/**
 * How strong the cue is drawn. `broad`: a large part of the person moves (a squat, a deadlift).
 * `small`: an arm or a lower leg. `spot`: a forearm, a foot or a wrist, which also gets a soft halo.
 */
export type CueLevel = 'broad' | 'small' | 'spot'
export const CUE_LEVELS: CueLevel[] = ['broad', 'small', 'spot']

/** How the equipment is drawn: `plain` when nothing is picked out, else `move` for what travels and `still` for what stays. */
export type GearTone = 'plain' | 'move' | 'still'

/** The cue of one pose of a figure. */
export interface PoseCue {
  /** The parts of the person that move. Empty: nothing is picked out and the whole figure keeps the plain look. */
  segments: ReadonlySet<Segment>
  level: CueLevel
  /** The places in the pose's `equipment` list of the pieces that move. */
  equipment: ReadonlySet<number>
}

/** The cue of a figure: the same parts and the same strength in both poses. */
export interface Cue {
  segments: ReadonlySet<Segment>
  level: CueLevel
  /** The share of the person that moves, 0–1 (see `movingShare`). */
  share: number
  poses: [PoseCue, PoseCue]
}

/** Rough area (px²) of each part of the person as drawn, for telling a small moving part from a large one. */
const PART_AREA = { head: 450, trunk: 1700, 'upper arm': 360, forearm: 340, thigh: 740, shin: 400, foot: 150 } as const
/** A far-side limb in a side view is mostly hidden behind the body: it counts for this share of its area. */
const FAR_WEIGHT = 0.35
/** Below this share of the person the cue is `spot`: one forearm pair in a curl, the feet in a calf raise. */
export const SPOT_SHARE = 0.13
/** Below this share the cue is `small`: the arms in a press or a raise. */
export const SMALL_SHARE = 0.27

const hasArm = (limbs?: Limbs) => limbs?.shoulder !== undefined && limbs.elbow !== undefined && limbs.hand !== undefined
const hasLeg = (limbs?: Limbs) => limbs?.knee !== undefined && limbs.ankle !== undefined

/** The area of every part of the person that is drawn in the pose, far-side limbs weighted down in a side view. */
function partAreas(pose: Pose): Map<Segment, number> {
  const areas = new Map<Segment, number>([
    ['head', PART_AREA.head],
    ['trunk', PART_AREA.trunk],
  ])
  for (const side of ['near', 'far'] as const) {
    const limbs = pose.body[side]
    const weight = side === 'far' && pose.view !== 'front' ? FAR_WEIGHT : 1
    if (hasArm(limbs)) for (const part of ['upper arm', 'forearm'] as const) areas.set(`${side} ${part}`, PART_AREA[part] * weight)
    if (hasLeg(limbs)) for (const part of ['thigh', 'shin', 'foot'] as const) areas.set(`${side} ${part}`, PART_AREA[part] * weight)
  }
  return areas
}

/** The share (0–1) of the person that the moving parts make up. */
export function movingShare(segments: ReadonlySet<Segment>, pose: Pose): number {
  let [moving, all] = [0, 0]
  for (const [segment, area] of partAreas(pose)) {
    all += area
    if (segments.has(segment)) moving += area
  }
  return moving / all
}

/** The cue level for a share of the person that moves: the smaller the share, the stronger the cue. */
export function levelOf(share: number): CueLevel {
  return share < SPOT_SHARE ? 'spot' : share < SMALL_SHARE ? 'small' : 'broad'
}

const isCueMark = (item: Equipment) => item.type === 'motion' || item.type === 'path' || (item.type === 'plate' && item.ghost === true)
/** An item without the layer it is drawn in: a dumbbell that only changes layer has not moved. */
const placeOf = (item: Equipment) => JSON.stringify({ ...item, layer: undefined })

/**
 * The places in `pose.equipment` of the pieces that move: every piece that is not at the very same
 * place in the other pose. A bench, a rack or a pull-up bar is written the same in both poses; a
 * barbell, a handle or a machine lever is not. Arrows and the dashed start plate are cues themselves.
 */
export function movingEquipment(pose: Pose, other: Pose): Set<number> {
  const stays = new Set((other.equipment ?? []).filter((item) => !isCueMark(item)).map(placeOf))
  const moving = new Set<number>()
  ;(pose.equipment ?? []).forEach((item, index) => {
    if (!isCueMark(item) && !stays.has(placeOf(item))) moving.add(index)
  })
  return moving
}

/** The cue of a figure. With no moving part there is none: `segments` is empty and no equipment is picked out either. */
export function cueOf(figure: Figure): Cue {
  const segments = movingSegments(figure)
  const [start, end] = figure.poses
  const share = segments.size === 0 ? 0 : (movingShare(segments, start) + movingShare(segments, end)) / 2
  const level = figure.cue ?? levelOf(share)
  const none = new Set<number>()
  const poseCue = (pose: Pose, other: Pose): PoseCue => ({ segments, level, equipment: segments.size === 0 ? none : movingEquipment(pose, other) })
  return { segments, level, share, poses: [poseCue(start, end), poseCue(end, start)] }
}

/** The tone of the equipment item at `index` of a pose's list. */
export function gearToneOf(cue: PoseCue | undefined, index: number): GearTone {
  if (!cue || cue.segments.size === 0) return 'plain'
  return cue.equipment.has(index) ? 'move' : 'still'
}
