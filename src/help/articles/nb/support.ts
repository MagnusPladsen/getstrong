import type { HelpArticle } from '../../help-content'

export const SUPPORT_ARTICLES: HelpArticle[] = [
  {
    slug: 'body-image',
    category: 'support',
    title: 'Kroppsbilde og kroppsdysmorfi',
    summary: 'Når tankene om hvordan du ser ut begynner å ta over.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Tren for hvordan du har det også',
        paragraphs: [
          'Mange begynner å trene for å endre hvordan de ser ut, og det er helt greit. Det hjelper også å sette mål for hva kroppen din kan gjøre, som å løfte mer, løpe lenger eller ha det bedre.',
          'Slike mål fortsetter å gå fremover, selv når speilet ser ut til å stå stille.',
        ],
      },
      {
        heading: 'Hva kroppsdysmorfi er',
        paragraphs: [
          'Kroppsdysmorfisk lidelse (BDD) er en psykisk lidelse. De som har det, bruker mye tid på å bekymre seg over feil ved utseendet som andre ofte ikke ser.',
          'Muskeldysmorfi er én form for det. Det er en overbevisning om at kroppen er for liten eller ikke muskuløs nok, selv når den ikke er det. Den ble først beskrevet hos vektløftere og kroppsbyggere.',
        ],
      },
      {
        heading: 'Tegn du bør ta på alvor',
        paragraphs: [
          'Du sjekker speilet hele tiden, eller unngår det helt. Du sammenligner deg med andre hele tiden. Du trener gjennom skader, eller får panikk når du går glipp av en økt.',
          'Du spiser så stramt at det styrer livet ditt. Du bruker steroider eller andre stoffer for å endre kroppen.',
          'Kjenner du deg igjen, er du ikke alene, og det finnes behandling. Snakk med fastlegen din, eller kontakt en av hjelpetelefonene nedenfor.',
        ],
      },
    ],
    sources: [
      { label: 'NHS — Body dysmorphic disorder (BDD)', url: 'https://www.nhs.uk/mental-health/conditions/body-dysmorphia/' },
      { label: 'Pope et al. (1997) Muscle dysmorphia: an underrecognized form of body dysmorphic disorder. Psychosomatics', url: 'https://doi.org/10.1016/S0033-3182(97)71400-2' },
    ],
  },
]
