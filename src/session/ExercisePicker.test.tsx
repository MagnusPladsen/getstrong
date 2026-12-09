import { render, screen } from '@testing-library/react'
import ExercisePicker from './ExercisePicker'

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
