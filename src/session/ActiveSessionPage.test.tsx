import { render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { answerConfirm } from '@/test/confirm-dialog'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { playRestAlert, unlockRestAudio } from '@/rest-timer/rest-alert'
import RestTimerProvider from '@/rest-timer/RestTimerProvider'
import { claimRestFinish, useRestTimer } from '@/rest-timer/use-rest-timer'
import { setSetting } from '@/settings/settings-repo'
import { ToastHost } from '@/components/ToastHost'
import ActiveSessionPage from './ActiveSessionPage'
import { addExerciseToSession, addSet, startSession, toggleSetDone } from './session-repo'
import { GENERAL_WARMUP_SECONDS } from './warmup-length'
import { WARMUP_SECONDS } from '@/workout/guided/warmup'

vi.mock('./session-repo', async (importOriginal) => {
  const original = await importOriginal<typeof import('./session-repo')>()
  return { ...original, toggleSetDone: vi.fn(original.toggleSetDone) }
})

const bench: Exercise = {
  id: 'bench',
  name: 'Bench Press',
  group: 'chest',
  equipment: 'barbell',
  primaryMuscles: ['chest'],
  secondaryMuscles: ['triceps'],
  instructions: [],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}

vi.mock('@/rest-timer/rest-alert', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/rest-timer/rest-alert')>()),
  playRestAlert: vi.fn(),
  unlockRestAudio: vi.fn(),
}))

beforeEach(async () => {
  await Promise.all([
    db.exercises.clear(),
    db.templates.clear(),
    db.sessions.clear(),
    db.sessionExercises.clear(),
    db.sets.clear(),
    db.stickyNotes.clear(),
    db.settings.clear(),
  ])
  await db.exercises.add(bench)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(playRestAlert).mockClear()
  vi.mocked(unlockRestAudio).mockClear()
})

function renderWorkout() {
  return render(
    <MemoryRouter initialEntries={['/workout']}>
      <App />
    </MemoryRouter>,
  )
}

async function startWithBench() {
  const session = await startSession(db, {})
  const sessionExercise = await addExerciseToSession(db, session.id, bench.id, { sets: 1, warmupSets: 0 })
  return { session, sessionExercise }
}

test('Workout tab starts an empty workout', async () => {
  const user = userEvent.setup()
  await db.templates.add({ id: 'push', name: 'Push Day', isDefault: true, archived: false, exercises: [], updatedAt: 1 })
  renderWorkout()
  expect(await screen.findByRole('button', { name: 'From a template' })).toHaveTextContent('1 template')

  await user.click(screen.getByRole('button', { name: 'Empty workout' }))
  expect(await screen.findByRole('heading', { name: 'How do you want to warm up?' })).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(0)
  await user.click(screen.getByRole('button', { name: 'Skip warm-up' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(1)
})

test('should add a 5 minute jog to an empty workout when that warm-up is chosen, the same length as a Start with help plan', async () => {
  const user = userEvent.setup()
  await db.exercises.add({ ...bench, id: 'Running_Treadmill', name: 'Treadmill Jog / Run', group: 'cardio', setType: 'distance_time' })
  renderWorkout()
  await user.click(await screen.findByRole('button', { name: 'Empty workout' }))
  await user.click(await screen.findByRole('button', { name: /^5 min jog/ }))
  expect(await screen.findByRole('region', { name: 'Treadmill Jog / Run' })).toBeInTheDocument()
  const jogSet = (await db.sets.toArray()).find((set) => set.exerciseId === 'Running_Treadmill')
  expect([jogSet?.kind, jogSet?.durationSec]).toEqual(['warmup', GENERAL_WARMUP_SECONDS])
  expect(GENERAL_WARMUP_SECONDS).toBe(WARMUP_SECONDS)
})

test('should start a template at once, without the warm-up question, even when it has no warm-up', async () => {
  const user = userEvent.setup()
  await db.templates.add({ id: 'push', name: 'Push Day', isDefault: false, archived: false, exercises: [{ exerciseId: bench.id, sets: 2, warmupSets: 1 }], updatedAt: 1 })
  renderWorkout()
  await user.click(await screen.findByRole('button', { name: 'From a template' }))
  const drawer = await screen.findByRole('dialog', { name: 'From a template' })
  await user.click(within(drawer).getByRole('button', { name: 'Start Push Day' }))
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'How do you want to warm up?' })).not.toBeInTheDocument()
  expect((await db.sessionExercises.toArray()).map((row) => row.exerciseId)).toEqual([bench.id])
})

test('should not start a rest after the warm-up jog, but should after a warm-up set of a lift', async () => {
  const user = userEvent.setup()
  await db.exercises.add({ ...bench, id: 'Running_Treadmill', name: 'Treadmill Jog / Run', group: 'cardio', setType: 'distance_time' })
  await db.templates.add({ id: 'push', name: 'Push Day', isDefault: false, archived: false, exercises: [{ exerciseId: bench.id, sets: 2, warmupSets: 1 }], updatedAt: 1 })
  await startSession(db, { templateId: 'push', warmupExerciseId: 'Running_Treadmill' })
  renderWorkout()
  const jog = await screen.findByRole('region', { name: 'Treadmill Jog / Run' })
  await user.click(within(jog).getByRole('button', { name: 'Mark set 1 done' }))
  await waitFor(async () => expect((await db.sets.toArray()).filter((set) => set.done)).toHaveLength(1))
  expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument()
  expect(await db.settings.get('activeRest')).toBeUndefined()

  const lift = screen.getByRole('region', { name: bench.name })
  await user.click(within(lift).getByRole('button', { name: 'Mark set 1 done' }))
  expect(await screen.findByRole('region', { name: 'Rest timer' })).toBeInTheDocument()
})

test('typing 82,5 and blurring saves 82.5 kg', async () => {
  const user = userEvent.setup()
  const { sessionExercise } = await startWithBench()
  renderWorkout()
  const field = await screen.findByRole('textbox', { name: 'Set 1 kg' })
  await user.type(field, '82,5')
  await user.tab()
  await waitFor(async () => {
    const [set] = await db.sets.where('sessionExerciseId').equals(sessionExercise.id).toArray()
    expect(set.weightKg).toBe(82.5)
  })
})

test('shows the exercise card, adds a set and reports completed sets', async () => {
  const user = userEvent.setup()
  await db.stickyNotes.put({ exerciseId: bench.id, text: 'Seat on 4', updatedAt: 1 })
  const { sessionExercise } = await startWithBench()
  const onSetCompleted = vi.fn()
  render(
    <MemoryRouter>
      <RestTimerProvider>
        <ActiveSessionPage onSetCompleted={onSetCompleted} />
      </RestTimerProvider>
    </MemoryRouter>,
  )
  const card = await screen.findByRole('region', { name: 'Bench Press' })
  expect(within(card).getByText('Seat on 4')).toBeInTheDocument()

  await user.click(within(card).getByRole('button', { name: 'Add set' }))
  expect(await within(card).findByRole('textbox', { name: 'Set 2 kg' })).toBeInTheDocument()
  expect(within(card).getByRole('textbox', { name: 'Set 1 kg' })).toHaveAccessibleDescription('Bench Press sets')

  await user.type(within(card).getByRole('textbox', { name: 'Set 1 kg' }), '100')
  await user.type(within(card).getByRole('textbox', { name: 'Set 1 Reps' }), '5')
  await user.tab()
  await user.click(within(card).getByRole('button', { name: 'Mark set 1 done' }))
  await waitFor(() => expect(onSetCompleted).toHaveBeenCalledTimes(1))
  expect(onSetCompleted.mock.calls[0][0]).toMatchObject({ sessionExerciseId: sessionExercise.id, done: true })
  expect(await screen.findByText('1 of 2 sets')).toBeInTheDocument()

  await user.click(within(card).getByRole('button', { name: 'Mark set 1 not done' }))
  await within(card).findByRole('button', { name: 'Mark set 1 done' })
  expect(onSetCompleted).toHaveBeenCalledTimes(1)
})

test('saves the exercise note and the workout comment on blur', async () => {
  const user = userEvent.setup()
  const { session, sessionExercise } = await startWithBench()
  renderWorkout()
  await user.click(await screen.findByRole('button', { name: 'Bench Press options' }))
  await user.click(screen.getByRole('menuitem', { name: 'Add note' }))
  expect(screen.getByRole('textbox', { name: 'Bench Press note' })).toHaveFocus()
  await user.type(screen.getByRole('textbox', { name: 'Bench Press note' }), 'Felt heavy')
  await user.type(screen.getByRole('textbox', { name: 'Workout comment' }), 'Good day')
  await user.tab()
  await waitFor(async () => {
    expect((await db.sessionExercises.get(sessionExercise.id))?.note).toBe('Felt heavy')
    expect((await db.sessions.get(session.id))?.comment).toBe('Good day')
  })
})

test('finish removes untouched rows and navigates to the finish screen', async () => {
  const user = userEvent.setup()
  const { session, sessionExercise } = await startWithBench()
  await addSet(db, sessionExercise.id)
  renderWorkout()
  await user.type(await screen.findByRole('textbox', { name: 'Set 1 kg' }), '60')
  await user.type(screen.getByRole('textbox', { name: 'Set 1 Reps' }), '8')
  await user.click(screen.getByRole('button', { name: 'Mark set 1 done' }))
  await screen.findByRole('button', { name: 'Mark set 1 not done' })
  // The tick shows before it is stored; the header's set count follows the stored value.
  await screen.findByText('1 of 2 sets')

  await user.click(screen.getByRole('button', { name: 'Finish' }))
  expect(await answerConfirm(user, 'confirm')).toBe('Finish workout? 1 unticked set will be removed.')
  expect(await screen.findByRole('heading', { name: 'Workout done!' })).toBeInTheDocument()
  const sets = await db.sets.where('sessionId').equals(session.id).toArray()
  expect(sets).toHaveLength(1)
  expect(sets[0]).toMatchObject({ weightKg: 60, reps: 8, done: true })
  expect((await db.sessions.get(session.id))?.endedAt).toBeDefined()
})

test('should show what has been lifted so far next to the set count, once a set is ticked', async () => {
  const user = userEvent.setup()
  await startWithBench()
  renderWorkout()
  await user.type(await screen.findByRole('textbox', { name: 'Set 1 kg' }), '60')
  // The minimised bar under the open drawer carries the same count, so look in the workout itself.
  expect(within(screen.getByRole('main')).getByText('0 of 1 set')).toBeInTheDocument()
  expect(screen.queryByText(/lifted so far/)).not.toBeInTheDocument()

  await user.type(screen.getByRole('textbox', { name: 'Set 1 Reps' }), '8{Enter}')
  expect(await screen.findByRole('button', { name: 'Mark set 1 not done' })).toBeInTheDocument()
  expect(await screen.findByText(/480 kg lifted so far/)).toBeInTheDocument()
  expect((await db.sets.toArray())[0]).toMatchObject({ weightKg: 60, reps: 8, done: true })
})

test('discard asks first and returns to the start screen', async () => {
  const user = userEvent.setup()
  await startWithBench()
  renderWorkout()
  await user.click(await screen.findByRole('button', { name: 'Discard workout' }))
  await answerConfirm(user, 'cancel')
  expect(await db.sessions.count()).toBe(1)

  await user.click(screen.getByRole('button', { name: 'Discard workout' }))
  expect(await answerConfirm(user, 'confirm')).toBe('Discard this workout?')
  expect(await screen.findByRole('button', { name: 'Empty workout' })).toBeInTheDocument()
  expect(await db.sessions.count()).toBe(0)
})

async function completeFirstSet() {
  const user = userEvent.setup()
  await startWithBench()
  renderWorkout()
  await user.type(await screen.findByRole('textbox', { name: 'Set 1 kg' }), '100')
  await user.type(screen.getByRole('textbox', { name: 'Set 1 Reps' }), '5')
  await user.click(screen.getByRole('button', { name: 'Mark set 1 done' }))
}

test('completing a set starts a 90 s rest by default', async () => {
  await completeFirstSet()
  const banner = await screen.findByRole('region', { name: 'Rest timer' })
  expect(within(banner).getByText(/^1:(29|30)$/)).toBeInTheDocument()
  expect((await db.settings.get('activeRest'))?.value).toMatchObject({ durationSec: 90 })
})

test('completing a set uses the restDefaultSec setting', async () => {
  await db.settings.put({ key: 'restDefaultSec', value: 120 })
  await completeFirstSet()
  const banner = await screen.findByRole('region', { name: 'Rest timer' })
  expect(within(banner).getByText(/^(1:59|2:00)$/)).toBeInTheDocument()
})

test('should use the rest chosen for the exercise when a set is completed', async () => {
  await db.settings.put({ key: 'restByExercise', value: { bench: 180 } })
  await completeFirstSet()
  await waitFor(async () => expect((await db.settings.get('activeRest'))?.value).toMatchObject({ durationSec: 180 }))
})

test('should not start a rest when the exercise has its rest turned off', async () => {
  await db.settings.put({ key: 'restByExercise', value: { bench: 0 } })
  await completeFirstSet()
  await waitFor(async () => expect((await db.sets.toArray())[0].done).toBe(true))
  expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument()
})

test('should save a rest time chosen on the exercise card', async () => {
  const user = userEvent.setup()
  await startWithBench()
  renderWorkout()
  const select = await screen.findByRole('combobox', { name: 'Rest after Bench Press' })
  expect(select).toHaveDisplayValue('Default (1:30)')
  await user.selectOptions(select, '2:00')
  await waitFor(async () => expect((await db.settings.get('restByExercise'))?.value).toEqual({ bench: 120 }))
  await user.selectOptions(select, 'Default (1:30)')
  await waitFor(async () => expect((await db.settings.get('restByExercise'))?.value).toEqual({}))
})

test('skip clears the rest', async () => {
  const user = userEvent.setup()
  await completeFirstSet()
  await user.click(await screen.findByRole('button', { name: 'Skip' }))
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument())
  expect(playRestAlert).not.toHaveBeenCalled()
})

test('a finished rest alerts once and clears the state', async () => {
  await startWithBench()
  const startedAt = Date.now()
  await db.settings.put({ key: 'activeRest', value: { startedAt, endsAt: startedAt + 600, durationSec: 1 } })
  renderWorkout()
  await screen.findByRole('region', { name: 'Rest timer' })
  await waitFor(() => expect(playRestAlert).toHaveBeenCalledTimes(1), { timeout: 3000 })
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument())
  expect((await db.settings.get('activeRest'))?.value).toBeNull()
  await new Promise((resolve) => setTimeout(resolve, 600))
  expect(playRestAlert).toHaveBeenCalledTimes(1)
})

test('a rest that ended while the page was closed is cleared silently', async () => {
  await startWithBench()
  await db.settings.put({ key: 'activeRest', value: { startedAt: 1, endsAt: 2, durationSec: 1 } })
  renderWorkout()
  await screen.findByRole('button', { name: 'Finish' })
  await waitFor(async () => expect((await db.settings.get('activeRest'))?.value).toBeNull())
  expect(playRestAlert).not.toHaveBeenCalled()
})

test('hiding the page saves a value that is still being typed', async () => {
  const user = userEvent.setup()
  const { sessionExercise } = await startWithBench()
  renderWorkout()
  await user.type(await screen.findByRole('textbox', { name: 'Set 1 kg' }), '77')
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  document.dispatchEvent(new Event('visibilitychange'))
  await waitFor(async () => {
    const [set] = await db.sets.where('sessionExerciseId').equals(sessionExercise.id).toArray()
    expect(set.weightKg).toBe(77)
  })
})

test('the done button unlocks audio synchronously, before the toggle resolves', async () => {
  const user = userEvent.setup()
  await startWithBench()
  renderWorkout()
  await screen.findByRole('textbox', { name: 'Set 1 kg' })
  vi.mocked(unlockRestAudio).mockClear()
  vi.mocked(toggleSetDone).mockReturnValueOnce(new Promise(() => undefined))
  await user.click(screen.getByRole('button', { name: 'Mark set 1 done' }))
  expect(toggleSetDone).toHaveBeenCalledTimes(1)
  const [firstUnlockOrder] = vi.mocked(unlockRestAudio).mock.invocationCallOrder
  const [toggleOrder] = vi.mocked(toggleSetDone).mock.invocationCallOrder
  expect(firstUnlockOrder).toBeLessThan(toggleOrder)
})

test('a tick shows before the write has finished, and a failed write puts it back with a toast', async () => {
  const user = userEvent.setup()
  await startWithBench()
  render(
    <MemoryRouter>
      <RestTimerProvider>
        <ActiveSessionPage />
        <ToastHost />
      </RestTimerProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('textbox', { name: 'Set 1 kg' })
  let failWrite: (error: Error) => void = () => {}
  vi.mocked(toggleSetDone).mockReturnValueOnce(new Promise((_resolve, reject) => (failWrite = reject)))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await user.click(screen.getByRole('button', { name: 'Mark set 1 done' }))
  expect(screen.getByRole('button', { name: 'Mark set 1 not done' })).toHaveAttribute('aria-pressed', 'true')

  failWrite(new Error('disk full'))
  expect(await screen.findByText('Could not save the set. Try again.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Mark set 1 done' })).toHaveAttribute('aria-pressed', 'false')
  expect((await db.sets.toArray()).every((set) => !set.done)).toBe(true)
  expect(screen.queryByRole('region', { name: 'Rest timer' })).not.toBeInTheDocument()
  vi.mocked(console.error).mockRestore()
})

test('a rest that finishes after navigating to another tab still alerts', async () => {
  const user = userEvent.setup()
  await startWithBench()
  const startedAt = Date.now()
  await db.settings.put({ key: 'activeRest', value: { startedAt, endsAt: startedAt + 800, durationSec: 1 } })
  renderWorkout()
  await screen.findByRole('region', { name: 'Rest timer' })
  // The open drawer covers the tab bar: minimise first, as a person would.
  await user.click(screen.getByRole('button', { name: 'Minimize workout' }))
  await user.click(within(await screen.findByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Exercises' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Finish' })).not.toBeInTheDocument())
  await waitFor(() => expect(playRestAlert).toHaveBeenCalledTimes(1), { timeout: 3000 })
})

test('two concurrent claims of the same finish yield one winner', async () => {
  await db.settings.put({ key: 'activeRest', value: { startedAt: 1, endsAt: 5, durationSec: 1 } })
  const results = await Promise.all([claimRestFinish(5), claimRestFinish(5)])
  expect(results.filter(Boolean)).toHaveLength(1)
})

test('finishing the workout clears an active rest', async () => {
  const user = userEvent.setup()
  await completeFirstSet()
  await screen.findByRole('region', { name: 'Rest timer' })
  await user.click(screen.getByRole('button', { name: 'Finish' }))
  await answerConfirm(user, 'confirm')
  await waitFor(async () => expect((await db.settings.get('activeRest'))?.value).toBeNull())
})

test('should not start a rest when no workout is active', async () => {
  const { result } = renderHook(() => useRestTimer())
  result.current.start()
  await db.settings.get('activeRest')
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect((await db.settings.get('activeRest'))?.value ?? null).toBeNull()
})

test('finish confirm names how many unticked sets will be removed', async () => {
  const user = userEvent.setup()
  const { sessionExercise } = await startWithBench()
  renderWorkout()
  await screen.findByRole('textbox', { name: 'Set 1 kg' })
  await user.click(screen.getByRole('button', { name: 'Finish' }))
  expect(await answerConfirm(user, 'cancel')).toBe('Finish workout? 1 unticked set will be removed.')

  await addSet(db, sessionExercise.id)
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Set 2 kg' })).toBeInTheDocument())
  await user.click(screen.getByRole('button', { name: 'Finish' }))
  expect(await answerConfirm(user, 'cancel')).toBe('Finish workout? 2 unticked sets will be removed.')
})

test('should swap the exercise when another is picked from Replace exercise', async () => {
  const dumbbell: Exercise = { ...bench, id: 'dumbbell-press', name: 'Dumbbell Press', equipment: 'dumbbell' }
  await db.exercises.add(dumbbell)
  const { sessionExercise } = await startWithBench()
  await toggleSetDone(db, (await db.sets.where('sessionExerciseId').equals(sessionExercise.id).first())!.id)
  renderWorkout()
  const user = userEvent.setup()

  await user.click(await screen.findByRole('button', { name: 'Bench Press options' }))
  await user.click(screen.getByRole('menuitem', { name: 'Replace exercise' }))
  expect(await answerConfirm(user, 'confirm')).toBe('Replace Bench Press?')
  const picker = await screen.findByRole('dialog', { name: 'Replace Bench Press' })
  await user.click((await within(picker).findAllByRole('button', { name: /^Dumbbell Press/ })).at(0)!)

  expect(await screen.findByRole('region', { name: 'Dumbbell Press' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Bench Press' })).not.toBeInTheDocument()
})

test('should suggest what the person usually does with the exercises in the workout, and add it with one tap', async () => {
  const fly: Exercise = { ...bench, id: 'fly', name: 'Cable Fly', equipment: 'cable', secondaryMuscles: [] }
  await db.exercises.add(fly)
  for (const [index, id] of ['first', 'second'].entries()) {
    await db.sessions.add({ id, name: 'Chest', startedAt: 1000 + index, endedAt: 2000 + index, comment: '' })
    await db.sessionExercises.bulkAdd([bench, fly].map((exercise, order) => ({ id: `${id}-${order}`, sessionId: id, exerciseId: exercise.id, order, note: '' })))
  }
  const { session } = await startWithBench()
  renderWorkout()
  const user = userEvent.setup()

  await user.click(await screen.findByRole('button', { name: 'Add exercise' }))
  const suggested = await screen.findByRole('region', { name: 'Suggested' })
  await user.click(within(suggested).getByRole('button', { name: 'Cable Fly. Often after Bench Press' }))

  expect(await screen.findByRole('region', { name: 'Cable Fly' })).toBeInTheDocument()
  expect((await db.sessionExercises.where('sessionId').equals(session.id).sortBy('order')).map((row) => row.exerciseId)).toEqual(['bench', 'fly'])
})

test('should suggest similar exercises when one is replaced', async () => {
  const dumbbell: Exercise = { ...bench, id: 'dumbbell-press', name: 'Dumbbell Press', equipment: 'dumbbell' }
  const squat: Exercise = { ...bench, id: 'squat', name: 'Squat', group: 'legs', primaryMuscles: ['quadriceps'], secondaryMuscles: [] }
  await db.exercises.bulkAdd([dumbbell, squat])
  await startWithBench()
  renderWorkout()
  const user = userEvent.setup()

  await user.click(await screen.findByRole('button', { name: 'Bench Press options' }))
  await user.click(screen.getByRole('menuitem', { name: 'Replace exercise' }))
  const similar = await screen.findByRole('region', { name: 'Similar exercises' })
  expect(within(similar).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Dumbbell Press. Same muscles · Chest', 'Replace with Dumbbell Press'])
  await user.click(within(similar).getByRole('button', { name: /^Dumbbell Press\./ }))
  expect(await screen.findByRole('region', { name: 'Dumbbell Press' })).toBeInTheDocument()
})

test('should offer labelled how-to and muscles buttons on the exercise card', async () => {
  await startWithBench()
  renderWorkout()
  const card = await screen.findByRole('region', { name: 'Bench Press' })
  expect(within(card).getByRole('button', { name: /How to/ })).toBeInTheDocument()
  expect(within(card).getByRole('button', { name: /Muscles/ })).toBeInTheDocument()
})

test('should remove a set and bring it back with Undo', async () => {
  const user = userEvent.setup()
  const { sessionExercise } = await startWithBench()
  await addSet(db, sessionExercise.id)
  renderWorkout()
  await user.click(await screen.findByRole('button', { name: 'Set 2 options' }))
  await user.click(screen.getByRole('button', { name: 'Remove set' }))
  expect(await screen.findByText('Set removed')).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Set 2 kg' })).not.toBeInTheDocument())
  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(await screen.findByRole('textbox', { name: 'Set 2 kg' })).toBeInTheDocument()
})

test('should show how many sets are done and offer Finish at the bottom too', async () => {
  const user = userEvent.setup()
  await startWithBench()
  renderWorkout()
  expect(await screen.findByRole('progressbar', { name: 'Sets done' })).toHaveAttribute('aria-valuenow', '0')
  expect(await screen.findByRole('button', { name: 'Finish workout' })).toBeInTheDocument()
  await user.type(screen.getByRole('textbox', { name: 'Set 1 kg' }), '60')
  await user.type(screen.getByRole('textbox', { name: 'Set 1 Reps' }), '8')
  await user.click(screen.getByRole('button', { name: 'Mark set 1 done' }))
  await waitFor(() => expect(screen.getByRole('progressbar', { name: 'Sets done' })).toHaveAttribute('aria-valuenow', '1'))
})

test('should reorder exercises from the drag list in the exercise menu', async () => {
  const user = userEvent.setup()
  const squat: Exercise = { ...bench, id: 'squat', name: 'Back Squat', group: 'legs', primaryMuscles: ['quadriceps'], secondaryMuscles: [] }
  await db.exercises.add(squat)
  const { session } = await startWithBench()
  await addExerciseToSession(db, session.id, squat.id, { sets: 1, warmupSets: 0 })
  renderWorkout()
  await user.click(await screen.findByRole('button', { name: 'Bench Press options' }))
  await user.click(screen.getByRole('menuitem', { name: 'Reorder exercises' }))
  const sheet = await screen.findByRole('dialog', { name: 'Reorder exercises' })
  within(sheet).getByRole('button', { name: 'Move Bench Press' }).focus()
  await user.keyboard('{ArrowDown}')
  await user.click(within(sheet).getByRole('button', { name: 'Done' }))
  await waitFor(() => expect(screen.getAllByRole('region').map((card) => card.getAttribute('aria-labelledby'))).toHaveLength(2))
  await waitFor(async () => {
    const rows = (await db.sessionExercises.where('sessionId').equals(session.id).sortBy('order')).map((row) => row.exerciseId)
    expect(rows).toEqual(['squat', 'bench'])
  })
})

test('should remind to drink after 15 minutes and hide the reminder when Done is tapped', async () => {
  localStorage.clear()
  const user = userEvent.setup()
  await startSession(db, { now: Date.now() - 16 * 60_000 })
  renderWorkout()
  const reminder = await screen.findByRole('status', { name: 'Water reminder' })
  await user.click(within(reminder).getByRole('button', { name: 'Done' }))
  expect(screen.queryByRole('status', { name: 'Water reminder' })).not.toBeInTheDocument()
})

test('should keep the water reminder under the toolbar, one layer below it, so it never covers the clock or Finish', async () => {
  localStorage.clear()
  await startSession(db, { now: Date.now() - 16 * 60_000 })
  renderWorkout()
  const reminder = await screen.findByRole('status', { name: 'Water reminder' })
  expect(reminder).toHaveClass('sticky', 'z-20', 'top-[calc(var(--gs-safe-top)+5rem)]')
  const toolbar = screen.getByRole('button', { name: 'Finish' }).closest('.sticky')
  expect(toolbar).toHaveClass('z-30', 'top-0')
})

test('should not remind to drink when water reminders are off in Settings', async () => {
  await setSetting(db, 'waterReminders', false)
  await startSession(db, { now: Date.now() - 16 * 60_000 })
  renderWorkout()
  await screen.findByRole('button', { name: 'Finish' })
  expect(screen.queryByRole('status', { name: 'Water reminder' })).not.toBeInTheDocument()
})

test('should keep a muted reminder hidden for the rest of the workout', async () => {
  localStorage.clear()
  const user = userEvent.setup()
  await startSession(db, { now: Date.now() - 16 * 60_000 })
  const { unmount } = renderWorkout()
  await user.click(within(await screen.findByRole('status', { name: 'Water reminder' })).getByRole('button', { name: 'Mute for this workout' }))
  unmount()
  renderWorkout()
  await screen.findByRole('button', { name: 'Finish' })
  expect(screen.queryByRole('status', { name: 'Water reminder' })).not.toBeInTheDocument()
})
