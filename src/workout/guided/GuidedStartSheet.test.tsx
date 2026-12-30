import { render, screen, waitFor, within } from '@testing-library/react'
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
const planRows = () => within(screen.getByRole('list', { name: 'Exercises in the plan' })).getAllByRole('listitem')
const rowNames = () => planRows().map((row) => within(row).getByRole('button', { name: /^Swap / }).getAttribute('aria-label')!.replace('Swap ', ''))

async function goToPlan(user: ReturnType<typeof userEvent.setup>, preset = 'Full body') {
  await user.click(await screen.findByRole('button', { name: preset }))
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

  it('should go straight on when a quick pick is tapped, and show it pressed after Back', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Push' }))
    expect(screen.getByRole('heading', { name: 'Your level' })).toBeInTheDocument()
    expect(screen.getByText('You train: Push')).toBeInTheDocument()
    await user.click(button('Back'))
    expect(button('Push')).toHaveAttribute('aria-pressed', 'true')
    expect(['Chest', 'Shoulders', 'Triceps', 'Back'].map((name) => button(name).getAttribute('aria-pressed'))).toEqual(['true', 'true', 'true', 'false'])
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
  it('should start a first-time person on Beginner, 45 min, Full gym', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Full body' }))
    expect(button(/^Beginner/)).toHaveAttribute('aria-pressed', 'true')
    expect(button('45 min')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Full gym')).toHaveAttribute('aria-pressed', 'true')
  })

  it('should describe each level in one line', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Full body' }))
    expect(button(/^Intermediate/)).toHaveTextContent('You train most weeks and know the main lifts')
  })

  it('should remember level, time and equipment for next time', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Full body' }))
    await user.click(button(/^Advanced/))
    await user.click(button('60 min'))
    await user.click(button('Dumbbells'))
    await waitFor(async () => expect(await loadGuidedFit(db)).toEqual({ level: 'advanced', minutes: 60, equipment: 'dumbbells' }))
  })

  it('should show last time’s choices as chosen', async () => {
    await saveGuidedFit(db, { level: 'intermediate', minutes: 30, equipment: 'bodyweight' })
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Full body' }))
    await waitFor(() => expect(button(/^Intermediate/)).toHaveAttribute('aria-pressed', 'true'))
    expect(button('30 min')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Bodyweight')).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('step 3, the plan', () => {
  it('should list the workout with sets, reps and the muscle, and how long it takes', async () => {
    const user = renderSheet()
    await goToPlan(user)
    expect(screen.getByRole('heading', { name: 'Full body' })).toBeInTheDocument()
    expect(screen.getByText(/^5 exercises · about \d+ min$/)).toBeInTheDocument()
    expect(planRows()).toHaveLength(5)
    expect(planRows()[0]).toHaveTextContent(/3 × \d+ to \d+ · Legs/)
    expect(screen.getByText(/Start light and learn the movement first\./)).toBeInTheDocument()
  })

  it('should leave the beginner line out for other levels', async () => {
    await saveGuidedFit(db, { level: 'advanced', minutes: 45, equipment: 'gym' })
    const user = renderSheet()
    await goToPlan(user)
    expect(screen.queryByText(/Start light/)).not.toBeInTheDocument()
  })

  it('should swap a row for another exercise for the same muscle in one tap', async () => {
    const user = renderSheet()
    await goToPlan(user, 'Push')
    const before = rowNames()
    await user.click(button(`Swap ${before[0]}`))
    const after = rowNames()
    expect(after[0]).not.toBe(before[0])
    expect(after.slice(1)).toEqual(before.slice(1))
    expect(planRows()[0]).toHaveTextContent('Chest')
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

  it('should shuffle to another plan', async () => {
    const user = renderSheet()
    await goToPlan(user, 'Upper body')
    const before = rowNames()
    await user.click(button('Shuffle'))
    expect(rowNames()).not.toEqual(before)
    expect(rowNames()).toHaveLength(before.length)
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

  it('should take four taps from the open flow to a started workout with a quick pick and the defaults', async () => {
    const user = renderSheet()
    await user.click(await screen.findByRole('button', { name: 'Full body' }))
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
    const [template] = await db.templates.toArray()
    expect([template.name, template.isDefault, template.exercises.length]).toEqual(['Monday legs', false, 5])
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
    await user.click(await screen.findByRole('button', { name: 'Full body' }))
    await waitFor(() => expect(button('Show my plan')).toBeEnabled())
    await user.click(button('Show my plan'))
    expect(screen.getByText('No exercise fits these choices. Try other equipment.')).toBeInTheDocument()
    expect(button('Start workout')).toBeDisabled()
    await user.click(button('Change level or equipment'))
    expect(screen.getByRole('heading', { name: 'Your level' })).toBeInTheDocument()
  })

  it('should say why a plan is short when little fits the equipment', async () => {
    await saveGuidedFit(db, { level: 'beginner', minutes: 45, equipment: 'bodyweight' })
    const user = renderSheet()
    await goToPlan(user, 'Pull')
    expect(screen.getByText('Only a few exercises fit this equipment, so the plan is short.')).toBeInTheDocument()
    expect(button('Change level or equipment')).toBeInTheDocument()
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
    await user.click(await screen.findByRole('button', { name: 'Upper body' }))
    expect(screen.getByRole('heading', { name: 'Your level' })).toHaveFocus()
    expect(screen.getByText('Step 2 of 3. Your level')).toHaveAttribute('aria-live', 'polite')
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
    expect(screen.getByText('You train: Lower body')).toBeInTheDocument()
  })
})
