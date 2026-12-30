const resets = new Set<() => void>()

/** Registers data kept in memory for the whole app launch, so tests can clear it between cases. */
export function onLaunchCacheReset(reset: () => void): void {
  resets.add(reset)
}

/** Clears everything registered with `onLaunchCacheReset`. The test setup calls this after every test. */
export function resetLaunchCaches(): void {
  resets.forEach((reset) => reset())
}
