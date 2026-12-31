import { useSyncExternalStore } from 'react'

/** The same width where the tab bar becomes a sidebar (Tailwind's `lg`). */
const WIDE_LAYOUT_QUERY = '(min-width: 1024px)'

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia?.(WIDE_LAYOUT_QUERY)
  if (!query) return () => undefined
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function isPhoneLayout(): boolean {
  return !(window.matchMedia?.(WIDE_LAYOUT_QUERY).matches ?? false)
}

/** True below the sidebar layout: the tab bar is at the bottom and a workout opens as a drawer. */
export function useIsPhoneLayout(): boolean {
  return useSyncExternalStore(subscribe, isPhoneLayout)
}
