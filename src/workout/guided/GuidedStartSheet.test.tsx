import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ConfirmHost } from '@/components/ConfirmHost'
import { ToastHost } from '@/components/ToastHost'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import seed from '@/exercises/exercise-seed.json'
import { GuidedStartSheet } from './GuidedStartSheet'
import { loadGuidedFit, saveGuidedFit } from './guided-settings'

const onClose = vi.fn()
const onStarted = vi.fn()

beforeEach(async () => {
  onClose.mockReset()
  onStarted.mockReset()
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear(), db.templates.clear(), db.exercises.clear(), db.settings.clear()])
  await db.exercises.bulkAdd(seed as Exercise[])
})

function renderSheet() {
  render(
    <MemoryRouter>
      <GuidedStartSheet onClose={onClose} onStarted={onStarted} />
      <ConfirmHost />
      <ToastHost />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const planSummary = () => document.querySelector('[data-plan-summary]')
const planRows = () => within(screen.getByRole('list', { name: 'Exercises in the plan' })).getAllByRole('listitem')
const rowNames = () => planRows().map((row) => within(row).getByRole('button', { name: /^Swap / }).getAttribute('aria-label')!.replace('Swap ', ''))

/** Picks a quick pick and goes on to step 2. */
async function goToFit(user: ReturnType<typeof userEvent.setup>, preset = 'Full body') {
  await user.click(await screen.findByRole('button', { name: preset }))
  await user.click(button('Next'))
}

async function goToPlan(user: ReturnType<typeof userEvent.setup>, preset = 'Full body') {
  await goToFit(user, preset)
  await waitFor(() => expect(button('Show my plan')).toBeEnabled())
  await user.click(button('Show my plan'))
  await screen.findByRole('list', { name: 'Exercises in the plan' })
}

describe('step 1, muscles', () => {
  it('should ask what to train and keep Next off until something is picked', async () => {
    renderSheet()
    expect(await screen.findByRole('heading', { name: 'What do you want to train?' })).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
    expect(button('Pick at least one muscle')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  })

  it('should mark picked muscles as pressed and light them on the body', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Chest' }))
    await user.click(button('Triceps'))
    expect(button('Chest')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Back')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('img', { name: 'Picked: chest and triceps' })).toBeInTheDocument()
    expect(button('Next')).toBeEnabled()
    await user.click(button('Chest'))
    expect(button('Chest')).toHaveAttribute('aria-pressed', 'false')
  })

  it('should stay on the muscle step when a quick pick is tapped, light its muscles and go on with Next', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Push' }))
    expect(screen.getByRole('heading', { name: 'What do you want to train?' })).toBeInTheDocument()
    expect(button('Push')).toHaveAttribute('aria-pressed', 'true')
    expect(['Chest', 'Shoulders', 'Triceps', 'Back'].map((name) => button(name).getAttribute('aria-pressed'))).toEqual(['true', 'true', 'true', 'false'])
    expect(screen.getByRole('img', { name: 'Picked: chest, shoulders and triceps' })).toBeInTheDocument()
    await user.click(button('Next'))
    expect(screen.getByRole('heading', { name: 'Level and equipment' })).toBeInTheDocument()
    expect(screen.getByText('You train: Push')).toBeInTheDocument()
  })

  it('should offer "I am not sure" first, light the whole body and clear other picks', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Chest' }))
    const unsure = button(/^I am not sure/)
    expect(unsure).toHaveTextContent('Get an easy workout for the whole body')
    expect(unsure.compareDocumentPosition(button('Full body')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await user.click(unsure)
    expect(unsure).toHaveAttribute('aria-pressed', 'true')
    expect(button('Full body')).toHaveAttribute('aria-pressed', 'false')
    expect(['Chest', 'Back', 'Legs', 'Core'].map((name) => button(name).getAttribute('aria-pressed'))).toEqual(['true', 'true', 'true', 'true'])
    await user.click(button('Back'))
    expect(unsure).toHaveAttribute('aria-pressed', 'false')
    expect(button('Chest')).toHaveAttribute('aria-pressed', 'true')
  })

  it('should take "I am not sure" back on a second tap', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: /^I am not sure/ }))
    await user.click(button(/^I am not sure/))
    expect(button('Pick at least one muscle')).toBeDisabled()
  })

  it('should pick a muscle when it is tapped on the body', async () => {
    const user = renderSheet()
    await screen.findByRole('button', { name: 'Chest' })
    const diagram = screen.getByRole('img', { name: 'No muscles picked' })
    await user.click(diagram.querySelector('[data-slug="chest"]')!)
    expect(button('Chest')).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('img', { name: 'Picked: chest' }).querySelector('[data-slug="chest"]')!)
    expect(button('Chest')).toHaveAttribute('aria-pressed', 'false')
  })

  it('should link to the Help article about how this works', async () => {
    renderSheet()
    expect(await screen.findByRole('link', { name: 'How this works' })).toHaveAttribute('href', '/articles/start-with-help')
  })

  it('should light the Full body quick pick when every muscle is picked by hand', async () => {
    const user = renderSheet()
    for (const name of ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Core']) await user.click(await screen.findByRole('button', { name }))
    expect(button('Full body')).toHaveAttribute('aria-pressed', 'true')
  })

  it('should close at once from the first step', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('step 2, level and fit', () => {
  it('should start a first-time person on Beginner, 45 min, Gym', async () => {
    const user = renderSheet()
    await goToFit(user)
    expect(button(/^Beginner/)).toHaveAttribute('aria-pressed', 'true')
    expect(button('45 min')).toHaveAttribute('aria-pressed', 'true')
    expect(button(/^Gym/)).toHaveAttribute('aria-pressed', 'true')
  })

  it('should describe each level in one line', async () => {
    const user = renderSheet()
    await goToFit(user)
    expect(button(/^Intermediate/)).toHaveTextContent('You train most weeks and know the main lifts')
  })

  it('should remember level, time and equipment for next time', async () => {
    const user = renderSheet()
    await goToFit(user)
    await user.click(button(/^Advanced/))
    await user.click(button('60 min'))
    await user.click(button('Dumbbells'))
    await user.click(button('Pull-up bar'))
    await waitFor(async () => expect(await loadGuidedFit(db)).toEqual({ level: 'advanced', minutes: 60, equipment: ['dumbbells', 'pullup-bar'] }))
  })

  it('should let a person tick several things at home, and treat Gym as everything', async () => {
    const user = renderSheet()
    await goToFit(user)
    await user.click(button('Dumbbells'))
    expect(button(/^Gym/)).toHaveAttribute('aria-pressed', 'false')
    await user.click(button('Bench'))
    await user.click(button('Resistance bands'))
    expect(['Dumbbells', 'Bench', 'Resistance bands', 'Pull-up bar'].map((name) => button(name).getAttribute('aria-pressed'))).toEqual(['true', 'true', 'true', 'false'])
    expect(screen.getByText('Bodyweight exercises are always included.')).toBeInTheDocument()
    await user.click(button(/^Gym/))
    expect(['Dumbbells', 'Bench', 'Resistance bands'].map((name) => button(name).getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false'])
    await waitFor(async () => expect((await loadGuidedFit(db)).equipment).toEqual(['gym']))
  })

  it('should read the single equipment choice an older version stored', async () => {
    await db.settings.put({ key: 'guidedStart', value: { level: 'intermediate', minutes: 30, equipment: 'dumbbells' } })
    expect(await loadGuidedFit(db)).toEqual({ level: 'intermediate', minutes: 30, equipment: ['dumbbells', 'bench'] })
    await db.settings.put({ key: 'guidedStart', value: { equipment: 'bodyweight' } })
    expect((await loadGuidedFit(db)).equipment).toEqual([])
  })

  it('should show last time’s choices as chosen', async () => {
    await saveGuidedFit(db, { level: 'intermediate', minutes: 30, equipment: ['bands'] })
    const user = renderSheet()
    await goToFit(user)
    await waitFor(() => expect(button(/^Intermediate/)).toHaveAttribute('aria-pressed', 'true'))
    expect(button('30 min')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Resistance bands')).toHaveAttribute('aria-pressed', 'true')
    expect(button(/^Gym/)).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('step 3, the plan', () => {
  it('should list the workout with sets, reps and the muscle, and how long it takes', async () => {
    const user = renderSheet()
    await goToPlan(user)
    expect(screen.getByRole('heading', { name: 'Full body' })).toBeInTheDocument()
    expect(planSummary()).toHaveTextContent(/^Recommended plan · 6 exercises · about \d+ min$/)
    expect(planRows()).toHaveLength(6)
    expect(planRows()[0]).toHaveTextContent('Treadmill Jog / RunWarm-up · 5 min easy')
    expect(planRows()[1]).toHaveTextContent(/3 × \d+ to \d+ · Legs\+ 1 warm-up set/)
    expect(screen.getByText(/Start light and learn the movement first\./)).toBeInTheDocument()
  })

  it('should leave the beginner line out for other levels', async () => {
    await saveGuidedFit(db, { level: 'advanced', minutes: 45, equipment: ['gym'] })
    const user = renderSheet()
    await goToPlan(user)
    expect(screen.queryByText(/Start light/)).not.toBeInTheDocument()
  })

  it('should swap a row for another exercise for the same muscle in one tap', async () => {
    const user = renderSheet()
    await goToPlan(user, 'Push')
    const before = rowNames()
    await user.click(button(`Swap ${before[1]}`))
    const after = rowNames()
    expect(after[1]).not.toBe(before[1])
    expect([after[0], ...after.slice(2)]).toEqual([before[0], ...before.slice(2)])
    expect(planRows()[1]).toHaveTextContent('Chest')
  })

  it('should give a new exercise on every tap of swap', async () => {
    const user = renderSheet()
    await goToPlan(user, 'Push')
    const seen = [rowNames()[0]]
    for (let tap = 0; tap < 3; tap += 1) {
      await user.click(button(`Swap ${rowNames()[0]}`))
      seen.push(rowNames()[0])
    }
    expect(new Set(seen).size).toBe(4)
  })

  it('should give another plan that fits, and bring the recommended one back', async () => {
    const user = renderSheet()
    await goToPlan(user, 'Upper body')
    const recommended = rowNames()
    expect(screen.queryByRole('button', { name: 'Back to recommended' })).not.toBeInTheDocument()
    await user.click(button('Try another plan'))
    expect(rowNames()).not.toEqual(recommended)
    expect(rowNames()).toHaveLength(recommended.length)
    expect(planSummary()).toHaveTextContent(/^Another plan that fits/)
    await user.click(button('Back to recommended'))
    expect(rowNames()).toEqual(recommended)
    expect(planSummary()).toHaveTextContent(/^Recommended plan/)
  })

  it('should recommend the same plan on every visit with the same answers', async () => {
    const first = renderSheet()
    await goToPlan(first, 'Upper body')
    const recommended = rowNames()
    cleanup()
    const second = renderSheet()
    await goToPlan(second, 'Upper body')
    expect(rowNames()).toEqual(recommended)
  })

  it('should go back to level and equipment with the choices kept', async () => {
    await saveGuidedFit(db, { level: 'intermediate', minutes: 60, equipment: ['dumbbells', 'bench'] })
    const user = renderSheet()
    await goToPlan(user, 'Push')
    await user.click(button('Change level or equipment'))
    expect(screen.getByRole('heading', { name: 'Level and equipment' })).toBeInTheDocument()
    expect(button(/^Intermediate/)).toHaveAttribute('aria-pressed', 'true')
    expect(button('Dumbbells')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('You train: Push')).toBeInTheDocument()
  })

  it('should build the "I am not sure" plan from simple exercises for the whole body', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: /^I am not sure/ }))
    await user.click(button('Next'))
    await waitFor(() => expect(button('Show my plan')).toBeEnabled())
    await user.click(button('Show my plan'))
    expect(screen.getByRole('heading', { name: 'Full body' })).toBeInTheDocument()
    expect(rowNames()).toEqual(['Treadmill Jog / Run', 'Leg Press', 'Lat Pulldown', 'Machine Bench Press', 'Machine Shoulder (Military) Press', 'Ab Crunch Machine'])
  })

  it('should remove a row from its menu and bring it back with Undo', async () => {
    const user = renderSheet()
    await goToPlan(user)
    const before = rowNames()
    await user.click(button(`More for ${before[1]}`))
    await user.click(within(screen.getByRole('dialog', { name: before[1] })).getByRole('button', { name: 'Remove' }))
    expect(rowNames()).toEqual(before.filter((_, index) => index !== 1))
    await user.click(await screen.findByRole('button', { name: 'Undo' }))
    expect(rowNames()).toEqual(before)
  })

  it('should move a row up from its menu', async () => {
    const user = renderSheet()
    await goToPlan(user)
    const before = rowNames()
    await user.click(button(`More for ${before[1]}`))
    await user.click(within(screen.getByRole('dialog', { name: before[1] })).getByRole('button', { name: 'Move up' }))
    expect(rowNames().slice(0, 2)).toEqual([before[1], before[0]])
  })

  it('should open the how-to sheet from a row’s picture', async () => {
    const user = renderSheet()
    await goToPlan(user)
    const [first] = rowNames()
    await user.click(button(`How to do ${first}`))
    expect(await screen.findByRole('tab', { name: 'How to do it' })).toHaveAttribute('aria-selected', 'true')
  })

  it('should start the workout with the planned exercises and tell the caller', async () => {
    const user = renderSheet()
    await goToPlan(user)
    const names = rowNames()
    await user.click(button('Start workout'))
    await waitFor(() => expect(onStarted).toHaveBeenCalledTimes(1))
    const [session] = await db.sessions.toArray()
    const rows = await db.sessionExercises.where('sessionId').equals(session.id).sortBy('order')
    const exercises = await db.exercises.bulkGet(rows.map((row) => row.exerciseId))
    expect(session.name).toBe('Full body')
    expect(exercises.map((exercise) => exercise?.name)).toEqual(names)
    expect(await db.sets.where('sessionId').equals(session.id).count()).toBeGreaterThanOrEqual(10)
  })

  it('should put a general warm-up first and start the workout with it', async () => {
    const user = renderSheet()
    await goToPlan(user)
    expect(planRows()[0]).toHaveTextContent('Treadmill Jog / RunWarm-up · 5 min easy')
    await user.click(button('Start workout'))
    await waitFor(() => expect(onStarted).toHaveBeenCalledTimes(1))
    const [first] = (await db.sessionExercises.toArray()).sort((one, other) => one.order - other.order)
    const sets = await db.sets.where('sessionExerciseId').equals(first.id).toArray()
    expect(first.exerciseId).toBe('Running_Treadmill')
    expect(sets.map((set) => [set.kind, set.durationSec])).toEqual([['warmup', 300]])
  })

  it('should warm up with jumping jacks when there is no gym', async () => {
    await saveGuidedFit(db, { level: 'beginner', minutes: 30, equipment: [] })
    const user = renderSheet()
    await goToPlan(user)
    expect(planRows()[0]).toHaveTextContent('Jumping JacksWarm-up · 3 × 20 to 30')
  })

  it('should let the warm-up be swapped, replaced from the cardio list and removed like any row', async () => {
    const user = renderSheet()
    await goToPlan(user)
    await user.click(button('Swap Treadmill Jog / Run'))
    expect(planRows()[0]).toHaveTextContent('Bicycling, StationaryWarm-up · 5 min easy')

    await user.click(button('More for Bicycling, Stationary'))
    await user.click(within(screen.getByRole('dialog', { name: 'Bicycling, Stationary' })).getByRole('button', { name: 'Choose from all exercises' }))
    const picker = await screen.findByRole('dialog', { name: 'Pick a warm-up' })
    await user.click(await within(picker).findByRole('button', { name: /^Rowing, Stationary/ }))
    expect(planRows()[0]).toHaveTextContent('Rowing, StationaryWarm-up · 5 min easy')

    const count = planRows().length
    await user.click(button('More for Rowing, Stationary'))
    await user.click(within(screen.getByRole('dialog', { name: 'Rowing, Stationary' })).getByRole('button', { name: 'Remove' }))
    expect(planRows()).toHaveLength(count - 1)
    expect(screen.queryByText(/Warm-up ·/)).not.toBeInTheDocument()
  })

  it('should take four taps from the open flow to a started workout with "I am not sure" and the defaults', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: /^I am not sure/ }))
    await user.click(button('Next'))
    await waitFor(() => expect(button('Show my plan')).toBeEnabled())
    await user.click(button('Show my plan'))
    await user.click(button('Start workout'))
    await waitFor(() => expect(onStarted).toHaveBeenCalledTimes(1))
  })

  it('should save the plan as a template without starting', async () => {
    const user = renderSheet()
    await goToPlan(user, 'Lower body')
    await user.click(button('Save as template'))
    const nameField = screen.getByRole('textbox', { name: 'Template name' })
    expect(nameField).toHaveValue('Lower body')
    await user.clear(nameField)
    await user.type(nameField, 'Monday legs')
    await user.click(button('Save template'))
    expect(await screen.findByText('Saved as a template')).toBeInTheDocument()
    expect(button('View')).toBeInTheDocument()
    const [template] = await db.templates.toArray()
    expect([template.name, template.isDefault, template.exercises.length]).toEqual(['Monday legs', false, 6])
    // The warm-up is saved first, the way the built-in templates store their jog.
    expect(template.exercises[0]).toEqual({ exerciseId: 'Bicycling_Stationary', sets: 1, warmupSets: 1, durationSec: 300 })
    expect(await db.sessions.count()).toBe(0)
    expect(screen.getByRole('list', { name: 'Exercises in the plan' })).toBeInTheDocument()
  })

  it('should refuse to start while another workout is open', async () => {
    const user = renderSheet()
    await goToPlan(user)
    await db.sessions.add({ id: 'open', name: 'Running', startedAt: Date.now(), comment: '' })
    await user.click(button('Start workout'))
    expect(await screen.findByText('Finish or discard the workout in progress first.')).toBeInTheDocument()
    expect(onStarted).not.toHaveBeenCalled()
    expect(await db.sessions.count()).toBe(1)
  })

  it('should say so and lead back when no exercise fits', async () => {
    await db.exercises.clear()
    const user = renderSheet()
    await goToFit(user)
    await waitFor(() => expect(button('Show my plan')).toBeEnabled())
    await user.click(button('Show my plan'))
    expect(screen.getByText('No exercise fits these choices. Try other equipment.')).toBeInTheDocument()
    expect(button('Start workout')).toBeDisabled()
    await user.click(button('Change level or equipment'))
    expect(screen.getByRole('heading', { name: 'Level and equipment' })).toBeInTheDocument()
  })

  it('should say why a plan is short when little fits the equipment', async () => {
    await saveGuidedFit(db, { level: 'beginner', minutes: 45, equipment: [] })
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Core' }))
    await user.click(button('Next'))
    await waitFor(() => expect(button('Show my plan')).toBeEnabled())
    await user.click(button('Show my plan'))
    expect(screen.getByText('Only a few exercises fit this equipment, so the plan is short.')).toBeInTheDocument()
    expect(button('Change level or equipment')).toBeInTheDocument()
  })

  it('should say which muscle nothing fits, with bodyweight only', async () => {
    await saveGuidedFit(db, { level: 'beginner', minutes: 45, equipment: [] })
    const user = renderSheet()
    await goToPlan(user, 'Pull')
    expect(screen.getByText('With no equipment, back and biceps get little or no work. A pull-up bar or a resistance band lets you train them properly.')).toBeInTheDocument()
    expect(screen.queryByText(/Nothing fits/)).not.toBeInTheDocument()
    expect(planRows().length).toBeGreaterThanOrEqual(3)
  })

  it('should ask before closing a plan, and start nothing', async () => {
    const user = renderSheet()
    await goToPlan(user)
    await user.click(button('Close'))
    const confirm = await screen.findByRole('alertdialog', { name: 'Close without starting?' })
    await user.click(within(confirm).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
    expect(await db.sessions.count()).toBe(0)
  })
})

describe('getting around', () => {
  it('should move the cursor to each step’s heading and announce the step', async () => {
    const user = renderSheet()
    await goToFit(user, 'Upper body')
    expect(screen.getByRole('heading', { name: 'Level and equipment' })).toHaveFocus()
    expect(screen.getByText('Step 2 of 3. Level and equipment')).toHaveAttribute('aria-live', 'polite')
    await user.click(button('Back'))
    expect(screen.getByRole('heading', { name: 'What do you want to train?' })).toHaveFocus()
  })

  it('should work with the keyboard alone', async () => {
    const user = renderSheet()
    ;(await screen.findByRole('button', { name: 'Legs' })).focus()
    await user.keyboard('{Enter}')
    expect(button('Legs')).toHaveAttribute('aria-pressed', 'true')
    button('Next').focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(button('Show my plan')).toBeEnabled())
    button('Show my plan').focus()
    await user.keyboard(' ')
    expect(screen.getByRole('heading', { name: 'Legs' })).toHaveFocus()
    button('Start workout').focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(onStarted).toHaveBeenCalledTimes(1))
  })

  it('should close with Escape on the first steps', async () => {
    const user = renderSheet()
    await screen.findByRole('heading', { name: 'What do you want to train?' })
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('should leave Escape to the sheet on top', async () => {
    const user = renderSheet()
    await goToPlan(user)
    await user.click(button('Save as template'))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('textbox', { name: 'Template name' })).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('list', { name: 'Exercises in the plan' })).toBeInTheDocument()
  })

  it('should suggest the muscles left alone the longest and pick them in one tap', async () => {
    const DAY_MS = 86_400_000
    const now = Date.now()
    const workouts: [string, number][] = [['Leg_Press', 6], ['Machine_Bench_Press', 1], ['Seated_Cable_Rows', 2]]
    for (const [exerciseId, daysAgo] of workouts) {
      const id = `s-${exerciseId}`
      await db.sessions.add({ id, name: 'Past', startedAt: now - daysAgo * DAY_MS - 3_600_000, endedAt: now - daysAgo * DAY_MS, comment: '' })
      await db.sets.add({ id: `set-${exerciseId}`, sessionId: id, sessionExerciseId: `se-${exerciseId}`, exerciseId, order: 0, done: true })
    }
    const user = renderSheet()
    const suggestion = await screen.findByRole('button', { name: /You have not trained legs for 6 days/ })
    expect(suggestion).toHaveTextContent('Train lower body')
    await user.click(suggestion)
    expect(button('Lower body')).toHaveAttribute('aria-pressed', 'true')
    await user.click(button('Next'))
    expect(screen.getByText('You train: Lower body')).toBeInTheDocument()
  })
})
