import { app } from './app'
import { common } from './common'
import { community } from './community'
import { exercises } from './exercises'
import { feedback } from './feedback'
import { finish } from './finish'
import { help } from './help'
import { history } from './history'
import { home } from './home'
import { importer } from './importer'
import { journal } from './journal'
import { motivation } from './motivation'
import { nutrition } from './nutrition'
import { onboarding } from './onboarding'
import { plates } from './plates'
import { profile } from './profile'
import { progress } from './progress'
import { pwa } from './pwa'
import { restTimer } from './rest-timer'
import { session } from './session'
import { settings } from './settings'
import { social } from './social'
import { sync } from './sync'
import { templates } from './templates'
import { theme } from './theme'
import { workout } from './workout'
import { xp } from './xp'

/** English is the source language: every other language must have the same keys. */
export const en = {
  app,
  common,
  community,
  exercises,
  feedback,
  finish,
  help,
  history,
  home,
  importer,
  journal,
  motivation,
  nutrition,
  onboarding,
  plates,
  profile,
  progress,
  pwa,
  restTimer,
  session,
  settings,
  social,
  sync,
  templates,
  theme,
  workout,
  xp,
}

export type Messages = typeof en
