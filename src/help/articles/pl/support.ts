import type { HelpArticle } from '../../help-content'

export const SUPPORT_ARTICLES: HelpArticle[] = [
  {
    slug: 'body-image',
    category: 'support',
    title: 'Obraz ciała i dysmorfia ciała',
    summary: 'Gdy myśli o tym, jak wyglądasz, zaczynają przejmować kontrolę.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Trenuj także dla samopoczucia',
        paragraphs: [
          'Wiele osób zaczyna trenować, żeby zmienić wygląd, i to jest w porządku. Pomaga też wyznaczać cele dotyczące tego, co potrafi twoje ciało, np. podnosić więcej, biegać dalej albo lepiej się czuć.',
          'Takie cele dalej idą do przodu, nawet gdy w lustrze nic się nie zmienia.',
        ],
      },
      {
        heading: 'Czym jest dysmorfia ciała',
        paragraphs: [
          'Dysmorficzne zaburzenie ciała (BDD) to zaburzenie psychiczne. Osoby z BDD spędzają dużo czasu na zamartwianiu się wadami wyglądu, których inni często nie widzą.',
          'Jedną z jego postaci jest dysmorfia mięśniowa. To przekonanie, że twoje ciało jest za małe lub za mało umięśnione, choć tak nie jest. Po raz pierwszy opisano ją u sztangistów i kulturystów.',
        ],
      },
      {
        heading: 'Sygnały, których nie wolno lekceważyć',
        paragraphs: [
          'Ciągle przeglądasz się w lustrze albo całkiem go unikasz. Bez przerwy porównujesz się z innymi. Trenujesz mimo kontuzji albo wpadasz w panikę, gdy opuścisz trening.',
          'Twoje jedzenie jest tak sztywno ułożone, że rządzi twoim życiem. Sięgasz po sterydy lub inne substancje, żeby zmienić ciało.',
          'Jeśli to brzmi jak o tobie, nie zostajesz z tym sam ani sama. To da się leczyć. Porozmawiaj z lekarzem albo zadzwoń pod jeden z telefonów zaufania poniżej.',
        ],
      },
    ],
    sources: [
      { label: 'NHS — Body dysmorphic disorder (BDD)', url: 'https://www.nhs.uk/mental-health/conditions/body-dysmorphia/' },
      { label: 'Pope et al. (1997) Muscle dysmorphia: an underrecognized form of body dysmorphic disorder. Psychosomatics', url: 'https://doi.org/10.1016/S0033-3182(97)71400-2' },
    ],
  },
]
