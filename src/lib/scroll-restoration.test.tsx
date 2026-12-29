import { act, render } from '@testing-library/react'
import { useEffect } from 'react'
import { MemoryRouter, NavigationType, useNavigate, type NavigateFunction } from 'react-router'
import { resetScrollRestorationForTests, scrollMoveFor, useScrollRestoration } from './scroll-restoration'

const page = (pathname: string, search = '', state: unknown = null) => ({ pathname, search, hash: '', state })

describe('scrollMoveFor', () => {
  it('should restore the saved offset when going back or forward', () => {
    expect(scrollMoveFor(page('/history/1'), page('/history'), NavigationType.Pop)).toBe('restore')
  })

  it('should start at the top when a new page opens', () => {
    expect(scrollMoveFor(page('/history'), page('/history/1'), NavigationType.Push)).toBe('top')
  })

  it('should start at the top when one page replaces another', () => {
    expect(scrollMoveFor(page('/workout'), page('/templates'), NavigationType.Replace)).toBe('top')
  })

  it('should stay put when only the query string changes', () => {
    expect(scrollMoveFor(page('/progress'), page('/progress', '?tab=body'), NavigationType.Replace)).toBe('keep')
    expect(scrollMoveFor(page('/progress'), page('/progress', '?tab=body'), NavigationType.Push)).toBe('keep')
  })

  it('should glide to the top when a link to the page you are on is tapped', () => {
    expect(scrollMoveFor(page('/exercises'), page('/exercises'), NavigationType.Replace)).toBe('smooth-top')
    expect(scrollMoveFor(page('/exercises'), page('/exercises'), NavigationType.Push)).toBe('smooth-top')
  })

  it('should stay put when only the history state of the same address changes', () => {
    expect(scrollMoveFor(page('/workout'), page('/workout', '', { isSheetOpen: true }), NavigationType.Replace)).toBe('keep')
  })
})

describe('useScrollRestoration', () => {
  let navigate: NavigateFunction
  let scrollTo: ReturnType<typeof vi.fn>

  function Harness() {
    useScrollRestoration()
    const routerNavigate = useNavigate()
    useEffect(() => {
      navigate = routerNavigate
    }, [routerNavigate])
    return null
  }

  function setScrollY(value: number) {
    Object.defineProperty(window, 'scrollY', { value, configurable: true })
  }

  function setPageHeight(height: number) {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
  }

  function scrollUserTo(offset: number) {
    setScrollY(offset)
    window.dispatchEvent(new Event('scroll'))
  }

  beforeEach(() => {
    resetScrollRestorationForTests()
    scrollTo = vi.fn()
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo
    setScrollY(0)
    setPageHeight(5000)
    render(
      <MemoryRouter initialEntries={['/history']}>
        <Harness />
      </MemoryRouter>,
    )
  })

  it('should scroll to the top when a new page opens', async () => {
    scrollUserTo(800)
    await act(() => navigate('/history/1'))
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0)
  })

  it('should return to the old offset when going back', async () => {
    scrollUserTo(800)
    await act(() => navigate('/history/1'))
    scrollUserTo(0)
    await act(() => navigate(-1))
    expect(scrollTo).toHaveBeenLastCalledWith(0, 800)
  })

  it('should wait for the page to grow tall enough before restoring', async () => {
    scrollUserTo(800)
    await act(() => navigate('/history/1'))
    scrollUserTo(0)
    scrollTo.mockClear()
    setPageHeight(window.innerHeight)
    const frames: FrameRequestCallback[] = []
    const requestFrame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback))
    await act(() => navigate(-1))
    expect(scrollTo).not.toHaveBeenCalled()
    setPageHeight(5000)
    frames.at(-1)?.(0)
    expect(scrollTo).toHaveBeenLastCalledWith(0, 800)
    requestFrame.mockRestore()
  })

  it('should not move when only the query string changes', async () => {
    scrollUserTo(300)
    scrollTo.mockClear()
    await act(() => navigate('/history?view=calendar', { replace: true }))
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
