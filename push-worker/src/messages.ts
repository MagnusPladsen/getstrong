import type { PushLocale, SocialEvent, SocialMessage } from './validation'

interface LocaleText {
  highFive: (username: string) => string
  request: (username: string) => string
  accepted: (username: string) => string
}

/** A short title says who did what; there is no body, since the title is enough. */
const TEXT: Readonly<Record<PushLocale, LocaleText>> = {
  en: {
    highFive: (username) => `@${username} high-fived you`,
    request: (username) => `@${username} wants to be friends`,
    accepted: (username) => `@${username} accepted your request`,
  },
  nb: {
    highFive: (username) => `@${username} ga deg high five`,
    request: (username) => `@${username} vil bli venn med deg`,
    accepted: (username) => `@${username} godtok forespørselen din`,
  },
  pl: {
    highFive: (username) => `@${username} przybija ci piątkę`,
    request: (username) => `@${username} chce dodać cię do znajomych`,
    accepted: (username) => `@${username} przyjmuje twoje zaproszenie`,
  },
}

function writeEvent(event: SocialEvent, text: LocaleText): { title: string; body: string } {
  if (event.kind === 'high-five') return { title: text.highFive(event.username), body: '' }
  if (event.kind === 'friend-request') return { title: text.request(event.username), body: '' }
  return { title: text.accepted(event.username), body: '' }
}

/** The notification as one device should show it: in that device's language when the event is known, else as sent. */
export function localizeMessage(message: SocialMessage, locale: PushLocale): Omit<SocialMessage, 'event'> {
  const { event, ...rest } = message
  return event ? { ...rest, ...writeEvent(event, TEXT[locale]) } : rest
}
