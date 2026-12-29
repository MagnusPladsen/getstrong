import { installReplaceOnFocus } from './replace-on-focus'

let uninstall: () => void

function addField(value: string, attributes: Record<string, string> = { inputmode: 'decimal' }): HTMLInputElement {
  const input = document.createElement('input')
  input.type = 'text'
  for (const [name, attributeValue] of Object.entries(attributes)) input.setAttribute(name, attributeValue)
  input.value = value
  document.body.append(input)
  return input
}

function typeKey(input: HTMLInputElement, data: string): boolean {
  return input.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data, bubbles: true, cancelable: true }))
}

beforeEach(() => {
  uninstall = installReplaceOnFocus()
})

afterEach(() => {
  uninstall()
  document.body.innerHTML = ''
})

test('should select the whole number when a number field gets focus', () => {
  const input = addField('62.5')
  input.focus()
  expect(input.selectionStart).toBe(0)
  expect(input.selectionEnd).toBe(4)
})

test('should leave text fields alone', () => {
  const input = addField('Bench', {})
  input.focus()
  input.setSelectionRange(5, 5)
  expect(typeKey(input, 'x')).toBe(true)
  expect(input.value).toBe('Bench')
})

test('should replace the old number with the first key when the selection was lost', () => {
  const input = addField('62.5')
  const onInput = vi.fn()
  input.addEventListener('input', onInput)
  input.focus()
  input.setSelectionRange(4, 4)
  const wasAllowed = typeKey(input, '7')
  expect(wasAllowed).toBe(false)
  expect(input.value).toBe('7')
  expect(onInput).toHaveBeenCalledTimes(1)
})

test('should let the browser replace the value itself while it is still selected', () => {
  const input = addField('62.5')
  input.focus()
  expect(typeKey(input, '7')).toBe(true)
  expect(input.value).toBe('62.5')
})

test('should only replace on the first key', () => {
  const input = addField('62.5')
  input.focus()
  input.setSelectionRange(4, 4)
  typeKey(input, '7')
  expect(typeKey(input, '0')).toBe(true)
})

test('should edit in place after a second tap on the focused field', () => {
  const input = addField('62.5')
  input.focus()
  input.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
  input.setSelectionRange(2, 2)
  expect(typeKey(input, '9')).toBe(true)
  expect(input.value).toBe('62.5')
})

test('should clear the old number on backspace when the selection was lost', () => {
  const input = addField('100')
  input.focus()
  input.setSelectionRange(3, 3)
  const wasAllowed = input.dispatchEvent(new InputEvent('beforeinput', { inputType: 'deleteContentBackward', bubbles: true, cancelable: true }))
  expect(wasAllowed).toBe(false)
  expect(input.value).toBe('')
})

test('should skip fields that opt out with data-keep-caret', () => {
  const input = addField('62.5', { inputmode: 'decimal', 'data-keep-caret': '' })
  input.focus()
  input.setSelectionRange(4, 4)
  expect(typeKey(input, '7')).toBe(true)
})
