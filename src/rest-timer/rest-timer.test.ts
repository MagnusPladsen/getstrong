import { adjustRest, isFinished, remainingSec, startRest } from './rest-timer'

const START = 1_000_000

test('remainingSec after 30 s of a 90 s rest is 60', () => {
  const state = startRest(90, START)
  expect(remainingSec(state, START + 30_000)).toBe(60)
})

test('remainingSec rounds up partial seconds and never goes below zero', () => {
  const state = startRest(90, START)
  expect(remainingSec(state, START + 89_500)).toBe(1)
  expect(remainingSec(state, START + 200_000)).toBe(0)
})

test('adjustRest +15 leaves 75 s remaining and updates the duration', () => {
  const adjusted = adjustRest(startRest(90, START), 15, START + 30_000)
  expect(remainingSec(adjusted, START + 30_000)).toBe(75)
  expect(adjusted.durationSec).toBe(105)
})

test('adjustRest -15 past zero clamps to now', () => {
  const adjusted = adjustRest(startRest(90, START), -15, START + 85_000)
  expect(remainingSec(adjusted, START + 85_000)).toBe(0)
  expect(adjusted.endsAt).toBe(START + 85_000)
  expect(adjusted.durationSec).toBe(85)
})

test('isFinished is true from endsAt onwards', () => {
  const state = startRest(90, START)
  expect(isFinished(state, START + 89_999)).toBe(false)
  expect(isFinished(state, START + 90_000)).toBe(true)
})
