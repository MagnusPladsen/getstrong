import { createElement as h, type ReactElement } from 'react'
import { PROFILE_SHARE_TEXT, type PreviewProfile } from './profile-preview.js'

/** Volt theme values; the card is drawn on the server, so it can't read the app's CSS tokens. */
const CARD_COLORS = { background: '#0A0A0A', panel: '#171717', accent: '#A3E635', text: '#FAFAFA', muted: '#A3A3A3' }

function stat(value: string, label: string): ReactElement {
  return h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', flex: 1, padding: '28px 32px', borderRadius: 24, background: CARD_COLORS.panel } },
    h('div', { style: { fontSize: 56, fontWeight: 700, color: CARD_COLORS.text } }, value),
    h('div', { style: { fontSize: 26, color: CARD_COLORS.muted } }, label),
  )
}

/** The 1200×630 link-preview card for a public profile. */
export function profileCard(profile: PreviewProfile): ReactElement {
  return h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: 64, gap: 36, background: CARD_COLORS.background, fontFamily: 'sans-serif' } },
    h('div', { style: { fontSize: 34, fontWeight: 700, color: CARD_COLORS.accent } }, 'GetStrong'),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
      h('div', { style: { fontSize: 84, fontWeight: 700, color: CARD_COLORS.text } }, `@${profile.username}`),
      h('div', { style: { fontSize: 38, color: CARD_COLORS.muted } }, `Level ${profile.level}${profile.rank ? ` · ${profile.rank}` : ''}`),
    ),
    h(
      'div',
      { style: { display: 'flex', gap: 24 } },
      stat(profile.workouts.toLocaleString('en-US'), 'Workouts'),
      stat(`${profile.weekStreak}`, 'Week streak'),
      stat(profile.records.toLocaleString('en-US'), 'Records'),
    ),
    h('div', { style: { fontSize: 32, fontWeight: 700, color: CARD_COLORS.accent } }, `${PROFILE_SHARE_TEXT} →`),
  )
}
