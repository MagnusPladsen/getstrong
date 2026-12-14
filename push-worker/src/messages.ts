import type { HIGH_FIVE_TARGETS, PushLocale, SocialEvent, SocialMessage } from './validation'

type Target = (typeof HIGH_FIVE_TARGETS)[number]

interface LocaleText {
  highFiveTitle: string
  highFive: (username: string, target: Target) => string
  requestTitle: string
  request: (username: string) => string
  acceptedTitle: string
  accepted: (username: string) => string
}

const TEXT: Readonly<Record<PushLocale, LocaleText>> = {
  en: {
    highFiveTitle: 'High-five!',
    highFive: (username, target) =>
      `@${username} high-fived your ${{ workout: 'workout', level: 'level-up', achievement: 'achievement', record: 'record workout' }[target]}`,
    requestTitle: 'Friend request',
    request: (username) => `@${username} wants to be friends`,
    acceptedTitle: 'New friend',
    accepted: (username) => `@${username} accepted your friend request`,
  },
  nb: {
    highFiveTitle: 'High five!',
    highFive: (username, target) =>
      `@${username} ga deg high five for ${{ workout: 'økta di', level: 'nytt nivå', achievement: 'prestasjonen din', record: 'rekordøkta di' }[target]}`,
    requestTitle: 'Venneforespørsel',
    request: (username) => `@${username} vil bli venn med deg`,
    acceptedTitle: 'Ny venn',
    accepted: (username) => `@${username} godtok venneforespørselen din`,
  },
  pl: {
    highFiveTitle: 'Piątka!',
    highFive: (username, target) =>
      `Piątka od @${username} za ${{ workout: 'trening', level: 'nowy poziom', achievement: 'osiągnięcie', record: 'rekordowy trening' }[target]}`,
    requestTitle: 'Zaproszenie do znajomych',
    request: (username) => `@${username} chce dodać Cię do znajomych`,
    acceptedTitle: 'Zaproszenie przyjęte',
    accepted: (username) => `@${username} przyjmuje Twoje zaproszenie do znajomych`,
  },
}

function writeEvent(event: SocialEvent, text: LocaleText): { title: string; body: string } {
  if (event.kind === 'high-five') return { title: text.highFiveTitle, body: text.highFive(event.username, event.target ?? 'record') }
  if (event.kind === 'friend-request') return { title: text.requestTitle, body: text.request(event.username) }
  return { title: text.acceptedTitle, body: text.accepted(event.username) }
}

/** The notification as one device should show it: in that device's language when the event is known, else as sent. */
export function localizeMessage(message: SocialMessage, locale: PushLocale): Omit<SocialMessage, 'event'> {
  const { event, ...rest } = message
  return event ? { ...rest, ...writeEvent(event, TEXT[locale]) } : rest
}
