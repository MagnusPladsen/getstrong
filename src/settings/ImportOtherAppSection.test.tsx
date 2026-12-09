import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '@/db/db'
import ImportOtherAppSection from './ImportOtherAppSection'

const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2024-01-15 08:30:00,Push,1h,Bench Press (Barbell),1,100,5,0,0,,Felt good,
2024-01-15 08:30:00,Push,1h,Zercher Carry,1,60,0,0,30,,Felt good,
`

beforeEach(async () => {
  await Promise.all([db.exercises.clear(), db.sessions.clear(), db.sessionExercises.clear(), db.sets.clear()])
  await db.exercises.add({
    id: 'bench',
    name: 'Barbell Bench Press',
    group: 'chest',
    equipment: 'barbell',
    primaryMuscles: [],
    secondaryMuscles: [],
    instructions: [],
    setType: 'weight_reps',
    isCustom: false,
    archived: false,
  })
})

async function chooseFile(contents = STRONG) {
  const user = userEvent.setup()
  render(<ImportOtherAppSection actionButtonClass="" />)
  await user.upload(screen.getByLabelText('Choose Strong CSV'), new File([contents], 'strong.csv', { type: 'text/csv' }))
  return user
}

describe('ImportOtherAppSection', () => {
  it('should show what the file holds before importing anything', async () => {
    await chooseFile()
    const dialog = await screen.findByRole('dialog', { name: 'Import from Strong' })
    expect(within(dialog).getByText('1 workout in this file: 1 new, 0 already here.')).toBeInTheDocument()
    expect(await db.sessions.count()).toBe(0)
  })

  it('should show the automatic match for each exercise and let the person change it', async () => {
    const user = await chooseFile()
    const bench = await screen.findByRole('combobox', { name: 'Bench Press (Barbell)' })
    expect(bench).toHaveValue('bench')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Zercher Carry' }), 'bench')
    await user.click(screen.getByRole('button', { name: 'Import' }))
    await screen.findByRole('heading', { name: 'Import complete' })
    expect(await db.sets.where('exerciseId').equals('bench').count()).toBe(2)
  })

  it('should keep Import disabled until every unmatched exercise has a choice', async () => {
    await chooseFile()
    expect(await screen.findByRole('button', { name: 'Import' })).toBeDisabled()
  })

  it('should report what was imported when it finishes', async () => {
    const user = await chooseFile()
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Zercher Carry' }), 'new')
    await user.click(screen.getByRole('button', { name: 'Import' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import complete' })
    expect(within(dialog).getByText('1 workout added')).toBeInTheDocument()
    expect(within(dialog).getByText('1 new exercise created')).toBeInTheDocument()
  })

  it('should import nothing new when new workouts are unticked', async () => {
    const user = await chooseFile()
    await user.click(await screen.findByRole('checkbox', { name: /New workouts/ }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Zercher Carry' }), 'new')
    await user.click(screen.getByRole('button', { name: 'Import' }))
    await screen.findByRole('dialog', { name: 'Import complete' })
    expect(await db.sessions.count()).toBe(0)
  })

  it('should explain a failed import in the dialog', async () => {
    await chooseFile('not,a,strong,file\n1,2,3,4\n')
    const dialog = await screen.findByRole('dialog', { name: 'Import failed' })
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })
})
