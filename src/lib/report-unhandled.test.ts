import { createUnhandledRejectionReporter, describeFailure } from './report-unhandled'

function rejection(reason: unknown): PromiseRejectionEvent {
  return { reason } as PromiseRejectionEvent
}

beforeEach(() => {
  vi.spyOn(window, 'alert').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

test('alerts once for a burst and logs every error', () => {
  let time = 1000
  const report = createUnhandledRejectionReporter(() => time)
  report(rejection(new Error('first')))
  time += 500
  report(rejection(new Error('second')))
  expect(window.alert).toHaveBeenCalledTimes(1)
  expect(window.alert).toHaveBeenCalledWith('Something went wrong and your last change may not be saved. Please try again.')
  expect(console.error).toHaveBeenCalledTimes(2)
})

test('alerts again once the throttle window has passed', () => {
  let time = 1000
  const report = createUnhandledRejectionReporter(() => time)
  report(rejection(new Error('first')))
  time += 3000
  report(rejection(new Error('second')))
  expect(window.alert).toHaveBeenCalledTimes(2)
})

test('says storage is full for a quota error', () => {
  expect(describeFailure(new DOMException('full', 'QuotaExceededError'))).toMatch(/out of storage/)
})
