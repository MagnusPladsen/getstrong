import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SetEntry, SetType } from '@/db/types'
import SetRow from './SetRow'

const baseSet: SetEntry = {
  id: 'set-1',
  sessionId: 'session',
  sessionExerciseId: 'session-exercise',
  exerciseId: 'exercise',
  order: 0,
  done: false,
}

function renderRow(setType: SetType, set: Partial<SetEntry> = {}, handlers: Partial<Parameters<typeof SetRow>[0]> = {}) {
  return render(
    <div role="table">
      <div role="rowgroup">
        <SetRow
          set={{ ...baseSet, ...set }}
          setType={setType}
          unit="kg"
          onSave={() => {}}
          onToggleDone={() => {}}
          onMove={() => {}}
          onRemove={() => {}}
          badge="1"
          onKindChange={() => {}}
          {...handlers}
        />
      </div>
    </div>,
  )
}

function inputNames(): string[] {
  return screen.getAllByRole('textbox').map((input) => input.getAttribute('aria-label') ?? '')
}

test.each<[SetType, string[]]>([
  ['weight_reps', ['Set 1 kg', 'Set 1 Reps']],
  ['bodyweight_reps', ['Set 1 +kg', 'Set 1 Reps']],
  ['time', ['Set 1 Time']],
  ['distance_time', ['Set 1 km', 'Set 1 Time']],
  ['weight_distance', ['Set 1 kg', 'Set 1 m']],
])('SetRow shows the right inputs for %s', (setType, names) => {
  renderRow(setType)
  expect(inputNames()).toEqual(names)
})

test('inputs use a numeric keyboard', () => {
  renderRow('weight_reps')
  expect(screen.getByRole('textbox', { name: 'Set 1 kg' })).toHaveAttribute('inputmode', 'decimal')
  expect(screen.getByRole('textbox', { name: 'Set 1 Reps' })).toHaveAttribute('inputmode', 'numeric')
})

test('shows stored values converted to the display unit and the previous set', () => {
  render(
    <div role="table">
      <div role="rowgroup">
        <SetRow
          set={{ ...baseSet, weightKg: 100, reps: 5 }}
          setType="weight_reps"
          unit="lb"
          previous={{ ...baseSet, weightKg: 100, reps: 3, done: true }}
          onSave={() => {}}
          onToggleDone={() => {}}
          onMove={() => {}}
          onRemove={() => {}}
          badge="1"
          onKindChange={() => {}}
        />
      </div>
    </div>,
  )
  expect(screen.getByRole('textbox', { name: 'Set 1 lb' })).toHaveValue('220.46')
  expect(screen.getByText('220.46 × 3')).toBeInTheDocument()
})

test('Enter saves the parsed value, unparseable input resets, empty input clears', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  renderRow('time', { durationSec: 60 }, { onSave })
  const field = screen.getByRole('textbox', { name: 'Set 1 Time' })
  expect(field).toHaveValue('1:00')

  await user.clear(field)
  await user.type(field, '1:30{Enter}')
  expect(onSave).toHaveBeenLastCalledWith({ durationSec: 90 })
  expect(field).not.toHaveFocus()

  await user.clear(field)
  await user.type(field, 'abc')
  await user.tab()
  expect(onSave).toHaveBeenCalledTimes(1)
  expect(field).toHaveValue('1:00')

  await user.clear(field)
  await user.tab()
  expect(onSave).toHaveBeenLastCalledWith({ durationSec: undefined })
})

test('blurring an unchanged field does not save', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  renderRow('weight_reps', { weightKg: 80, isPrefilled: true }, { onSave })
  await user.click(screen.getByRole('textbox', { name: 'Set 1 kg' }))
  await user.tab()
  expect(onSave).not.toHaveBeenCalled()
})

test('distance is entered in km and stored in metres', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  renderRow('distance_time', {}, { onSave })
  await user.type(screen.getByRole('textbox', { name: 'Set 1 km' }), '5,2')
  await user.tab()
  expect(onSave).toHaveBeenLastCalledWith({ distanceM: 5200 })
})

test('done button reflects state and the set sheet offers move and remove', async () => {
  const user = userEvent.setup()
  const onToggleDone = vi.fn()
  const onMove = vi.fn()
  const onRemove = vi.fn()
  renderRow('weight_reps', { done: true }, { onToggleDone, onMove, onRemove })
  const doneButton = screen.getByRole('button', { name: 'Mark set 1 not done' })
  expect(doneButton).toHaveAttribute('aria-pressed', 'true')
  await user.click(doneButton)
  expect(onToggleDone).toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Set 1 options' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Set 1' })).getByRole('button', { name: 'Move down' }))
  expect(onMove).toHaveBeenCalledWith('down')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Set 1 options' }))
  await user.click(screen.getByRole('button', { name: 'Remove set' }))
  expect(onRemove).toHaveBeenCalled()
})

test('whitespace-only edits and unchanged lb entries do not save', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  renderRow('weight_reps', { weightKg: 80, isPrefilled: true }, { onSave })
  const field = screen.getByRole('textbox', { name: 'Set 1 kg' })
  await user.type(field, '  ')
  await user.tab()
  expect(onSave).not.toHaveBeenCalled()
  expect(field).toHaveValue('80  ')
})

test('lb entry that is not edited does not save', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  render(
    <div role="table">
      <div role="rowgroup">
        <SetRow
          set={{ ...baseSet, weightKg: 100 }}
          setType="weight_reps"
          unit="lb"
          onSave={onSave}
          onToggleDone={() => {}}
          onMove={() => {}}
          onRemove={() => {}}
          badge="1"
          onKindChange={() => {}}
        />
      </div>
    </div>,
  )
  await user.click(screen.getByRole('textbox', { name: 'Set 1 lb' }))
  await user.tab()
  expect(onSave).not.toHaveBeenCalled()
})

test('trailing separators are accepted and fractional reps are rejected', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  renderRow('weight_reps', { weightKg: 80, reps: 5 }, { onSave })
  const weight = screen.getByRole('textbox', { name: 'Set 1 kg' })
  await user.clear(weight)
  await user.type(weight, '82,{Enter}')
  expect(onSave).toHaveBeenLastCalledWith({ weightKg: 82 })

  const reps = screen.getByRole('textbox', { name: 'Set 1 Reps' })
  await user.clear(reps)
  await user.type(reps, '8.5{Enter}')
  expect(onSave).toHaveBeenCalledTimes(1)
  expect(reps).toHaveValue('5')
})

test('should change the set type from the sheet behind the set number', async () => {
  const user = userEvent.setup()
  const onKindChange = vi.fn()
  renderRow('weight_reps', {}, { onKindChange })
  await user.click(screen.getByRole('button', { name: 'Set 1 options' }))
  expect(screen.getByRole('button', { name: 'Normal' })).toHaveAttribute('aria-pressed', 'true')
  await user.click(screen.getByRole('button', { name: 'Warm-up' }))
  expect(onKindChange).toHaveBeenCalledWith('warmup')
})

test('should move from the weight to the reps field when Enter is pressed', async () => {
  const user = userEvent.setup()
  renderRow('weight_reps', { weightKg: 80, reps: 5 })
  await user.click(screen.getByRole('textbox', { name: 'Set 1 kg' }))
  await user.keyboard('{Enter}')
  expect(screen.getByRole('textbox', { name: 'Set 1 Reps' })).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('textbox', { name: 'Set 1 Reps' })).not.toHaveFocus()
})

test('should tick the set when Enter is pressed on the last field, after saving what was typed', async () => {
  const user = userEvent.setup()
  const calls: string[] = []
  const onSave = vi.fn(() => calls.push('save'))
  const onToggleDone = vi.fn(() => void calls.push('tick'))
  renderRow('weight_reps', { weightKg: 80, reps: 5 }, { onSave, onToggleDone })
  await user.click(screen.getByRole('textbox', { name: 'Set 1 kg' }))
  await user.keyboard('{Enter}')
  expect(onToggleDone).not.toHaveBeenCalled()
  await user.keyboard('8{Enter}')
  expect(onSave).toHaveBeenCalledWith({ reps: 58 })
  expect(calls).toEqual(['save', 'tick'])
})

test('should leave a set that is already done alone when Enter is pressed on its last field', async () => {
  const user = userEvent.setup()
  const onToggleDone = vi.fn()
  renderRow('weight_reps', { weightKg: 80, reps: 5, done: true }, { onToggleDone })
  await user.click(screen.getByRole('textbox', { name: 'Set 1 Reps' }))
  await user.keyboard('{Enter}')
  expect(onToggleDone).not.toHaveBeenCalled()
})

function swipeLeft(element: Element, distancePx: number) {
  fireEvent.pointerDown(element, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: 300, clientY: 20 })
  fireEvent.pointerMove(element, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: 300 - distancePx / 2, clientY: 21 })
  fireEvent.pointerMove(element, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: 300 - distancePx, clientY: 22 })
  fireEvent.pointerUp(element, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: 300 - distancePx, clientY: 22 })
}

test('should remove the set when the row is swiped far to the left', async () => {
  const onRemove = vi.fn()
  renderRow('weight_reps', {}, { onRemove })
  swipeLeft(screen.getByRole('row'), 200)
  await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1))
})

test('should keep the set when the swipe is short', () => {
  const onRemove = vi.fn()
  renderRow('weight_reps', {}, { onRemove })
  swipeLeft(screen.getByRole('row'), 40)
  expect(onRemove).not.toHaveBeenCalled()
})

test('should read a dot as the colon in a time, because phone number pads have no colon', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  renderRow('time', {}, { onSave })
  const field = screen.getByRole('textbox', { name: 'Set 1 Time' })
  expect(field).toHaveAttribute('placeholder', '0:00')
  await user.type(field, '1.30')
  await user.tab()
  expect(onSave).toHaveBeenCalledWith({ durationSec: 90 })
})

test('should mark the next set to do on its tick button and row', () => {
  renderRow('weight_reps', {}, { isNext: true })
  expect(screen.getByRole('button', { name: 'Mark set 1 done' })).toHaveAttribute('aria-current', 'step')
  expect(document.querySelector('[data-next-set]')).not.toBeNull()
})

test('should show last time’s distance and time on a line each', () => {
  renderRow('distance_time', {}, { previous: { ...baseSet, id: 'old', distanceM: 2100, durationSec: 600, done: true } })
  expect(screen.getByText('2.1 km')).toBeInTheDocument()
  expect(screen.getByText('10:00')).toBeInTheDocument()
})

describe('optimistic tick', () => {
  function deferred() {
    let resolve: (isSaved: boolean) => void = () => {}
    let reject: (error: Error) => void = () => {}
    const promise = new Promise<boolean>((onResolve, onReject) => {
      resolve = onResolve
      reject = onReject
    })
    return { promise, resolve, reject }
  }

  const tickButton = () => screen.getByRole('button', { name: /Mark set 1/ })

  test('shows the tick at once, before the write has finished', async () => {
    const write = deferred()
    renderRow('weight_reps', {}, { onToggleDone: () => write.promise })
    await userEvent.click(tickButton())
    expect(tickButton()).toHaveAttribute('aria-pressed', 'true')
    expect(tickButton()).toHaveAccessibleName('Mark set 1 not done')
  })

  test('goes back when the write reports a failure', async () => {
    const write = deferred()
    renderRow('weight_reps', {}, { onToggleDone: () => write.promise })
    await userEvent.click(tickButton())
    write.resolve(false)
    await waitFor(() => expect(tickButton()).toHaveAttribute('aria-pressed', 'false'))
  })

  test('goes back when the write throws', async () => {
    const write = deferred()
    renderRow('weight_reps', {}, { onToggleDone: () => write.promise })
    await userEvent.click(tickButton())
    write.reject(new Error('disk full'))
    await waitFor(() => expect(tickButton()).toHaveAttribute('aria-pressed', 'false'))
  })

  test('unticks at once and then follows the stored value', async () => {
    const onToggleDone = vi.fn(() => new Promise<boolean>(() => {}))
    const row = (done: boolean) => (
      <div role="table">
        <div role="rowgroup">
          <SetRow set={{ ...baseSet, done }} setType="weight_reps" unit="kg" badge="1" onSave={() => {}} onToggleDone={onToggleDone} onMove={() => {}} onRemove={() => {}} onKindChange={() => {}} />
        </div>
      </div>
    )
    const { rerender } = render(row(true))
    await userEvent.click(tickButton())
    expect(tickButton()).toHaveAttribute('aria-pressed', 'false')
    rerender(row(false))
    expect(tickButton()).toHaveAttribute('aria-pressed', 'false')
    // A later change from elsewhere (another tab, sync) is followed, not masked by the old tap.
    rerender(row(true))
    expect(tickButton()).toHaveAttribute('aria-pressed', 'true')
  })

  test('a ticked row stops being the next set right away', async () => {
    renderRow('weight_reps', {}, { isNext: true, onToggleDone: () => new Promise<boolean>(() => {}) })
    expect(tickButton()).toHaveAttribute('aria-current', 'step')
    await userEvent.click(tickButton())
    expect(tickButton()).not.toHaveAttribute('aria-current')
  })

  test('Enter on the last field ticks at once too', async () => {
    const onToggleDone = vi.fn(() => new Promise<boolean>(() => {}))
    renderRow('weight_reps', {}, { onToggleDone })
    await userEvent.type(screen.getByRole('textbox', { name: 'Set 1 Reps' }), '8{Enter}')
    expect(onToggleDone).toHaveBeenCalledTimes(1)
    expect(tickButton()).toHaveAttribute('aria-pressed', 'true')
  })
})

test('should let last time break before the × with the RPE column on, so it is never cut off', () => {
  renderRow('weight_reps', {}, { showRpe: true, onRpeChange: () => {}, previous: { ...baseSet, id: 'earlier', weightKg: 102.5, reps: 10, done: true } })
  const reps = screen.getByText('× 10')
  expect(reps).toHaveClass('whitespace-nowrap')
  expect(reps.parentElement).toHaveClass('flex-wrap')
  expect(reps.parentElement).toHaveTextContent('102.5× 10')
})

test('should keep last time on one line without the RPE column', () => {
  renderRow('weight_reps', {}, { previous: { ...baseSet, id: 'earlier', weightKg: 102.5, reps: 10, done: true } })
  expect(screen.getByText('102.5 × 10')).toHaveClass('whitespace-nowrap')
})
