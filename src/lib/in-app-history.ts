/** True when the router has an earlier in-app page to go back to. */
export function hasInAppHistory(): boolean {
  const state = window.history.state as { idx?: number } | null
  return (state?.idx ?? 0) > 0
}
