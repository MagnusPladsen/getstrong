import { readFileSync } from 'node:fs'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '@/App'
import { db } from '@/db/db'
import type { Exercise, TemplateExercise } from '@/db/types'
import { addExerciseToSession, finishSession, getSessionDetail, startSession, toggleSetDone, updateSet } from '@/session/session-repo'

function exercise(id: string, name: string): Exercise {
  return {
    id,
    name,
    group: 'chest',
    equipment: 'barbell',
    primaryMuscles: ['chest'],
    secondaryMuscles: [],
    instructions: [],
    setType: 'weight_reps',
    isCustom: false,
    archived: false,
  }
}

async function seedTemplate(exercises: TemplateExercise[], isDefault = false): Promise<string> {
  await db.templates.add({ id: 'push', name: 'Push Day', isDefault, archived: false, exercises, updatedAt: 1 })
  return 'push'
}

/** Starts a workout (from a template when given), adds `extra` exercises, ticks every set and finishes it. */
async function finishWorkout(opts: { templateId?: string; extra?: [string, number][] } = {}): Promise<string> {
  const session = await startSession(db, { templateId: opts.templateId })
  for (const [exerciseId, sets] of opts.extra ?? []) await addExerciseToSession(db, session.id, exerciseId, { sets, warmupSets: 0 })
  const detail = await getSessionDetail(db, session.id)
  for (const set of detail.exercises.flatMap((entry) => entry.sets)) {
    await updateSet(db, set.id, { weightKg: 50, reps: 8 })
    await toggleSetDone(db, set.id)
  }
  await finishSession(db, session.id)
  return session.id
}

function renderFinish(sessionId: string) {
  return render(
    <MemoryRouter initialEntries={[`/done/${sessionId}`]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await Promise.all([
    db.exercises.clear(),
    db.sessions.clear(),
    db.sessionExercises.clear(),
    db.sets.clear(),
    db.settings.clear(),
    db.templates.clear(),
  ])
  await db.exercises.bulkAdd([exercise('bench', 'Bench Press'), exercise('fly', 'Cable Fly')])
})

test('should offer to save a workout that was not started from a template, above Done', async () => {
  const sessionId = await finishWorkout({ extra: [['bench', 3], ['fly', 2]] })
  renderFinish(sessionId)

  const offer = await screen.findByRole('button', { name: 'Save as template' })
  expect(offer).toHaveAccessibleDescription('Do this workout again with one tap.')
  const done = screen.getByRole('link', { name: 'Done' })
  expect(offer.compareDocumentPosition(done) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(done).toHaveAttribute('href', `/history/${sessionId}`)
})

test('should save the workout as a template, stay on the page and switch to a quiet saved state', async () => {
  const user = userEvent.setup()
  const sessionId = await finishWorkout({ extra: [['bench', 3], ['fly', 2]] })
  renderFinish(sessionId)

  await user.click(await screen.findByRole('button', { name: 'Save as template' }))
  const sheet = await screen.findByRole('dialog', { name: 'Save as template' })
  expect(within(sheet).getByRole('textbox', { name: 'Template name' })).toHaveValue('Workout')
  expect(sheet).toHaveTextContent('2 exercises · 5 sets')
  await user.click(within(sheet).getByRole('button', { name: 'Save template' }))

  expect(await screen.findByText('Saved to your templates')).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Workout done!' })).toBeInTheDocument()
  expect(await screen.findByText('Saved to templates')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Save as template' })).not.toBeInTheDocument()
  const [template] = await db.templates.toArray()
  expect(template.exercises).toEqual([
    { exerciseId: 'bench', sets: 3 },
    { exerciseId: 'fly', sets: 2 },
  ])
  expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', `/templates/${template.id}`)

  await user.click(screen.getByRole('button', { name: 'View' }))
  expect(await screen.findByRole('textbox', { name: 'Template name' })).toHaveValue('Workout')
})

test('should show the workout as saved when a template of yours already plans it', async () => {
  const sessionId = await finishWorkout({ extra: [['bench', 3]] })
  await db.templates.add({ id: 'mine', name: 'Chest', isDefault: false, archived: false, exercises: [{ exerciseId: 'bench', sets: 3 }], updatedAt: 1 })
  renderFinish(sessionId)

  expect(await screen.findByText('Saved to templates')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/templates/mine')
  expect(screen.queryByRole('button', { name: 'Save as template' })).not.toBeInTheDocument()
})

test('should offer nothing when the workout still matches its template', async () => {
  const templateId = await seedTemplate([{ exerciseId: 'bench', sets: 3 }])
  renderFinish(await finishWorkout({ templateId }))

  expect(await screen.findByRole('link', { name: 'Done' })).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('region', { name: 'XP earned' })).toBeInTheDocument())
  expect(screen.queryByRole('button', { name: /template/i })).not.toBeInTheDocument()
})

test('should update the template to match a changed workout and put it back on Undo', async () => {
  const user = userEvent.setup()
  const templateId = await seedTemplate([{ exerciseId: 'bench', sets: 3 }])
  renderFinish(await finishWorkout({ templateId, extra: [['fly', 2]] }))

  const offer = await screen.findByRole('region', { name: 'Keep these changes?' })
  expect(offer).toHaveTextContent('You did 2 exercises · 5 sets. “Push Day” has 1 exercise · 3 sets.')
  expect(within(offer).getByRole('button', { name: 'Save as new template' })).toBeInTheDocument()
  await user.click(within(offer).getByRole('button', { name: 'Update template' }))

  await waitFor(async () =>
    expect((await db.templates.get(templateId))?.exercises).toEqual([
      { exerciseId: 'bench', sets: 3 },
      { exerciseId: 'fly', sets: 2 },
    ]),
  )
  expect(await screen.findAllByText('Template updated')).toHaveLength(2)
  expect(screen.queryByRole('button', { name: 'Update template' })).not.toBeInTheDocument()

  await user.click(screen.getAllByRole('button', { name: 'Undo' })[0])
  await waitFor(async () => expect((await db.templates.get(templateId))?.exercises).toEqual([{ exerciseId: 'bench', sets: 3 }]))
  expect(await screen.findByRole('button', { name: 'Update template' })).toBeInTheDocument()
  expect(screen.queryByText('Template updated')).not.toBeInTheDocument()
})

test('should only offer a new template when a built-in template was changed', async () => {
  const user = userEvent.setup()
  const templateId = await seedTemplate([{ exerciseId: 'bench', sets: 3 }], true)
  renderFinish(await finishWorkout({ templateId, extra: [['fly', 2]] }))

  const offer = await screen.findByRole('region', { name: 'Keep these changes?' })
  expect(within(offer).queryByRole('button', { name: 'Update template' })).not.toBeInTheDocument()
  await user.click(within(offer).getByRole('button', { name: 'Save as new template' }))
  expect(await screen.findByRole('textbox', { name: 'Template name' })).toHaveValue('Push Day 2')
  await user.click(screen.getByRole('button', { name: 'Save template' }))

  expect(await screen.findByText('Saved to templates')).toBeInTheDocument()
  expect((await db.templates.toArray()).map((template) => template.name).sort()).toEqual(['Push Day', 'Push Day 2'])
  expect((await db.templates.get(templateId))?.exercises).toEqual([{ exerciseId: 'bench', sets: 3 }])
})

test('should publish the Done bar height while the page is open, so toasts rise above the bar', async () => {
  const sessionId = await finishWorkout({ extra: [['bench', 3]] })
  const { unmount } = renderFinish(sessionId)
  await screen.findByRole('link', { name: 'Done' })
  expect(document.documentElement.style.getPropertyValue('--gs-finish-bar-height')).toBe('0px')
  const toastRegion = document.querySelector('[aria-live="polite"][aria-atomic="true"]') as HTMLElement
  // The toast's distance from the bottom edge is a rule in index.css that adds this height.
  expect(toastRegion).toHaveClass('gs-toast-host')
  const css = readFileSync('src/index.css', 'utf8')
  const rules = [...css.matchAll(/\.gs-toast-host \{\s*bottom: ([^;]+);/g)].map((match) => match[1])
  expect(rules).toHaveLength(2)
  expect(rules.every((rule) => rule.includes('var(--gs-finish-bar-height, 0px)') && rule.includes('var(--gs-rest-banner-height, 0px)'))).toBe(true)
  // In a full-screen workout the rest countdown already holds the room for the home indicator: it is not added twice.
  expect(rules[0]).toContain('+ env(safe-area-inset-bottom) +')
  expect(rules[1]).toContain('max(var(--gs-rest-banner-height, 0px), env(safe-area-inset-bottom))')
  expect(rules[1]).not.toContain('+ env(safe-area-inset-bottom)')
  unmount()
  expect(document.documentElement.style.getPropertyValue('--gs-finish-bar-height')).toBe('')
})
