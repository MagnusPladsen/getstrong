const NUMBER_FIELD_SELECTOR = 'input[inputmode="decimal"], input[inputmode="numeric"], input[type="number"]'

/** The number field that was just focused and hasn't been typed in or tapped again yet. */
let freshField: HTMLInputElement | undefined

function selectAll(input: HTMLInputElement) {
  try {
    input.setSelectionRange(0, input.value.length)
  } catch {
    input.select()
  }
}

function isWholeValueSelected(input: HTMLInputElement): boolean {
  return input.selectionStart === 0 && input.selectionEnd === input.value.length
}

function hasPartialSelection(input: HTMLInputElement): boolean {
  return input.selectionStart !== null && input.selectionStart !== input.selectionEnd
}

/** Sets a value the way typing does, so React's onChange sees it. */
function typeValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function handleFocusIn(event: FocusEvent) {
  const target = event.target
  if (!(target instanceof HTMLInputElement) || !target.matches(NUMBER_FIELD_SELECTOR) || target.dataset.keepCaret !== undefined) {
    freshField = undefined
    return
  }
  freshField = target
  selectAll(target)
  requestAnimationFrame(() => {
    if (freshField === target && document.activeElement === target) selectAll(target)
  })
}

function handleFocusOut(event: FocusEvent) {
  if (event.target === freshField) freshField = undefined
}

/** A second tap in a field that already has focus means "put the caret here", so typing edits again. */
function handlePointerDown(event: PointerEvent) {
  if (freshField && event.target === freshField && document.activeElement === freshField) freshField = undefined
}

/**
 * iPhone often drops the selection made on focus when the finger lifts. The first key press then still
 * replaces the old number, as if it had been selected.
 */
function handleBeforeInput(event: InputEvent) {
  const target = event.target
  if (!freshField || target !== freshField) return
  const input = freshField
  freshField = undefined
  if (input.value === '' || hasPartialSelection(input) || (input.selectionStart !== null && isWholeValueSelected(input))) return
  if (event.inputType === 'insertText' && event.data) {
    event.preventDefault()
    typeValue(input, event.data)
  } else if (event.inputType === 'deleteContentBackward') {
    event.preventDefault()
    typeValue(input, '')
  }
}

/**
 * Makes every number field in the app replace its old value when you tap it and type, the way a
 * calculator does, instead of adding digits after the old number. Tap the field a second time to
 * edit the number in place. Add `data-keep-caret` to an input to opt out.
 */
export function installReplaceOnFocus(root: Document = document): () => void {
  root.addEventListener('focusin', handleFocusIn)
  root.addEventListener('focusout', handleFocusOut)
  root.addEventListener('pointerdown', handlePointerDown, true)
  root.addEventListener('beforeinput', handleBeforeInput, true)
  return () => {
    freshField = undefined
    root.removeEventListener('focusin', handleFocusIn)
    root.removeEventListener('focusout', handleFocusOut)
    root.removeEventListener('pointerdown', handlePointerDown, true)
    root.removeEventListener('beforeinput', handleBeforeInput, true)
  }
}
