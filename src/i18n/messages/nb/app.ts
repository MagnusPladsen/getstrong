import type { Widen } from '../../types'
import type { Messages } from '../en'

export const app: Widen<Messages['app']> = {
  navLabel: 'Hovedmeny',
  tabs: {
    home: 'Hjem',
    workout: 'Trening',
    exercises: 'Øvelser',
    progress: 'Fremgang',
    profile: 'Profil',
    resume: 'Fortsett',
    resumeWorkout: 'Fortsett økta',
  },
  notFound: {
    title: 'Fant ikke siden',
    backHome: 'Gå til Hjem',
  },
}
