import type { Widen } from '../../types'
import type { Messages } from '../en'

export const feedback: Widen<Messages['feedback']> = {
  title: 'Send tilbakemelding',
  back: 'Innstillinger',
  intro: 'Fant du en feil, eller savner du noe? Si fra, så ser vi på det. Du kan også sende e-post til',
  kindPicker: 'Type tilbakemelding',
  kinds: {
    feature: { label: 'Savner noe', prompt: 'Hva savner du?', placeholder: 'Hva vil du at GetStrong skal kunne?' },
    bug: { label: 'Feil', prompt: 'Hva skjedde?', placeholder: 'Hva gjorde du, og hva gikk galt?' },
    other: { label: 'Annet', prompt: 'Meldingen din', placeholder: 'Hva som helst du tenker på' },
  },
  sentWithAccount: 'Sendes med e-posten på kontoen din, {email}, så vi kan svare.',
  yourEmail: 'E-posten din',
  emailOptional: '(valgfritt, så vi kan svare)',
  send: 'Send',
  sending: 'Sender…',
  sent: {
    title: 'Takk for tilbakemeldingen',
    body: 'Vi leser alle meldinger. Har du lagt igjen e-post, kan du få svar.',
    back: 'Tilbake til profil',
  },
  errors: {
    offline: 'Du er frakoblet. Send den igjen når du har nett.',
    unavailable: 'Tilbakemelding er ikke tilgjengelig i denne versjonen.',
    failed: 'Fikk ikke sendt. Prøv igjen senere.',
  },
}
