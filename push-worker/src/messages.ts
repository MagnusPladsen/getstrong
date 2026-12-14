import type { HIGH_FIVE_TARGETS, PushLocale, SocialEvent, SocialMessage } from './validation'

type Target = (typeof HIGH_FIVE_TARGETS)[number]

interface LocaleText {
  highFive: (username: string) => string
  highFiveFor: Readonly<Record<Target, string>>
  request: (username: string) => string
  requestBody: string
  accepted: (username: string) => string
  acceptedBody: string
}

/** The title says in a few words who did what; the body adds the detail. */
const TEXT: Readonly<Record<PushLocale, LocaleText>> = {
  en: {
    highFive: (username) => `@${username} high-fived you`,
    highFiveFor: { workout: 'For your workout.', level: 'For your level-up.', achievement: 'For your achievement.', record: 'For your record workout.' },
    request: (username) => `@${username} wants to be friends`,
    requestBody: 'Open GetStrong to answer.',
    accepted: (username) => `@${username} accepted your request`,
    acceptedBody: 'You’re friends now.',
  },
  nb: {
    highFive: (username) => `@${username} ga deg high five`,
    highFiveFor: { workout: 'For økta di.', level: 'For nytt nivå.', achievement: 'For merket ditt.', record: 'For rekordøkta di.' },
    request: (username) => `@${username} vil bli venn med deg`,
    requestBody: 'Åpne GetStrong for å svare.',
    accepted: (username) => `@${username} godtok forespørselen din`,
    acceptedBody: 'Nå er dere venner.',
  },
  pl: {
    highFive: (username) => `@${username} przybija ci piątkę`,
    highFiveFor: { workout: 'Za trening.', level: 'Za nowy poziom.', achievement: 'Za osiągnięcie.', record: 'Za rekordowy trening.' },
    request: (username) => `@${username} chce dodać cię do znajomych`,
    requestBody: 'Otwórz GetStrong, żeby odpowiedzieć.',
    accepted: (username) => `@${username} przyjmuje twoje zaproszenie`,
    acceptedBody: 'Jesteście teraz znajomymi.',
  },
}

function writeEvent(event: SocialEvent, text: LocaleText): { title: string; body: string } {
  if (event.kind === 'high-five') return { title: text.highFive(event.username), body: text.highFiveFor[event.target ?? 'record'] }
  if (event.kind === 'friend-request') return { title: text.request(event.username), body: text.requestBody }
  return { title: text.accepted(event.username), body: text.acceptedBody }
}

/** The notification as one device should show it: in that device's language when the event is known, else as sent. */
export function localizeMessage(message: SocialMessage, locale: PushLocale): Omit<SocialMessage, 'event'> {
  const { event, ...rest } = message
  return event ? { ...rest, ...writeEvent(event, TEXT[locale]) } : rest
}
