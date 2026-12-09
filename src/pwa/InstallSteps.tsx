export function IosInstallSteps() {
  return (
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      <li>Open this page in Safari.</li>
      <li>Tap the Share button.</li>
      <li>Choose “Add to Home Screen”, then tap Add.</li>
    </ol>
  )
}

export function AndroidInstallSteps() {
  return (
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      <li>Open this page in Chrome.</li>
      <li>Tap the ⋮ menu.</li>
      <li>Choose “Install app” or “Add to Home screen”.</li>
    </ol>
  )
}
