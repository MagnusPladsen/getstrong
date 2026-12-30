import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { setFigurePreviewHidden } from '@/exercises/figure-preview-setting'
import RestTimerProvider from '@/rest-timer/RestTimerProvider'
import ActiveSessionPage from './ActiveSessionPage'
import { addExerciseToSession, startSession } from './session-repo'

/** A seeded exercise that has a drawn figure. */
const squat: Exercise = {
  id: 'Barbell_Squat', name: 'Barbell Squat', group: 'legs', equipment: 'barbell', primaryMuscles: ['quadriceps'], secondaryMuscles: [],
  instructions: ['Stand tall.'], setType: 'weight_reps', isCustom: false, archived: false,
}
const curl: Exercise = { ...squat, id: 'my-curl', name: 'My Curl', isCustom: true, equipment: 'dumbbell' }

beforeEach(async () => {
  localStorage.clear()
  setFigurePreviewHidden(false)
  await Promise.all([db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear(), db.exercises.clear(), db.templates.clear()])
  await db.exercises.bulkAdd([squat, curl])
  const session = await startSession(db, {})
  await addExerciseToSession(db, session.id, squat.id, { sets: 1, warmupSets: 0 })
  await addExerciseToSession(db, session.id, curl.id, { sets: 1, warmupSets: 0 })
})

function renderWorkout() {
  return render(
    <MemoryRouter>
      <RestTimerProvider>
        <ActiveSessionPage />
      </RestTimerProvider>
    </MemoryRouter>,
  )
}

const HINT = /Tap How to do it to see the movement and the muscles it works/

test('"How to do it" is the first chip on the card, and the picture and name open the same sheet', async () => {
  const user = userEvent.setup()
  const { container } = renderWorkout()
  const card = await screen.findByRole('region', { name: 'Barbell Squat' })
  const howTo = within(card).getByRole('button', { name: 'How to do Barbell Squat' })
  expect(howTo).toHaveTextContent('How to do it')
  const isBefore = (other: HTMLElement) => Boolean(howTo.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
  expect(isBefore(within(card).getByRole('combobox', { name: /rest/i }))).toBe(true)
  expect(isBefore(within(card).getByRole('button', { name: /Plates/i }))).toBe(true)
  expect(isBefore(within(card).getByRole('button', { name: 'Muscles worked by Barbell Squat' }))).toBe(true)

  await user.click(container.querySelector('[data-how-to-header]') as HTMLElement)
  const sheet = await screen.findByRole('dialog', { name: 'Barbell Squat' })
  expect(within(sheet).getByRole('tab', { name: 'How to do it' })).toHaveAttribute('aria-selected', 'true')
})

test('the hint shows under the first exercise only and goes away once the sheet has been opened', async () => {
  const user = userEvent.setup()
  renderWorkout()
  expect(await screen.findAllByRole('button', { name: HINT })).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'How to do Barbell Squat' }))
  await screen.findByRole('dialog', { name: 'Barbell Squat' })
  await waitFor(() => expect(screen.queryByRole('button', { name: HINT })).not.toBeInTheDocument())
  expect(localStorage.getItem('gs-how-to-seen')).toBe('1')
})

test('a tap on the hint hides it for good', async () => {
  const user = userEvent.setup()
  const { unmount } = renderWorkout()
  await user.click(await screen.findByRole('button', { name: HINT }))
  expect(screen.queryByRole('button', { name: HINT })).not.toBeInTheDocument()
  unmount()
  renderWorkout()
  await screen.findByRole('region', { name: 'Barbell Squat' })
  expect(screen.queryByRole('button', { name: HINT })).not.toBeInTheDocument()
})

test('the exercise you are on shows its drawing, which can be hidden and brought back from the menu', async () => {
  const user = userEvent.setup()
  const { container } = renderWorkout()
  const card = await screen.findByRole('region', { name: 'Barbell Squat' })
  await waitFor(() => expect(container.querySelectorAll('[data-figure-preview]')).toHaveLength(1))
  expect(card.querySelector('[data-figure-preview]')).toBeInTheDocument()

  await user.click(within(card).getByRole('button', { name: 'Hide the drawing of Barbell Squat' }))
  expect(container.querySelector('[data-figure-preview]')).not.toBeInTheDocument()
  expect(localStorage.getItem('gs-figure-preview-hidden')).toBe('1')

  await user.click(within(card).getByRole('button', { name: 'Barbell Squat options' }))
  await user.click(await screen.findByRole('menuitem', { name: 'Show the drawing' }).catch(() => screen.findByRole('button', { name: 'Show the drawing' })))
  await waitFor(() => expect(container.querySelector('[data-figure-preview]')).toBeInTheDocument())
})

test('an exercise without a drawing shows no preview and no menu entry for it', async () => {
  const user = userEvent.setup()
  await db.sets.toCollection().modify((set) => {
    if (set.exerciseId === squat.id) set.done = true
  })
  const { container } = renderWorkout()
  const card = await screen.findByRole('region', { name: 'My Curl' })
  expect(container.querySelector('[data-figure-preview]')).not.toBeInTheDocument()
  await user.click(within(card).getByRole('button', { name: 'My Curl options' }))
  await screen.findByText('Remove exercise').catch(() => undefined)
  expect(screen.queryByText('Show the drawing')).not.toBeInTheDocument()
  expect(screen.queryByText('Hide the drawing')).not.toBeInTheDocument()
})
