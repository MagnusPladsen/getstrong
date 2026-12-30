import { renderHook, waitFor } from '@testing-library/react'
import { db } from '@/db/db'
import { setSetting } from '@/settings/settings-repo'
import { useWeightUnit } from './use-weight-unit'

beforeEach(() => db.settings.clear())

describe('useWeightUnit', () => {
  it('should be kilograms at once on a first run', () => {
    const { result } = renderHook(() => useWeightUnit())
    expect(result.current).toBe('kg')
  })

  it('should follow the setting while a screen is open', async () => {
    const { result } = renderHook(() => useWeightUnit())
    await setSetting(db, 'unit', 'lb')
    await waitFor(() => expect(result.current).toBe('lb'))
  })

  it('should give a screen that opens later the loaded unit on its first render', async () => {
    await setSetting(db, 'unit', 'lb')
    const first = renderHook(() => useWeightUnit())
    await waitFor(() => expect(first.result.current).toBe('lb'))
    first.unmount()
    const renders: string[] = []
    renderHook(() => renders.push(useWeightUnit()))
    expect(renders[0]).toBe('lb')
  })
})
