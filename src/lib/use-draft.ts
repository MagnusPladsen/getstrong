import { useState } from 'react'

/** Local edit state for a stored value that resets whenever the stored value changes. */
export function useDraft(storedText: string): [string, (text: string) => void] {
  const [draft, setDraft] = useState(storedText)
  const [syncedText, setSyncedText] = useState(storedText)
  if (storedText !== syncedText) {
    setSyncedText(storedText)
    setDraft(storedText)
  }
  return [draft, setDraft]
}
