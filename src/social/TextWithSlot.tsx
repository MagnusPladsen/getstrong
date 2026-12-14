import { Fragment, type ReactNode } from 'react'

/** Puts `slot` where `{name}` sits in translated text, so a link or highlight can sit mid-sentence in any language. */
export function TextWithSlot({ text, name, slot }: { text: string; name: string; slot: ReactNode }) {
  const [before, after = ''] = text.split(`{${name}}`)
  return (
    <Fragment>
      {before}
      {slot}
      {after}
    </Fragment>
  )
}
