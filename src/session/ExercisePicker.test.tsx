import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { db } from '@/db/db'
import type { Exercise } from '@/db/types'
import ExercisePicker from './ExercisePicker'

const gobletSquat: Exercise = {
  id: 'goblet-squat',
  name: 'Goblet Squat',
  group: 'legs',
  equipment: 'dumbbell',
  primaryMuscles: ['quadriceps'],
  secondaryMuscles: ['glutes'],
  instructions: ['Hold the dumbbell at your chest.'],
  setType: 'weight_reps',
  isCustom: false,
  archived: false,
}

function renderPicker(onPick = vi.fn(), onClose = vi.fn()) {
  render(
    <MemoryRouter>
      <ExercisePicker onPick={onPick} onClose={onClose} />
    </MemoryRouter>,
  )
  return { onPick, onClose }
}

function stubPointer(isFine: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: isFine && query === '(pointer: fine)', media: query, addEventListener: () => {}, removeEventListener: () => {} }))
}

afterEach(() => vi.unstubAllGlobals())

test('should focus the search when opened with a mouse', () => {
  stubPointer(true)
  render(<ExercisePicker onPick={() => {}} onClose={() => {}} />)
  expect(screen.getByRole('searchbox', { name: 'Search exercises' })).toHaveFocus()
})

test('should not focus the search on a touch screen, so the keyboard stays down', () => {
  stubPointer(false)
  render(<ExercisePicker onPick={() => {}} onClose={() => {}} />)
  expect(screen.getByRole('searchbox', { name: 'Search exercises' })).not.toHaveFocus()
})

describe('info button', () => {
  beforeEach(async () => {
    stubPointer(false)
    await db.exercises.clear()
    await db.exercises.add(gobletSquat)
  })

  test('should show what an exercise is without picking it', async () => {
    const user = userEvent.setup()
    const { onPick } = renderPicker()
    await user.click(await screen.findByRole('button', { name: 'About Goblet Squat' }))
    const sheet = screen.getByRole('dialog', { name: 'Goblet Squat' })
    expect(within(sheet).getByText('Hold the dumbbell at your chest.')).toBeInTheDocument()
    expect(onPick).not.toHaveBeenCalled()
  })

  test('should keep the info button outside the row button, so each has its own tap target', async () => {
    renderPicker()
    const about = await screen.findByRole('button', { name: 'About Goblet Squat' })
    const row = screen.getByRole('button', { name: /^Goblet Squat/ })
    expect(row).not.toContainElement(about)
  })

  test('should still pick the exercise when its row is tapped', async () => {
    const user = userEvent.setup()
    const { onPick } = renderPicker()
    await user.click(await screen.findByRole('button', { name: /^Goblet Squat/ }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'goblet-squat' }))
  })

  test('should close only the info sheet on Escape, then the picker on the next Escape', async () => {
    const user = userEvent.setup()
    const { onClose } = renderPicker()
    await user.click(await screen.findByRole('button', { name: 'About Goblet Squat' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Goblet Squat' })).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
