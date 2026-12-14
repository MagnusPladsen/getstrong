import type { Widen } from '../../types'
import type { Messages } from '../en'

export const settings: Widen<Messages['settings']> = {
  language: {
    title: 'Språk',
    hint: 'Navn og steg på øvelsene bytter også språk. Egne øvelser og notater står som du skrev dem.',
  },
}
