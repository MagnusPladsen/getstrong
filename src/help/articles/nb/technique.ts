import type { HelpArticle } from '../../help-content'

export const TECHNIQUE_ARTICLES: HelpArticle[] = [
  {
    slug: 'control-beats-heavy',
    category: 'technique',
    title: 'Kontroll slår tungt: få mer ut av hver repetisjon',
    summary: 'En lettere vekt løftet rolig og rent bygger mer enn en tung vekt du slenger rundt med.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Jobb mot tyngdekraften, ikke kast vekta',
        paragraphs: [
          'Muskler vokser av arbeidet de gjør, ikke av tallet på skiva. Når du svinger, spretter eller rykker i vekta, tar fart og andre kroppsdeler over en del av jobben. Muskelen du ville trene, får mindre av den.',
          'Se på hver repetisjon som en kamp mot tyngdekraften. Løft kontrollert, senk kontrollert, og hold belastningen på muskelen hele veien.',
        ],
      },
      {
        heading: 'Lettere vekter bygger også muskler',
        paragraphs: [
          'En gjennomgang av 21 studier fant at lettere belastning (60 % av maks eller mindre) bygde like mye muskler som tung belastning, så lenge settene ble tatt nær utmattelse.',
          'Tunge vekter er bedre på én ting: maksstyrke på én repetisjon. Vil du ha muskler og hverdagsstyrke, holder det med en vekt du klarer rent i 8 til 15 repetisjoner. Det er også snillere mot ledd og sener.',
          'Mer vekt som ødelegger teknikken gir deg mer risiko, ikke mer vekst.',
        ],
      },
      {
        heading: 'Ta det rolig på vei ned',
        paragraphs: [
          'Å senke vekta er halve jobben. Ikke la den falle. Bruk 2 til 3 sekunder på vei ned, kjenn strekken i bunnen, og løft.',
          'Musklene er sterkest når de senker vekta. Å trene den fasen godt henger sammen med større fremgang i styrke og muskelmasse.',
          'Rolig betyr ikke supersakte. Repetisjoner fra et halvt sekund og opp til rundt 8 sekunder bygger omtrent like mye muskler. Veldig sakte repetisjoner på 10 sekunder eller mer ser ut til å virke dårligere. Målet er kontroll, ikke snegletempo.',
        ],
      },
      {
        heading: 'Slik ser det ut i praksis',
        paragraphs: [
          'Løft på 1 til 2 sekunder og senk på 2 til 3 sekunder. Bruk hele bevegelsesbanen du har kontroll over. Ikke sprett opp fra bunnen.',
          'Velg en vekt du klarer 8 til 15 rene repetisjoner med. De siste 1 til 3 skal være tunge, men teknikken skal fortsatt se ut som på første repetisjon. Du trenger ikke gå helt til utmattelse.',
          'Når teknikken sprekker, er settet ferdig. Neste økt prøver du på én ren repetisjon til før du legger på vekt.',
        ],
      },
      {
        heading: 'Ingen blir imponert av egoløft',
        paragraphs: [
          'Alle som har trent i noen år, har lært dette, som regel på den harde måten. De ser forskjell på en tung, slurvete repetisjon og en kontrollert en med én gang, og det er den kontrollerte de respekterer.',
          'Legg egoet igjen i garderoben. Den som løfter lettere med perfekt teknikk, er den som fortsatt trener, og fortsatt blir sterkere, om mange år.',
        ],
      },
    ],
    sources: [
      { label: 'Schoenfeld et al. (2017) Strength and hypertrophy adaptations between low- vs. high-load resistance training. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000002200' },
      { label: 'Schoenfeld et al. (2015) Effect of repetition duration during resistance training on muscle hypertrophy. Sports Medicine', url: 'https://doi.org/10.1007/s40279-015-0304-0' },
      { label: 'Roig et al. (2009) Eccentric versus concentric resistance training on muscle strength and mass. Br J Sports Med', url: 'https://doi.org/10.1136/bjsm.2008.051417' },
      { label: 'Refalo et al. (2023) Resistance training proximity-to-failure and muscle hypertrophy. Sports Medicine', url: 'https://doi.org/10.1007/s40279-022-01784-y' },
    ],
  },
  {
    slug: 'warming-up',
    category: 'technique',
    title: 'Slik varmer du opp',
    summary: 'En kort oppvarming som gjør deg klar til å løfte uten å kaste bort tid.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hvorfor varme opp',
        paragraphs: [
          'Oppvarming hjelper deg å løfte bedre. En gjennomgang av 32 studier fant at den ga bedre prestasjon på de fleste målene som ble testet, og lite tyder på at den noen gang skader.',
          'Den gir deg også noen minutter til å kjenne etter hvordan kroppen er i dag før vektene blir tunge.',
        ],
      },
      {
        heading: 'En enkel rutine',
        paragraphs: [
          'Start med 5 til 10 minutter rolig kondis, som rask gange, lett jogging eller sykkel. Hold på til du er varm og puster litt raskere.',
          'Beveg så leddene du skal bruke: beinsving, hoftesirkler, armsirkler, knebøy eller utfall uten vekt.',
          'Avslutt med 1 eller 2 lettere sett av første øvelse. Ta for eksempel halvparten av arbeidsvekta i 8 til 10 repetisjoner, og så litt tyngre i noen få.',
        ],
      },
      {
        heading: 'Spar de lange tøyningene til etterpå',
        paragraphs: [
          'Lange, statiske tøyninger rett før løfting kan gi deg litt mindre styrke en kort stund. Bruk dynamisk tøying i oppvarmingen. Ta de lange tøyningene etter treningen eller på en egen økt.',
        ],
      },
    ],
    sources: [
      { label: 'Fradkin et al. (2010) Effects of warming-up on physical performance: systematic review with meta-analysis. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0b013e3181c643a0' },
      { label: 'Behm & Chaouachi (2011) Acute effects of static and dynamic stretching on performance. Eur J Appl Physiol', url: 'https://doi.org/10.1007/s00421-011-1879-2' },
    ],
  },
  {
    slug: 'breathing-and-bracing-on-heavy-lifts',
    category: 'technique',
    title: 'Pust og avstivning på tunge løft',
    summary: 'Hvorfor det hjelper å holde pusten på tunge sett, hvordan du spenner deg opp, og hvem som heller bør puste gjennom løftet.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hva avstivning gjør',
        paragraphs: [
          'Avstivning betyr at du tar et stort innpust og spenner magemusklene rundt det før du flytter vekta. Å holde pusten mot lukket strupe kalles Valsalva-manøveren.',
          'En gjennomgang fra 2013 fant at det å holde pusten øker trykket i buken. Det trykket kan hjelpe med å holde ryggen og overkroppen stiv under tung belastning.',
        ],
      },
      {
        heading: 'Når du skal puste',
        paragraphs: [
          'På et tungt sett puster du inn og spenner deg opp før hver repetisjon. Det gjelder både løft som starter på toppen, som knebøy, og løft som starter fra gulvet, som markløft. Hold spenningen gjennom den tyngste delen av repetisjonen. Pust ut på slutten og gjør deg klar til neste.',
          'Den samme gjennomgangen påpeker at det er vanskelig å unngå et kort pustestopp over rundt 80 % av maks, eller når et lettere sett nærmer seg utmattelse. På oppvarming og små øvelser som bicepscurl puster du bare jevnt: ut når du løfter, inn når du senker.',
        ],
      },
      {
        heading: 'Blodtrykk, og hvem som bør være forsiktig',
        paragraphs: [
          'Blodtrykket stiger mye under tunge løft. I en liten studie fra 1985 med fem erfarne kroppsbyggere nådde snittet på toppen 320/250 mmHg under tung beinpress med begge bein. En del av økningen kom av at de holdt pusten.',
          'I en annen liten studie tok utøvere en maks beinpress på to måter. Når de holdt pusten helt, var snittet på toppen rundt 311/284 mmHg. Med en rolig utpust var det rundt 198/175 mmHg.',
          'Har du høyt blodtrykk, særlig hvis det ikke er godt regulert, bør du droppe veldig tunge løft og ikke holde pusten. Pust ut når du løfter eller presser, og inn når du senker. Snakk med lege før du løfter tungt hvis du har høyt blodtrykk eller en hjertesykdom.',
        ],
      },
      {
        heading: 'Hva du bør gjøre',
        paragraphs: [
          'På tunge sett med knebøy, markløft og press er et stort innpust og god avstivning normalt og nyttig. Gjennomgangen fant ingen bekreftet helserisiko ved avstivning hos friske løftere, men forskningen er begrenset.',
          'På lettere sett, maskiner og små muskler puster du ut når du tar i, og inn på vei ned. Bruk pausetimeren til å få pusten ned igjen før neste sett.',
        ],
      },
    ],
    sources: [
      { label: 'Hackett & Chow (2013) The Valsalva maneuver: its effect on intra-abdominal pressure and safety issues during resistance exercise. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0b013e31827de07d' },
      { label: 'MacDougall et al. (1985) Arterial blood pressure response to heavy resistance exercise. J Appl Physiol', url: 'https://doi.org/10.1152/jappl.1985.58.3.785' },
      { label: 'Narloch & Brandstater (1995) Influence of breathing technique on arterial blood pressure during heavy weight lifting. Arch Phys Med Rehabil', url: 'https://doi.org/10.1016/s0003-9993(95)80578-8' },
      { label: 'Harvard Health Publishing (2021) Strength training and blood pressure. Harvard Heart Letter', url: 'https://www.health.harvard.edu/heart-health/strength-training-and-blood-pressure' },
    ],
  },
  {
    slug: 'full-range-of-motion-vs-partial-reps',
    category: 'technique',
    title: 'Full bevegelsesbane eller delrepetisjoner',
    summary: 'Hva forskningen sier om bevegelsesbane for muskler og styrke, og hvor delrepetisjoner passer inn.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Full bane er det trygge valget',
        paragraphs: [
          'Bruk full bevegelsesbane på de fleste øvelser. En metaanalyse fra 2021 av 16 studier fant at trening med full bane ga mer styrke enn trening med delvis bane. Den ga også mer muskler i beina.',
          'En metaanalyse fra 2023 heller også mot full bane for de fleste målene, men forskjellene var fra ubetydelige til små. Full bane vinner, bare ikke med stor margin.',
        ],
      },
      {
        heading: 'Du blir sterk i banen du trener',
        paragraphs: [
          'Styrkefremgang er gjerne knyttet til den delen av bevegelsen du øver på. Tar du bare kvartknebøy, blir kvartknebøyen bedre, mer enn den dype knebøyen.',
          'Det er enda en grunn til å bruke full bane på hovedløftene. Da blir du sterk gjennom hele bevegelsen, ikke bare den lette delen.',
        ],
      },
      {
        heading: 'Hva med delrepetisjoner i strekk?',
        paragraphs: [
          'Delrepetisjoner i strekk er repetisjoner bare i den strakte delen av bevegelsen, som nedre halvdel av en tåhev. Noen små studier fant at de bygde like mye muskler som fulle repetisjoner eller mer, for eksempel i legger og lår.',
          'En stor studie fra 2025 med rundt 300 personer på 15 steder fant at fulle repetisjoner og delrepetisjoner i strekk ga praktisk talt lik vekst i armer og lår. De er et nyttig alternativ, ikke en snarvei.',
          'Delrepetisjoner bare i den korte, lette delen av bevegelsen ser mindre nyttige ut for vekst. I en studie med beinspark vokste den gruppa mindre enn gruppene som trente i strukket posisjon.',
        ],
      },
      {
        heading: 'Hva du bør gjøre',
        paragraphs: [
          'Bruk hele banen du har kontroll over på de fleste øvelser. Gå så dypt som bevegeligheten tillater uten å miste posisjonen.',
          'Gjør et ledd vondt ytterst i banen, er en kortere bane et fornuftig valg. En gjennomgang nevner skade og personlig preferanse som gode grunner til å bruke delrepetisjoner.',
          'Nysgjerrig på delrepetisjoner i strekk? Prøv dem på én øvelse, som tåhev eller beinspark, og noter det i loggen så du kan sammenligne.',
        ],
      },
    ],
    sources: [
      { label: 'Pallarés et al. (2021) Effects of range of motion on resistance training adaptations: a systematic review and meta-analysis. Scand J Med Sci Sports', url: 'https://doi.org/10.1111/sms.14006' },
      { label: 'Wolf et al. (2023) Partial vs full range of motion resistance training: a systematic review and meta-analysis. Int J Strength Cond', url: 'https://doi.org/10.47206/ijsc.v3i1.182' },
      { label: 'Pedrosa et al. (2022) Partial range of motion training elicits favorable improvements in muscular adaptations when carried out at long muscle lengths. Eur J Sport Sci', url: 'https://doi.org/10.1080/17461391.2021.1927199' },
      { label: 'Kassiano et al. (2023) Greater gastrocnemius muscle hypertrophy after partial range of motion training performed at long muscle lengths. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000004460' },
      { label: 'Gschneidner et al. (2025) The effects of lengthened-partial range of motion resistance training of the limbs on arm and thigh muscle area: a multi-site randomised trial. J Sports Sci', url: 'https://doi.org/10.1080/02640414.2025.2567805' },
    ],
  },
  {
    slug: 'free-weights-vs-machines',
    category: 'technique',
    title: 'Frivekter eller maskiner: hva bør du bruke?',
    summary: 'Frivekter og maskiner bygger omtrent like mye muskler og styrke. Slik velger du.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hva forskningen sier',
        paragraphs: [
          'Begge virker omtrent like godt. En metaanalyse fra 2023 samlet 13 studier med over 1000 voksne som trente i minst 6 uker. Sammenlignet direkte ga frivekter og maskiner lik fremgang i styrke, spenst og muskelmasse.',
          'Enkeltstudier sier det samme. I én trente 46 unge voksne med enten frivekter eller maskiner i 8 uker, og de fikk lik økning i muskler og styrke på de fleste testene.',
          'I en annen tok 38 trente menn stang- eller maskinvarianter av de samme løftene i 8 uker. Resultatene var like, og ingen av gruppene fikk mer vondt i leddene.',
        ],
      },
      {
        heading: 'Du blir god på det du øver på',
        paragraphs: [
          'Styrke er knyttet til utstyret. I metaanalysen ble de som trente med frivekter bedre på frivektstester. De som trente i maskiner, ble gjerne mer forbedret på maskintester.',
          'Vil du ha en tyngre knebøy med stang, så ta knebøy med stang. Vil du bare bli sterkere og bygge muskler, fungerer begge.',
        ],
      },
      {
        heading: 'Fordeler og ulemper',
        paragraphs: [
          'Maskiner styrer banen til vekta, så de er raske å lære og lette å stille inn. Du kan presse deg nær utmattelse uten å tenke på balansen.',
          'Frivekter krever mer balanse og kontroll, så de tar mer øving. En stang, noen skiver og en benk dekker mange øvelser, og det er greit om du trener hjemme.',
        ],
      },
      {
        heading: 'Slik velger du',
        paragraphs: [
          'Velg det du liker, klarer med god teknikk og kommer deg til jevnlig. Forfatterne bak metaanalysen konkluderte med at valget handler om egne preferanser og mål.',
          'En blanding fungerer godt for de fleste: noen grunnøvelser med frivekter, som knebøy, press og roing, og maskiner til ekstra arbeid. Uansett hva du velger, legg på vekt eller repetisjoner over tid.',
        ],
      },
    ],
    sources: [
      { label: 'Haugen et al. (2023) Effect of free-weight vs. machine-based strength training on maximal strength, hypertrophy and jump performance: a systematic review and meta-analysis. BMC Sports Sci Med Rehabil', url: 'https://doi.org/10.1186/s13102-023-00713-4' },
      { label: 'Schwanbeck et al. (2020) Effects of training with free weights versus machines on muscle mass, strength, free testosterone, and free cortisol levels. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000003349' },
      { label: 'Hernández-Belmonte et al. (2023) Free-weight and machine-based training are equally effective on strength and hypertrophy: challenging a traditional myth. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0000000000003271' },
    ],
  },
]
