import { render } from '@testing-library/react'
import { BODY_BACK_VIEWBOX, BODY_FRONT_VIEWBOX } from './body-paths'

afterEach(() => {
  vi.resetModules()
  vi.doUnmock('./BodyDrawing')
})

describe('BodySvg', () => {
  it('should keep the drawing’s place with an empty frame of the same shape until the drawing has loaded', async () => {
    vi.resetModules()
    const { BodySvg } = await import('./BodyFigure')
    const { BODY_VIEWBOX, loadBodyDrawing } = await import('./body-drawing-loader')
    const { container } = render(<BodySvg side="back" colorBySlug={new Map()} className="h-10 w-auto" />)
    const placeholder = container.querySelector('svg')!
    expect(placeholder).toHaveAttribute('data-body-placeholder')
    expect(placeholder).toHaveAttribute('viewBox', BODY_VIEWBOX.back)
    expect(placeholder).toHaveClass('h-10', 'w-auto')
    expect(placeholder.querySelector('path')).toBeNull()
    await loadBodyDrawing()
    await vi.waitFor(() => expect(container.querySelector('svg')).not.toHaveAttribute('data-body-placeholder'))
    const drawn = container.querySelector('svg')!
    expect(drawn).toHaveAttribute('viewBox', BODY_VIEWBOX.back)
    expect(drawn).toHaveClass('h-10', 'w-auto')
    expect(drawn.querySelectorAll('path').length).toBeGreaterThan(20)
  })

  it('should use the same frame as the path data', async () => {
    const { BODY_VIEWBOX } = await import('./body-drawing-loader')
    expect(BODY_VIEWBOX).toEqual({ front: BODY_FRONT_VIEWBOX, back: BODY_BACK_VIEWBOX })
  })

  it('should show the back when most coloured muscles are on the back, and the front otherwise', async () => {
    const { BodySvg } = await import('./BodyFigure')
    const { BODY_VIEWBOX, loadBodyDrawing } = await import('./body-drawing-loader')
    await loadBodyDrawing()
    const back = render(<BodySvg side="most" colorBySlug={new Map([['upper-back', 'red'], ['lower-back', 'red']])} />)
    expect(back.container.querySelector('svg')).toHaveAttribute('viewBox', BODY_VIEWBOX.back)
    const front = render(<BodySvg side="most" colorBySlug={new Map([['chest', 'red']])} />)
    expect(front.container.querySelector('svg')).toHaveAttribute('viewBox', BODY_VIEWBOX.front)
  })

  it('should call back with the muscle that was tapped', async () => {
    const { BodySvg } = await import('./BodyFigure')
    const { loadBodyDrawing } = await import('./body-drawing-loader')
    await loadBodyDrawing()
    const onSelectSlug = vi.fn()
    const { container } = render(<BodySvg side="front" colorBySlug={new Map()} selectableSlugs={new Set(['chest'])} onSelectSlug={onSelectSlug} />)
    expect(container.querySelectorAll('[data-slug]')).toHaveLength(1)
    container.querySelector('[data-slug="chest"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(onSelectSlug).toHaveBeenCalledWith('chest')
  })
})
