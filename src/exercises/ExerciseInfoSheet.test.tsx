import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import { setStickyNote } from '@/session/notes-repo'
import { ExerciseInfoButtons } from './ExerciseInfoButtons'
import { ExerciseInfoSheet, type ExerciseInfoTab } from './ExerciseInfoSheet'

const benchPress: Exercise = {
  id: 'Barbell_Bench_Press_-_Medium_Grip',
  name: 'Barbell Bench Press',
  group: 'chest',
  equipment: 'barbell',
  primaryMuscles: ['chest'],
  secondaryMuscles: ['shoulders', 'triceps'],
  instructions: ['Lie back on a flat bench.', 'Lower the bar to your chest.'],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}
const sledPush: Exercise = {
  ...benchPress,
  id: 'sled-push',
  name: 'Garage Sled Push',
  group: 'legs',
  equipment: 'other',
  primaryMuscles: ['quadriceps'],
  secondaryMuscles: [],
  instructions: [],
  isCustom: true,
}

function renderSheet(exercise: Exercise, initialTab: ExerciseInfoTab, onClose = () => {}) {
  return render(
    <MemoryRouter initialEntries={['/workout']}>
      <Routes>
        <Route path="/workout" element={<ExerciseInfoSheet exercise={exercise} initialTab={initialTab} onClose={onClose} />} />
        <Route path="/exercises/:exerciseId" element={<p>Exercise page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await db.stickyNotes.clear()
})

test('should open on how to do it with the figure, the numbered steps and the advice', () => {
  renderSheet(benchPress, 'howTo')
  const sheet = screen.getByRole('dialog', { name: 'Barbell Bench Press' })
  expect(within(sheet).getByRole('tab', { name: 'How to do it' })).toHaveAttribute('aria-selected', 'true')
  expect(within(sheet).getByRole('img', { name: 'Barbell Bench Press: start and end position' })).toBeInTheDocument()
  const steps = within(within(sheet).getByRole('region', { name: 'Steps' })).getAllByRole('listitem')
  expect(steps.map((step) => step.textContent)).toEqual(['1Lie back on a flat bench.', '2Lower the bar to your chest.'])
  expect(within(sheet).getByText('Use a spotter')).toBeInTheDocument()
})

test('should open on the muscles tab when asked, with primary and secondary muscles written out', () => {
  renderSheet(benchPress, 'muscles')
  expect(screen.getByRole('tab', { name: 'Muscles' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByRole('img', { name: 'Worked muscles: chest, shoulders, triceps' })).toBeInTheDocument()
  expect(within(screen.getByRole('region', { name: 'Primary muscles' })).getByText('Chest')).toBeInTheDocument()
  expect(within(screen.getByRole('region', { name: 'Secondary muscles' })).getByText('Triceps')).toBeInTheDocument()
  expect(screen.queryByText('Lie back on a flat bench.')).not.toBeInTheDocument()
})

test('should switch between the two tabs', async () => {
  const user = userEvent.setup()
  renderSheet(benchPress, 'howTo')
  await user.click(screen.getByRole('tab', { name: 'Muscles' }))
  expect(screen.getByRole('region', { name: 'Primary muscles' })).toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: 'How to do it' }))
  expect(screen.getByText('Lie back on a flat bench.')).toBeInTheDocument()
})

test('should say where to write cues when a custom exercise has no steps', () => {
  renderSheet(sledPush, 'howTo')
  expect(screen.getByText('No steps for this exercise yet.')).toBeInTheDocument()
  expect(screen.getByText('Write your own cues in the sticky note on the exercise page.')).toBeInTheDocument()
  expect(screen.queryByRole('img', { name: /start and end position/ })).not.toBeInTheDocument()
})

test('should show the sticky note above the steps when there is one', async () => {
  await setStickyNote(db, sledPush.id, 'Stay low, short steps')
  renderSheet(sledPush, 'howTo')
  expect(await within(screen.getByRole('dialog')).findByText('Stay low, short steps')).toBeInTheDocument()
})

test('should close and open the full exercise page from the footer link', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  renderSheet(benchPress, 'howTo', onClose)
  const link = screen.getByRole('link', { name: /Open full exercise page/ })
  expect(link).toHaveAttribute('href', '/exercises/Barbell_Bench_Press_-_Medium_Grip')
  await user.click(link)
  expect(onClose).toHaveBeenCalledTimes(1)
  expect(await screen.findByText('Exercise page')).toBeInTheDocument()
})

test('should close from the Close button', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  renderSheet(benchPress, 'howTo', onClose)
  await user.click(screen.getByRole('button', { name: 'Close' }))
  expect(onClose).toHaveBeenCalledTimes(1)
})

describe('ExerciseInfoButtons', () => {
  function renderButtons(onCardClick = () => {}) {
    return render(
      <MemoryRouter>
        <div onClick={onCardClick}>
          <ExerciseInfoButtons exercise={benchPress} />
        </div>
      </MemoryRouter>,
    )
  }

  test('should name what each button opens, including the exercise', () => {
    renderButtons()
    expect(screen.getByRole('button', { name: 'How to do Barbell Bench Press' })).toHaveTextContent('How to')
    expect(screen.getByRole('button', { name: 'Muscles worked by Barbell Bench Press' })).toHaveTextContent('Muscles')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('should open the sheet on how to do it from the How to button', async () => {
    const user = userEvent.setup()
    renderButtons()
    await user.click(screen.getByRole('button', { name: 'How to do Barbell Bench Press' }))
    expect(within(screen.getByRole('dialog', { name: 'Barbell Bench Press' })).getByRole('tab', { name: 'How to do it' })).toHaveAttribute('aria-selected', 'true')
  })

  test('should open the sheet on muscles from the Muscles button and close it again', async () => {
    const user = userEvent.setup()
    renderButtons()
    await user.click(screen.getByRole('button', { name: 'Muscles worked by Barbell Bench Press' }))
    expect(screen.getByRole('tab', { name: 'Muscles' })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('should keep taps inside the sheet away from the card that holds the buttons', async () => {
    const user = userEvent.setup()
    const onCardClick = vi.fn()
    renderButtons(onCardClick)
    await user.click(screen.getByRole('button', { name: 'How to do Barbell Bench Press' }))
    onCardClick.mockClear()
    await user.click(screen.getByRole('tab', { name: 'Muscles' }))
    expect(onCardClick).not.toHaveBeenCalled()
  })
})
