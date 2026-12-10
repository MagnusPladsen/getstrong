import { ACHIEVEMENTS } from '@/xp/achievements'
import { levelCost } from '@/xp/levels'
import type { AchievementState, WorkoutXp, XpProfile } from '@/xp/xp-engine'
import { buildMilestones, describeMilestone, MILESTONE_COUNT, parseMilestones } from './milestones'

const DAY = 86_400_000

function workout(startedAt: number, xpBefore: number, xp: number, recordCount = 0): WorkoutXp {
  return { startedAt, xpBefore, xp, records: Array.from({ length: recordCount }) } as unknown as WorkoutXp
}

function profile(workouts: WorkoutXp[], achievements: Partial<AchievementState>[] = []): XpProfile {
  return { workouts, achievements } as unknown as XpProfile
}

describe('buildMilestones', () => {
  it('should record a level-up on the workout that crossed the level line', () => {
    const toLevel2 = levelCost(1)
    const milestones = buildMilestones(profile([workout(DAY, 0, 10), workout(2 * DAY, 10, toLevel2)]))
    expect(milestones).toEqual([{ kind: 'level', level: 2, at: 2 * DAY }])
  })

  it('should list record workouts and earned achievements, newest first', () => {
    const achievement = ACHIEVEMENTS[0]
    const milestones = buildMilestones(
      profile([workout(DAY, 0, 1, 2)], [{ achievement, isEarned: true, earnedAt: 3 * DAY }, { achievement, isEarned: false }]),
    )
    expect(milestones).toEqual([
      { kind: 'achievement', achievementId: achievement.id, at: 3 * DAY },
      { kind: 'records', count: 2, at: DAY },
    ])
  })

  it('should keep only the latest few', () => {
    const workouts = Array.from({ length: 10 }, (_, index) => workout(index * DAY, 0, 1, 1))
    const milestones = buildMilestones(profile(workouts))
    expect(milestones).toHaveLength(MILESTONE_COUNT)
    expect(milestones[0].at).toBe(9 * DAY)
  })
})

describe('parseMilestones', () => {
  it('should drop malformed and unknown milestones', () => {
    const parsed = parseMilestones([
      { kind: 'level', level: 5, at: DAY },
      { kind: 'level', level: -1, at: DAY },
      { kind: 'achievement', achievementId: 'not-real', at: DAY },
      { kind: 'records', count: 1 },
      'nonsense',
    ])
    expect(parsed).toEqual([{ kind: 'level', level: 5, at: DAY }])
  })

  it('should read snapshots published before milestones existed', () => {
    expect(parseMilestones(undefined)).toEqual([])
  })
})

describe('describeMilestone', () => {
  it('should describe each kind in plain words', () => {
    expect(describeMilestone({ kind: 'level', level: 7, at: 0 })).toBe('Reached level 7')
    expect(describeMilestone({ kind: 'records', count: 1, at: 0 })).toBe('Set 1 personal record')
    expect(describeMilestone({ kind: 'achievement', achievementId: ACHIEVEMENTS[0].id, at: 0 })).toBe(`Earned ${ACHIEVEMENTS[0].name}`)
  })
})
