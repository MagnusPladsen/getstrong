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
    await user.click(await screen.findByRole('button', { name: 'How to do Goblet Squat' }))
    const sheet = screen.getByRole('dialog', { name: 'Goblet Squat' })
    expect(within(sheet).getByText('Hold the dumbbell at your chest.')).toBeInTheDocument()
    expect(onPick).not.toHaveBeenCalled()
  })

  test('should keep the info button outside the row button, so each has its own tap target', async () => {
    renderPicker()
    const about = await screen.findByRole('button', { name: 'How to do Goblet Squat' })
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
    await user.click(await screen.findByRole('button', { name: 'How to do Goblet Squat' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Goblet Squat' })).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('replacing an exercise', () => {
  beforeEach(async () => {
    stubPointer(false)
    await db.exercises.clear()
    await db.exercises.bulkAdd([gobletSquat, { ...gobletSquat, id: 'leg-press', name: 'Leg Press' }])
  })

  test('should not offer the exercise that is being replaced', async () => {
    render(
      <MemoryRouter>
        <ExercisePicker onPick={() => {}} onClose={() => {}} initialGroup="legs" excludeExerciseId="goblet-squat" />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('button', { name: /^Leg Press/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Goblet Squat/ })).not.toBeInTheDocument()
  })

  test('should scroll the preselected muscle group chip into view when it opens', () => {
    const offsetLeft = vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      return this.getAttribute('aria-pressed') === 'true' ? 900 : 0
    })
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
    render(
      <MemoryRouter>
        <ExercisePicker onPick={() => {}} onClose={() => {}} initialGroup="legs" />
      </MemoryRouter>,
    )
    const chip = screen.getByRole('button', { name: 'Legs', pressed: true })
    expect(chip.parentElement?.scrollLeft).toBe(884)
    offsetLeft.mockRestore()
    vi.restoreAllMocks()
  })
})

describe('search that finds nothing', () => {
  beforeEach(async () => {
    stubPointer(false)
    await db.exercises.clear()
    await db.exercises.add(gobletSquat)
  })

  test('should find an exercise despite a typo', async () => {
    const user = userEvent.setup()
    renderPicker()
    await user.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'goblt sqat')
    expect(await screen.findByText('Goblet Squat')).toBeInTheDocument()
  })

  test('should offer to clear the search and bring the list back', async () => {
    const user = userEvent.setup()
    renderPicker()
    await user.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'zzzz')
    expect(await screen.findByText('No exercise matches “zzzz”.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }))
    expect(await screen.findByText('Goblet Squat')).toBeInTheDocument()
  })

  test('should offer the same search over every muscle group when the preselected group has no match', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <ExercisePicker onPick={() => {}} onClose={() => {}} initialGroup="chest" />
      </MemoryRouter>,
    )
    await user.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'goblet')
    expect(await screen.findByText('No exercise matches “goblet”.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Search all muscle groups' }))
    expect(await screen.findByText('Goblet Squat')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search exercises' })).toHaveValue('goblet')
  })

  test('should create the missing exercise inside the picker and pick it', async () => {
    const user = userEvent.setup()
    const { onPick, onClose } = renderPicker()
    await user.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'Sled drag')
    await user.click(await screen.findByRole('button', { name: 'Create “Sled drag”' }))
    expect(screen.getByRole('heading', { name: 'New exercise' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Sled drag')

    await user.click(screen.getByRole('button', { name: 'Create and add' }))
    await vi.waitFor(() => expect(onPick).toHaveBeenCalledTimes(1))
    expect(onPick.mock.calls[0][0]).toMatchObject({ name: 'Sled drag', isCustom: true })
    expect((await db.exercises.toArray()).map((exercise) => exercise.name)).toContain('Sled drag')
    expect(onClose).not.toHaveBeenCalled()
  })

  test('should go back to the search without creating anything', async () => {
    const user = userEvent.setup()
    const { onPick } = renderPicker()
    await user.type(screen.getByRole('searchbox', { name: 'Search exercises' }), 'Sled drag')
    await user.click(await screen.findByRole('button', { name: 'Create “Sled drag”' }))
    await user.click(screen.getByRole('button', { name: 'Back to search' }))
    expect(screen.getByRole('searchbox', { name: 'Search exercises' })).toHaveValue('Sled drag')
    expect(onPick).not.toHaveBeenCalled()
    expect(await db.exercises.count()).toBe(1)
  })
})
