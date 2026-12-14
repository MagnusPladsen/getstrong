import type { Widen } from '../../types'
import type { Messages } from '../en'

export const sync: Widen<Messages['sync']> = {
  card: {
    title: 'Synk treningen din',
    body: 'Ta vare på økter, XP og merker, og fortsett der du slapp på hvilken som helst enhet.',
    hide: 'Skjul tips om synk',
    signIn: 'Logg inn for å synke',
  },
  errors: {
    unavailable: 'Innlogging finnes ikke i denne versjonen.',
  },
}
