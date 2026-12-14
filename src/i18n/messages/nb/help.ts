import type { Widen } from '../../types'
import type { Messages } from '../en'

export const help: Widen<Messages['help']> = {
  page: {
    title: 'Hjelp og artikler',
    articles: 'Artikler',
    articlesHint: 'Trening, mental styrke og helse, med kilder',
    support: 'Støtte',
    noAnswer: 'Fant du ikke svaret?',
    noAnswerHint: 'Meld fra om en feil, ønsk deg noe nytt, eller send e-post til {email}',
    backToProfile: 'Profil',
  },
  articles: {
    title: 'Artikler',
    allArticles: 'Alle artikler',
    allArticlesLink: 'Alle artikler ›',
    read: 'Les',
    sources: 'Kilder',
    moreArticles: 'Flere artikler',
    moreIn: 'Mer i «{category}»',
    notFound: 'Fant ikke siden',
    disclaimer: 'Denne siden gir generell informasjon og er ikke medisinske råd. Har du det tungt, snakk med en lege eller ring en av hjelpetelefonene under.',
  },
  categories: {
    technique: 'Teknikk',
    training: 'Planlegg treningen',
    mindset: 'Mental styrke',
    health: 'Helse',
    support: 'Støtte',
  },
  helplines: {
    title: 'Få hjelp nå',
    urgent: 'Trenger du hjelp raskt?',
    norway: 'Norge',
    otherCountries: 'Andre land',
    call: 'Ring {phone}',
    website: 'Nettside',
    websiteLabel: 'Nettsiden til {name}',
    emergency: { name: 'Ambulanse (medisinsk nødhjelp)', detail: 'Når noen er i akutt fare.' },
    legevakt: { name: 'Legevakt', detail: 'Når du trenger hjelp raskt og fastlegen er stengt.' },
    mentalHelse: { name: 'Mental Helse Hjelpetelefonen', detail: 'Gratis og anonymt. Åpen hele døgnet.' },
    kirkensSos: { name: 'Kirkens SOS', detail: 'Krisetelefon, åpen hele døgnet. Du kan også chatte.' },
    ros: { name: 'ROS (spiseforstyrrelser)', detail: 'Råd og støtte om spiseforstyrrelser.' },
    findAHelpline: { name: 'Find A Helpline', detail: 'Gratis oversikt over krisetelefoner i over 130 land.' },
  },
}
