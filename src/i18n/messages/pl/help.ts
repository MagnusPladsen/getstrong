import type { Widen } from '../../types'
import type { Messages } from '../en'

export const help: Widen<Messages['help']> = {
  page: {
    title: 'Pomoc i artykuły',
    articles: 'Artykuły',
    articlesHint: 'Trening, nastawienie i zdrowie, ze źródłami',
    support: 'Wsparcie',
    noAnswer: 'Nie ma tu odpowiedzi?',
    noAnswerHint: 'Zgłoś błąd albo zaproponuj funkcję. Możesz też napisać na {email}',
    backToProfile: 'Profil',
  },
  articles: {
    title: 'Artykuły',
    allArticles: 'Wszystkie artykuły',
    allArticlesLink: 'Wszystkie artykuły ›',
    read: 'Czytaj',
    sources: 'Źródła',
    moreArticles: 'Więcej artykułów',
    moreIn: 'Więcej w dziale: {category}',
    notFound: 'Nie znaleziono strony',
    disclaimer: 'To ogólne informacje, a nie porada medyczna. Jeśli jest ci ciężko, porozmawiaj z lekarzem albo zadzwoń pod jeden z telefonów zaufania poniżej.',
  },
  categories: {
    technique: 'Technika',
    training: 'Zaplanuj trening',
    mindset: 'Nastawienie',
    health: 'Zdrowie',
    support: 'Wsparcie',
  },
  helplines: {
    title: 'Pomoc od razu',
    urgent: 'Potrzebujesz pilnej pomocy?',
    norway: 'Norwegia',
    otherCountries: 'Inne kraje',
    call: 'Zadzwoń: {phone}',
    website: 'Strona',
    websiteLabel: 'Strona: {name}',
    emergency: { name: 'Pogotowie ratunkowe', detail: 'Gdy komuś grozi bezpośrednie niebezpieczeństwo.' },
    legevakt: { name: 'Legevakt (nocna i świąteczna pomoc lekarska)', detail: 'Pilna pomoc, gdy twój lekarz rodzinny nie przyjmuje.' },
    mentalHelse: { name: 'Mental Helse Hjelpetelefonen', detail: 'Bezpłatnie i anonimowo. Czynny całą dobę.' },
    kirkensSos: { name: 'Kirkens SOS', detail: 'Telefon kryzysowy czynny całą dobę. Jest też czat.' },
    ros: { name: 'ROS (zaburzenia odżywiania)', detail: 'Porady i wsparcie przy zaburzeniach odżywiania.' },
    findAHelpline: { name: 'Find A Helpline', detail: 'Bezpłatna lista telefonów kryzysowych w ponad 130 krajach.' },
  },
}
