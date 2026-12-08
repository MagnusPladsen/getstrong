import { decidePushAction } from './rest-push'

const NOW = 100_000
const rest = (endsAt: number) => ({ startedAt: NOW - 10_000, endsAt, durationSec: 90 })

describe('decidePushAction', () => {
  it('should schedule a newly started rest', () => {
    expect(decidePushAction(null, rest(NOW + 90_000), NOW)).toEqual({ type: 'schedule', endsAt: NOW + 90_000 })
  })

  it('should reschedule when the rest is adjusted', () => {
    expect(decidePushAction(NOW + 90_000, rest(NOW + 105_000), NOW)).toEqual({ type: 'schedule', endsAt: NOW + 105_000 })
  })

  it('should do nothing when the end time is unchanged', () => {
    expect(decidePushAction(NOW + 90_000, rest(NOW + 90_000), NOW)).toEqual({ type: 'none' })
  })

  it('should cancel when the rest is skipped early', () => {
    expect(decidePushAction(NOW + 60_000, null, NOW)).toEqual({ type: 'cancel' })
  })

  it('should keep the push when the rest ended on time so a locked phone still gets it', () => {
    expect(decidePushAction(NOW + 200, null, NOW)).toEqual({ type: 'none' })
  })
})
