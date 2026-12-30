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

function renderPickerIn() {
  const onPick = vi.fn()
  const view = render(
    <MemoryRouter>
      <ExercisePicker onPick={onPick} onClose={() => {}} />
    </MemoryRouter>,
  )
  return { ...view, onPick }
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
    localStorage.clear()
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

  test('should never pick when the picture is tapped, and never open how-to when the rest of the row is tapped', async () => {
    const user = userEvent.setup()
    const { onPick } = renderPicker()
    const picture = await screen.findByRole('button', { name: 'How to do Goblet Squat' })
    const row = screen.getByRole('button', { name: /^Goblet Squat/ })
    const add = screen.getByRole('button', { name: 'Add Goblet Squat' })
    const star = screen.getByRole('button', { name: /favourite/i })
    for (const [first, second] of [[picture, row], [picture, add], [picture, star], [row, add], [row, star]]) {
      expect(first).not.toContainElement(second)
      expect(second).not.toContainElement(first)
    }
    await user.click(picture)
    expect(onPick).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    await user.click(row)
    expect(screen.queryByRole('dialog', { name: 'Goblet Squat' })).not.toBeInTheDocument()
    expect(onPick).toHaveBeenCalledTimes(1)
  })

  test('should add from the plus at the end of the row, like a tap on the row', async () => {
    const user = userEvent.setup()
    const { onPick } = renderPicker()
    await user.click(await screen.findByRole('button', { name: 'Add Goblet Squat' }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'goblet-squat' }))
    expect(screen.queryByRole('dialog', { name: 'Goblet Squat' })).not.toBeInTheDocument()
  })

  test('should name the button at the end of the row after what a pick does when replacing', async () => {
    render(
      <MemoryRouter>
        <ExercisePicker onPick={() => {}} onClose={() => {}} pickAction="replace" />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('button', { name: 'Replace with Goblet Squat' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add Goblet Squat' })).not.toBeInTheDocument()
  })

  test('should show a plain picture inside the row, with no how-to button, when there is nothing to show', async () => {
    const user = userEvent.setup()
    await db.exercises.add({ ...gobletSquat, id: 'my-sled', name: 'Sled Drag', instructions: [], isCustom: true })
    const { onPick, container } = renderPickerIn()
    const row = await screen.findByRole('button', { name: /^Sled Drag/ })
    expect(screen.queryByRole('button', { name: 'How to do Sled Drag' })).not.toBeInTheDocument()
    expect(row.closest('li')?.querySelector('[data-how-to]')).not.toBeInTheDocument()
    expect(container.querySelectorAll('[data-how-to]')).toHaveLength(1)
    await user.click(row)
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'my-sled' }))
  })

  test('should say once that a picture opens how-to, until it is dismissed', async () => {
    const user = userEvent.setup()
    const { unmount } = renderPickerIn()
    await screen.findByRole('button', { name: /^Goblet Squat/ })
    await user.click(screen.getByRole('button', { name: 'Tap a picture to see how it is done. Hide this tip' }))
    expect(screen.queryByRole('button', { name: /Tap a picture/ })).not.toBeInTheDocument()
    expect(localStorage.getItem('gs-picture-how-to-seen')).toBe('1')
    unmount()
    renderPickerIn()
    await screen.findByRole('button', { name: /^Goblet Squat/ })
    expect(screen.queryByRole('button', { name: /Tap a picture/ })).not.toBeInTheDocument()
  })

  test('should drop the hint once a picture has been tapped', async () => {
    const user = userEvent.setup()
    renderPickerIn()
    await user.click(await screen.findByRole('button', { name: 'How to do Goblet Squat' }))
    expect(screen.queryByRole('button', { name: /Tap a picture/ })).not.toBeInTheDocument()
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

describe('suggested exercises', () => {
  const legPress: Exercise = { ...gobletSquat, id: 'leg-press', name: 'Leg Press', equipment: 'machine' }
  const legCurl: Exercise = { ...gobletSquat, id: 'leg-curl', name: 'Leg Curl', equipment: 'machine', primaryMuscles: ['hamstrings'], secondaryMuscles: [] }
  const benchPress: Exercise = { ...gobletSquat, id: 'bench', name: 'Bench Press', group: 'chest', equipment: 'barbell', primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'shoulders'] }

  beforeEach(async () => {
    stubPointer(false)
    await Promise.all([db.exercises.clear(), db.sessions.clear(), db.sessionExercises.clear(), db.settings.clear()])
    await db.exercises.bulkAdd([gobletSquat, legPress, legCurl, benchPress])
    for (const [index, id] of ['one', 'two'].entries()) {
      await db.sessions.add({ id, name: 'Leg day', startedAt: 1000 + index, endedAt: 2000 + index, comment: '' })
      await db.sessionExercises.bulkAdd([gobletSquat, legCurl].map((exercise, order) => ({ id: `${id}-${order}`, sessionId: id, exerciseId: exercise.id, order, note: '' })))
    }
  })

  function renderSuggesting(suggest: Parameters<typeof ExercisePicker>[0]['suggest'], props: Partial<Parameters<typeof ExercisePicker>[0]> = {}) {
    const onPick = vi.fn()
    render(
      <MemoryRouter>
        <ExercisePicker onPick={onPick} onClose={() => {}} suggest={suggest} {...props} />
      </MemoryRouter>,
    )
    return { onPick }
  }

  test('should offer what the person usually does with the exercise that is there, before the list', async () => {
    renderSuggesting({ kind: 'workout', exerciseIds: ['goblet-squat'] })
    const section = await screen.findByRole('region', { name: 'Suggested' })
    expect(within(section).getByRole('heading', { name: 'Suggested' })).toBeInTheDocument()
    const first = within(section).getAllByRole('button', { name: /\. / })[0]
    expect(first).toHaveAccessibleName('Leg Curl. Often after Goblet Squat')
    const listRow = screen.getAllByRole('button', { name: /^Leg Press/ }).at(-1)!
    expect(section.compareDocumentPosition(listRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  test('should not offer an exercise that is already there', async () => {
    renderSuggesting({ kind: 'workout', exerciseIds: ['goblet-squat'] })
    const section = await screen.findByRole('region', { name: 'Suggested' })
    expect(within(section).queryByRole('button', { name: /^Goblet Squat\./ })).not.toBeInTheDocument()
  })

  test('should pick a suggestion like a row in the list', async () => {
    const user = userEvent.setup()
    const { onPick } = renderSuggesting({ kind: 'workout', exerciseIds: ['goblet-squat'] })
    await user.click(await screen.findByRole('button', { name: 'Leg Curl. Often after Goblet Squat' }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'leg-curl' }))
  })

  test('should show how to do a suggestion without picking it', async () => {
    const user = userEvent.setup()
    const { onPick } = renderSuggesting({ kind: 'workout', exerciseIds: ['goblet-squat'] })
    const section = await screen.findByRole('region', { name: 'Suggested' })
    await user.click(within(section).getByRole('button', { name: 'How to do Leg Curl' }))
    expect(screen.getByRole('dialog', { name: 'Leg Curl' })).toBeInTheDocument()
    expect(onPick).not.toHaveBeenCalled()
  })

  test('should hide the suggestions while searching and bring them back after', async () => {
    const user = userEvent.setup()
    renderSuggesting({ kind: 'workout', exerciseIds: ['goblet-squat'] })
    await screen.findByRole('region', { name: 'Suggested' })
    const search = screen.getByRole('searchbox', { name: 'Search exercises' })
    await user.type(search, 'leg')
    expect(screen.queryByRole('region', { name: 'Suggested' })).not.toBeInTheDocument()
    await user.clear(search)
    expect(await screen.findByRole('region', { name: 'Suggested' })).toBeInTheDocument()
  })

  test('should hide the suggestions when a muscle group is chosen', async () => {
    const user = userEvent.setup()
    renderSuggesting({ kind: 'workout', exerciseIds: ['goblet-squat'] })
    await screen.findByRole('region', { name: 'Suggested' })
    await user.click(screen.getByRole('button', { name: 'Chest' }))
    expect(screen.queryByRole('region', { name: 'Suggested' })).not.toBeInTheDocument()
  })

  test('should say what is missing from a template in template words', async () => {
    renderSuggesting({ kind: 'template', exerciseIds: ['bench'], name: 'Mixed' })
    const section = await screen.findByRole('region', { name: 'Suggested' })
    expect(within(section).getAllByRole('button').map((button) => button.getAttribute('aria-label')).join(' | ')).toMatch(/not in this template yet|a common choice|You do this often/)
  })

  test('should offer alternatives under their own heading when replacing, with the group filter left on', async () => {
    renderSuggesting({ kind: 'replace', replaceExerciseId: 'goblet-squat', exerciseIds: ['goblet-squat'] }, { initialGroup: 'legs', excludeExerciseId: 'goblet-squat' })
    const section = await screen.findByRole('region', { name: 'Similar exercises' })
    const names = within(section).getAllByRole('button').map((button) => button.getAttribute('aria-label'))
    expect(names).toContain('Leg Press. Same muscles · Legs')
    expect(names.join(' ')).not.toMatch(/Bench Press|Goblet Squat\./)
  })

  test('should show no section when the picker is opened without a purpose', async () => {
    renderPicker()
    expect(await screen.findByRole('button', { name: /^Leg Press/ })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Suggested' })).not.toBeInTheDocument()
  })

  test('should still show the list when the suggestions cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const read = vi.spyOn(db.sessionExercises, 'toArray').mockRejectedValueOnce(new Error('broken'))
    renderSuggesting({ kind: 'workout', exerciseIds: ['goblet-squat'] })
    expect(await screen.findByRole('button', { name: /^Leg Press/ })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Suggested' })).not.toBeInTheDocument()
    read.mockRestore()
    error.mockRestore()
  })
})
