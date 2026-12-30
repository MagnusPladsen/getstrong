import type { HelpArticle } from '../../help-content'

export const TRAINING_ARTICLES: HelpArticle[] = [
  {
    slug: 'your-first-8-weeks-of-lifting',
    category: 'training',
    title: 'De første 8 ukene: hva du kan vente deg',
    summary: 'Du blir fort sterkere, men det tar lengre tid før du ser endringen i speilet. Slik er det å begynne å løfte.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hvorfor du blir sterkere så fort',
        paragraphs: [
          'Mye av den tidlige styrken kommer fra at nervesystemet lærer å bruke musklene du allerede har. En klassisk studie over 8 uker fant at disse nerveendringene sto for det meste av den første fremgangen. Etter rundt 3 til 5 uker tok muskelveksten over.',
          'Du lærer også bevegelsene. Når teknikken sitter bedre, kan tallene dine stige raskt fra uke til uke.',
        ],
      },
      {
        heading: 'Når musklene begynner å vokse',
        paragraphs: [
          'Studier kan måle større muskler etter rundt 3 uker med trening. Men i starten er noe av økningen hevelse etter muskelskade, ikke ny muskel.',
          'I en studie over 10 uker med utrente menn hadde lårmuskelen vokst rundt 3 % etter 3 uker og rundt 10 % etter 10 uker.',
          'Speilet henger gjerne etter, så loggen din er en bedre pekepinn.',
        ],
      },
      {
        heading: 'Støle muskler er normalt og går over',
        paragraphs: [
          'Nye øvelser gjør deg ofte støl, særlig den delen av løftet der du senker vekten. Stølheten er som regel verst 2 til 3 dager etter økta.',
          'Den gir seg etter hvert som kroppen venner seg til det. I en studie var tegnene på muskelskade størst etter første økt og mye lavere i uke 3.',
          'Lett bevegelse kan dempe stølheten en stund. Få det sjekket hvis smerten er skarp, sitter i et ledd eller ikke gir seg.',
        ],
      },
      {
        heading: 'Hvor ofte du bør trene, og når du skal øke vekten',
        paragraphs: [
          'WHO anbefaler at voksne trener alle de store muskelgruppene 2 eller flere dager i uka. For nybegynnere foreslår American College of Sports Medicine (ACSM) 2 til 3 dager i uka, med vekter du klarer rundt 8 til 12 repetisjoner med.',
          'Når du klarer 1 til 2 repetisjoner mer enn målet ditt, legger du på litt vekt. ACSM foreslår økninger på rundt 2 til 10 %.',
        ],
      },
      {
        heading: 'Fremgangen varierer mye fra person til person',
        paragraphs: [
          'I en studie der 585 personer trente én arm i 12 uker, varierte styrkeøkningen fra ingenting til mer enn en dobling. Sammenlign deg med din egen logg, ikke med andre.',
        ],
      },
    ],
    sources: [
      { label: 'Moritani & deVries (1979) Neural factors versus hypertrophy in the time course of muscle strength gain. Am J Phys Med', url: 'https://pubmed.ncbi.nlm.nih.gov/453338/' },
      { label: 'Seynnes et al. (2007) Early skeletal muscle hypertrophy and architectural changes in response to high-intensity resistance training. J Appl Physiol', url: 'https://doi.org/10.1152/japplphysiol.00789.2006' },
      { label: 'Damas et al. (2016) Early resistance training-induced increases in muscle cross-sectional area are concomitant with edema-induced muscle swelling. Eur J Appl Physiol', url: 'https://doi.org/10.1007/s00421-015-3243-4' },
      { label: 'Damas et al. (2016) Resistance training-induced changes in integrated myofibrillar protein synthesis are related to hypertrophy only after attenuation of muscle damage. J Physiol', url: 'https://doi.org/10.1113/JP272472' },
      { label: 'Hotfiel et al. (2018) Advances in delayed-onset muscle soreness (DOMS): Part I: pathogenesis and diagnostics. Sportverletz Sportschaden', url: 'https://doi.org/10.1055/a-0753-1884' },
      { label: 'Cheung et al. (2003) Delayed onset muscle soreness: treatment strategies and performance factors. Sports Med', url: 'https://doi.org/10.2165/00007256-200333020-00005' },
      { label: 'Bull et al. (2020) World Health Organization 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
      { label: 'Hubal et al. (2005) Variability in muscle size and strength gain after unilateral resistance training. Med Sci Sports Exerc', url: 'https://pubmed.ncbi.nlm.nih.gov/15947721/' },
    ],
  },
  {
    slug: 'weekly-plan',
    category: 'training',
    title: 'Slik setter du opp treningsuka',
    summary: 'Hvor ofte du bør trene, og hvordan du deler opp uka så den passer med livet ditt.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hvor ofte du bør trene',
        paragraphs: [
          'To til fire økter i uka er nok for de fleste. WHO anbefaler styrketrening minst to dager i uka.',
          'Når den totale treningsmengden per uke er lik, gir det omtrent like mye muskelvekst å trene en muskel én, to eller tre ganger i uka. Velg derfor den planen du klarer å holde.',
        ],
      },
      {
        heading: 'Tre enkle måter å dele opp uka på',
        paragraphs: [
          'To eller tre dager: helkroppsøkter. Hver økt har knebøy eller beinpress, en presseøvelse, en trekkøvelse og en hoftebøy, som markløft eller hip thrust.',
          'Fire dager: overkropp og underkropp, to ganger hver.',
          'Fem dager eller mer: press, trekk og bein. De innebygde malene Push, Pull, Leg og Core gir deg en ferdig start.',
        ],
      },
      {
        heading: 'Få det til å vare',
        paragraphs: [
          'Sett et ukesmål du klarer selv i en travel uke. 3 økter hver uke i et år slår 6 økter i en måned.',
          'Ta de store flerleddsøvelsene først, mens du er uthvilt. De mindre øvelsene kommer etterpå.',
        ],
      },
    ],
    sources: [
      { label: 'Schoenfeld et al. (2019) How many times per week should a muscle be trained to maximize hypertrophy? J Sports Sci', url: 'https://doi.org/10.1080/02640414.2018.1555906' },
      { label: 'Bull et al. (2020) WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
    ],
  },
  {
    slug: 'sets-reps-rest',
    category: 'training',
    title: 'Sett, reps og hvile: det som betyr noe',
    summary: 'Hvor mange reps, hvor mange sett og hvor lang hvile, uten å overtenke det.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hvor mange reps',
        paragraphs: [
          'Er du ny, start med sett på 8 til 12 repetisjoner. Det er tungt nok til å bygge styrke og lett nok til å øve på god teknikk.',
          'For muskelvekst fungerer mange repetisjonsområder, fra tunge sett på rundt 6 til lette sett på 20 eller flere, så lenge settene er harde. Tunge sett med få reps betyr mest hvis målet er mest mulig vekt på én repetisjon.',
        ],
      },
      {
        heading: 'Hvor mange sett',
        paragraphs: [
          'Start med rundt 10 harde sett per muskelgruppe i uka, fordelt på øktene. Flere sett per muskel i uka gir som regel mer vekst, opp til et visst punkt.',
          'Hardt betyr at de siste repetisjonene krever ordentlig innsats, og at du har 1 til 3 reps igjen i tanken.',
        ],
      },
      {
        heading: 'Hvor lenge du bør hvile',
        paragraphs: [
          'Hvil rundt 2 til 3 minutter på store løft som knebøy, press og roing, og 1 til 2 minutter på mindre øvelser. Pausetimeren starter av seg selv etter hvert sett.',
          'I en studie ga 3 minutter hvile mellom settene mer styrke og muskel enn 1 minutt. Med lengre hvile klarte folk flere repetisjoner i neste sett.',
        ],
      },
    ],
    sources: [
      { label: 'Schoenfeld et al. (2017) Strength and hypertrophy adaptations between low- vs. high-load resistance training. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000002200' },
      { label: 'Schoenfeld et al. (2017) Dose-response relationship between weekly resistance training volume and muscle hypertrophy. J Sports Sci', url: 'https://doi.org/10.1080/02640414.2016.1210197' },
      { label: 'Schoenfeld et al. (2016) Longer interset rest periods enhance muscle strength and hypertrophy. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000001272' },
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
    ],
  },
  {
    slug: 'progressive-overload',
    category: 'training',
    title: 'Progressiv overbelastning: slik fortsetter du å bli sterkere',
    summary: 'Kroppen tilpasser seg det du ber den om. Be om litt mer over tid.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Den ene regelen bak fremgang',
        paragraphs: [
          'For å fortsette å bli sterkere må treningen bli litt tyngre over uker og måneder. Musklene tilpasser seg det du gir dem. Når en vekt føles lett, er den ikke lenger en grunn til å vokse.',
        ],
      },
      {
        heading: 'Måter å legge på litt mer',
        paragraphs: [
          'Ta én repetisjon til med samme vekt. Legg på litt vekt når du når toppen av repetisjonsområdet. Legg til et sett. Eller gjør det samme arbeidet med renere og mer kontrollerte repetisjoner.',
          'En enkel metode: velg et område, for eksempel 8 til 12 reps. Når du klarer 12 rene repetisjoner i alle settene, legger du på det minste vektsteget og starter igjen nær 8.',
          'GetStrong fyller inn vektene fra forrige gang og foreslår når du bør gå opp, så du ser hva du skal slå hver gang.',
        ],
      },
      {
        heading: 'Regn med langsom og ujevn fremgang',
        paragraphs: [
          'Fremgang går ikke i en rett linje. Noen økter klarer du bare det samme som sist, og det er helt greit. Over måneder blir små steg til store endringer.',
          'Legg aldri på vekt på bekostning av teknikken. En tyngre repetisjon med dårlig teknikk er ikke fremgang.',
        ],
      },
    ],
    sources: [
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
    ],
  },
  {
    slug: 'breaking-through-plateaus',
    category: 'training',
    title: 'Står du stille? Hvorfor fremgangen stopper og hvordan du får den i gang igjen',
    summary: 'Fremgangen bremser for alle. Disse endringene har støtte i studier og hjelper deg videre.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hvorfor fremgangen stopper opp',
        paragraphs: [
          'Når du begynner å løfte, fungerer nesten alle programmer. Med mer erfaring er ikke det samme programmet lenger utfordring nok, og du må endre noe.',
          'Stillstand har som regel én av fire årsaker: belastningen har sluttet å øke, den totale mengden er for lav, trøttheten har hopet seg opp, eller hvile og mat henger ikke med.',
          'Sjekk loggen før du endrer noe. Stillstand betyr flere uker uten fremgang i vekt eller reps, ikke én dårlig dag.',
        ],
      },
      {
        heading: 'Øk reps eller sett, ikke bare vekt',
        paragraphs: [
          'Du trenger ikke legge på vekt hver uke. En studie på trente løftere fant at flere repetisjoner med samme vekt bygde muskler og styrke omtrent like godt som mer vekt.',
          'En vanlig tommelfingerregel: når du klarer 1 eller 2 reps mer enn målet, øker du belastningen med rundt 2 til 10 prosent. Så jobber du deg opp gjennom repetisjonsområdet igjen med den nye vekten.',
          'Har du gjort de samme 3 settene i månedsvis, kan mer arbeid hjelpe. En metaanalyse fant at flere sett per muskel i uka gjerne ga mer muskelvekst.',
        ],
      },
      {
        heading: 'Endre planen, ikke bare innsatsen',
        paragraphs: [
          'Å variere treningen over tid kan gi mer styrke. I en metaanalyse ga planlagte endringer i belastning og volum mer 1RM-styrke enn et program som aldri endret seg, når den totale mengden var lik.',
          'Veksling mellom tunge og lette dager hjalp trente løftere mer enn nybegynnere. Muskelveksten var lik med begge opplegg.',
          'Føler du deg flat, kan du prøve en lettere uke, ofte kalt en deload. Trenere er stort sett enige om at det hjelper mot trøtthet. Det er knapt testet i studier, så se på det som fornuftig praksis, ikke bevist vitenskap.',
        ],
      },
      {
        heading: 'Dette kan du gjøre',
        paragraphs: [
          'Logg hver økt, så du ser om du virkelig står fast. Bruk progresjonshintene til å legge på en rep eller litt vekt når du når målet.',
          'Spis nok protein. I en stor oversiktsstudie flatet gevinsten for muskelvekst ut ved rundt 1,6 g per kg kroppsvekt per dag.',
          'Endre én ting om gangen, for eksempel reps, sett eller rekkefølgen på øvelsene. Gi det noen uker før du vurderer resultatet.',
        ],
      },
    ],
    sources: [
      { label: 'American College of Sports Medicine (2009) Position stand: Progression models in resistance training for healthy adults. Medicine & Science in Sports & Exercise', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
      { label: 'Plotkin et al. (2022) Progressive overload without progressing load? Load vs repetition progression. PeerJ', url: 'https://doi.org/10.7717/peerj.14142' },
      { label: 'Schoenfeld, Ogborn & Krieger (2017) Dose-response relationship between weekly resistance training volume and muscle mass: meta-analysis. Journal of Sports Sciences', url: 'https://doi.org/10.1080/02640414.2016.1210197' },
      { label: 'Moesgaard et al. (2022) Effects of periodization on strength and muscle hypertrophy in volume-equated programs: meta-analysis. Sports Medicine', url: 'https://doi.org/10.1007/s40279-021-01636-1' },
      { label: 'Bell et al. (2023) Integrating deloading into strength and physique sports training programmes: an international Delphi consensus. Sports Medicine - Open', url: 'https://doi.org/10.1186/s40798-023-00633-0' },
      { label: 'Morton et al. (2018) Protein supplementation and resistance training-induced gains in muscle mass and strength: meta-analysis. British Journal of Sports Medicine', url: 'https://doi.org/10.1136/bjsports-2017-097608' },
    ],
  },
  {
    slug: 'deload-weeks-and-rest-breaks',
    category: 'training',
    title: 'Deload-uker: hva det er og når du trenger en',
    summary: 'Hva en deload er, når du kan trenge en, og hva den lille forskningen som finnes viser.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hva en deload er',
        paragraphs: [
          'En deload er en planlagt periode med lettere trening. Et panel av erfarne trenere beskrev det som en periode med mindre treningsbelastning, ment for å dempe fysisk og mental trøtthet så du trener bedre etterpå.',
          'I en spørreundersøkelse blant 246 konkurranseutøvere i styrkeløft og fitness varte en typisk deload rundt en uke og kom omtrent hver 5. til 6. uke.',
          'De fleste kuttet sett, reps og vekt, og stoppet lenger unna utmattelse. De trente likevel på de vanlige dagene sine.',
        ],
      },
      {
        heading: 'Hva forskningen sier',
        paragraphs: [
          'Ikke mye ennå. Selve konsensusartikkelen fra trenerne kaller deload mye brukt, men lite forsket på.',
          'I en studie over 9 uker fikk trente løftere som tok en hel uke fri halvveis, omtrent like mye muskel som de som trente videre. De fikk litt mindre styrke i beina. Dette var en uke helt uten løfting, ikke en lettere uke.',
          'I en eldre studie tok menn 3 ukers pause mellom blokker på 6 uker med benkpress. Etter 24 uker hadde de omtrent like mye muskel og styrke som menn som trente uten pauser. En kort pause koster deg altså neppe mye.',
        ],
      },
      {
        heading: 'Tegn på at du kan trenge en',
        paragraphs: [
          'Utøverne i undersøkelsen tok deload når løftene sto stille, eller når stølhet og vonde ledd hopet seg opp. Den viktigste grunnen var å styre energi og trøtthet.',
          'En oversiktsstudie fra 2020 fant at ekte overtrening ser ut til å være sjelden i styrketrening. En deload er for å håndtere vanlig trøtthet, ikke for å fikse noe alvorlig.',
        ],
      },
      {
        heading: 'Slik tar du en deload',
        paragraphs: [
          'Behold de vanlige dagene og øvelsene. Gjør færre sett, bruk litt mindre vekt, og avslutt hvert sett med flere reps igjen i tanken.',
          'Forskningen på deload er gjort på erfarne løftere. Er du ny og løftene fortsetter å gå opp, er det ingen klar grunn til å planlegge en ennå.',
          'Gikk du glipp av en uke på grunn av reise eller sykdom? Ikke stress. Start litt lettere og bygg deg opp igjen.',
        ],
      },
    ],
    sources: [
      { label: 'Bell et al. (2023) Integrating deloading into strength and physique sports training programmes: an international Delphi consensus approach. Sports Med Open', url: 'https://doi.org/10.1186/s40798-023-00633-0' },
      { label: 'Rogerson et al. (2024) Deloading practices in strength and physique sports: a cross-sectional survey. Sports Med Open', url: 'https://doi.org/10.1186/s40798-024-00691-y' },
      { label: 'Coleman et al. (2024) Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. PeerJ', url: 'https://doi.org/10.7717/peerj.16777' },
      { label: 'Ogasawara et al. (2013) Comparison of muscle hypertrophy following 6-month of continuous and periodic strength training. Eur J Appl Physiol', url: 'https://doi.org/10.1007/s00421-012-2511-9' },
      { label: 'Bell et al. (2020) Overreaching and overtraining in strength sports and resistance training: a scoping review. J Sports Sci', url: 'https://doi.org/10.1080/02640414.2020.1763077' },
    ],
  },
  {
    slug: 'muscle-soreness-doms',
    category: 'training',
    title: 'Støl etter trening? Hva DOMS er og hva som hjelper',
    summary: 'Stølhet er normalt etter ny eller hard trening. Den sier ikke noe om hvor god økta var.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hva DOMS er',
        paragraphs: [
          'DOMS står for delayed onset muscle soreness, altså forsinket muskelstølhet. Det er den stive, ømme følelsen som kommer en dag eller så etter økta, ikke under den.',
          'Den starter som regel 1 til 3 dager etter trening og gir seg i løpet av noen dager. Den varer sjelden mer enn rundt 5 dager.',
          'Den er vanligst når du prøver noe nytt, kommer tilbake etter en pause eller gjør mer enn du er vant til. Typiske utløsere er å senke en vekt sakte, utfall og å gå nedoverbakke.',
        ],
      },
      {
        heading: 'Stølhet er ikke et mål på en god økt',
        paragraphs: [
          'At du er støl, betyr ikke at du har bygd mer muskel. I en studie fikk to grupper like mye størrelse og styrke, selv om bare den ene gruppen ble støl og viste tegn på muskelskade i starten.',
          'En annen studie fant at de første ukene, da muskelskaden var stor, ikke var det som drev muskelveksten. Veksten fulgte bedre treningen etter at skaden hadde roet seg.',
          'Musklene venner seg også raskt til det. Etter én hard økt gir den samme økta mye mindre stølhet neste gang. Mindre stølhet betyr som regel at kroppen har tilpasset seg, ikke at økta var for lett.',
        ],
      },
      {
        heading: 'Hva som hjelper',
        paragraphs: [
          'Rolig bevegelse er den sikreste måten å dempe vondten på, men lindringen varer bare mens du beveger deg. Lett kondisjon eller en rolig økt for andre muskler fungerer fint.',
          'I en stor oversiktsstudie var massasje det som reduserte stølhet mest. Aktiv restitusjon, kompresjonsklær, kaldt vann og vekselbad hjalp også litt.',
          'Ifølge en eldre oversiktsstudie ser ikke tøying ut til å redusere stølhet. Det gjør heller ikke ultralyd eller elektrisk stimulering.',
        ],
      },
      {
        heading: 'Slik håndterer du det',
        paragraphs: [
          'Gå gradvis inn i nye øvelser over 1 til 2 uker i stedet for å gi alt den første dagen. Hold de første øktene i et nytt program litt lettere.',
          'Er du veldig støl, tren andre muskelgrupper eller gå lettere en dag eller to. Du trenger ikke jakte på stølhet for å få fremgang.',
          'Stølhet som varer mer enn en uke, er skarp og konstant, eller kommer med mye hevelse, er ikke vanlig DOMS. Mørk eller blodig urin etter hard trening krever legehjelp med en gang.',
        ],
      },
    ],
    sources: [
      { label: 'Cleveland Clinic. Delayed Onset Muscle Soreness (DOMS)', url: 'https://my.clevelandclinic.org/health/diseases/delayed-onset-muscle-soreness' },
      { label: 'Cheung, Hume & Maxwell (2003) Delayed onset muscle soreness: treatment strategies and performance factors. Sports Medicine', url: 'https://doi.org/10.2165/00007256-200333020-00005' },
      { label: 'Flann et al. (2011) Muscle damage and muscle remodeling: no pain, no gain? Journal of Experimental Biology', url: 'https://doi.org/10.1242/jeb.050112' },
      { label: 'Damas et al. (2016) Myofibrillar protein synthesis relates to hypertrophy only after muscle damage is attenuated. Journal of Physiology', url: 'https://doi.org/10.1113/JP272472' },
      { label: 'Hyldahl, Chen & Nosaka (2017) Mechanisms and mediators of the skeletal muscle repeated bout effect. Exercise and Sport Sciences Reviews', url: 'https://doi.org/10.1249/JES.0000000000000095' },
      { label: 'Dupuy et al. (2018) Post-exercise recovery techniques for muscle damage, soreness, fatigue and inflammation: systematic review and meta-analysis. Frontiers in Physiology', url: 'https://doi.org/10.3389/fphys.2018.00403' },
    ],
  },
  {
    slug: 'cardio-and-strength-together',
    category: 'training',
    title: 'Kondisjon og styrke sammen: spiser kondisjonen opp fremgangen din?',
    summary: 'For de fleste påvirker kondisjonstrening ved siden av styrke knapt muskler eller styrke. Slik kombinerer du dem.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Bekymringen: interferenseffekten',
        paragraphs: [
          'Noen er redde for at kondisjon demper muskelen og styrken du bygger med styrketrening. Forskere kaller dette interferenseffekten.',
          'Tidlige studier fant noe av dette. En metaanalyse fra 2012 så mindre fremgang når løftere la til mye kondisjon, særlig løping. Flere og lengre kondisjonsøkter hang sammen med mindre fremgang.',
        ],
      },
      {
        heading: 'Hva nyere forskning sier',
        paragraphs: [
          'En metaanalyse fra 2022 med 43 studier fant at kondisjon ikke ga mindre økning i muskelstørrelse eller maksimal styrke sammenlignet med bare styrketrening.',
          'Det eneste som ble dårligere, var eksplosiv styrke, som hopp og raske bevegelser. Nedgangen var større når kondisjon og styrke ble gjort i samme økt.',
          'De to oversiktene er uenige om løping er verre enn sykling. Den nyeste fant ingen klar forskjell, så dette er ikke avklart.',
        ],
      },
      {
        heading: 'Hvorfor du bør gjøre begge deler',
        paragraphs: [
          'WHO anbefaler voksne 150 til 300 minutter moderat kondisjon, eller 75 til 150 minutter hard kondisjon, hver uke. De anbefaler også muskelstyrkende aktivitet 2 eller flere dager i uka.',
          'For helsa handler det derfor om hvordan du får plass til kondisjon uten at det ødelegger løftingen.',
        ],
      },
      {
        heading: 'Slik kombinerer du dem',
        paragraphs: [
          'Hvis du kan, gjør kondisjon og styrke på forskjellige dager, eller med minst noen timers mellomrom. Er de i samme økt, løft først og ta kondisjonen etterpå.',
          'Unngå hard kondisjon dagen før tung beintrening, så slitne bein ikke holder igjen knebøyen og markløftet ditt.',
          'Står løftene stille etter at du la til kondisjon, kutt ned på kondisjonen før du kutter i styrketreningen. Rolig kondisjon kommer sjeldnere i veien enn lange eller veldig harde økter.',
        ],
      },
    ],
    sources: [
      { label: 'Wilson et al. (2012) Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. Journal of Strength and Conditioning Research', url: 'https://doi.org/10.1519/JSC.0b013e31823a3e2d' },
      { label: 'Schumann et al. (2022) Compatibility of concurrent aerobic and strength training for skeletal muscle size and function: updated meta-analysis. Sports Medicine', url: 'https://doi.org/10.1007/s40279-021-01587-7' },
      { label: 'Bull et al. (2020) World Health Organization 2020 guidelines on physical activity and sedentary behaviour. British Journal of Sports Medicine', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
      { label: 'Murlasits, Kneffel & Thalib (2018) The physiological effects of concurrent strength and endurance training sequence: meta-analysis. Journal of Sports Sciences', url: 'https://doi.org/10.1080/02640414.2017.1364405' },
    ],
  },
  {
    slug: 'start-with-help',
    category: 'training',
    title: 'Start med hjelp: en økt laget for deg',
    summary: 'Svar på to korte spørsmål og få en ferdig økt med øvelser som passer deg.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hva det gjør',
        paragraphs: [
          'Start med hjelp lager en økt for deg. Du sier hva du vil trene, hvor vant du er med å løfte og hvilket utstyr du har. Appen velger øvelser, sett og reps.',
          'Du finner det under Start økt. Det er tre steg: muskler, nivå og utstyr, og så planen.',
        ],
      },
      {
        heading: 'Hvis du ikke vet hva du skal trene',
        paragraphs: [
          'Trykk «Jeg er ikke sikker». Da får du en enkel økt for hele kroppen, laget bare av enkle, kjente øvelser. Det er et godt sted å begynne, og en god plan å gjenta de første ukene.',
          'Du kan også trykke på et raskt valg som Overkropp eller Press, trykke på muskler på kroppen eller krysse dem av i lista. Velg så mange du vil.',
        ],
      },
      {
        heading: 'Nivå og utstyr',
        paragraphs: [
          'Nybegynner gir deg enkle øvelser som er lette å lære, som apparater og øvelser med kroppsvekt. Middels legger til frivekter. Erfaren legger til tunge løft med stang.',
          'Trykk Treningssenter hvis du trener på senter. Hjemme krysser du av for det du har: manualer, benk, treningsstrikk eller pull-up-stang. Øvelser med kroppsvekt er alltid med. Planen bruker bare det du har krysset av.',
          'Helt uten utstyr er rygg og biceps vanskelige å trene: de trenger noe å dra i. Planen sier fra og nevner det som løser det: en pull-up-stang eller en treningsstrikk. Med en pull-up-stang får du pull-ups og chins, og chins trener biceps også.',
        ],
      },
      {
        heading: 'Hvordan planen settes sammen',
        paragraphs: [
          'Store øvelser som bruker flere muskler kommer først, mens du er uthvilt. Mindre øvelser kommer til slutt. Press og trekk balanseres, så skuldrene får jevn belastning.',
          'De fleste øvelsene får 2 til 4 sett med 8 til 12 reps. Det bygger både styrke og muskler, og er lett å lære med. Tiden du velger bestemmer hvor mange øvelser du får.',
          'Velg en vekt du klarer alle repsene med i god teknikk, med et par reps igjen. Trykk på et bilde for å se hvordan øvelsen gjøres.',
        ],
      },
      {
        heading: 'Oppvarmingen er en del av planen',
        paragraphs: [
          'Hver plan starter med en kort oppvarming: omtrent 5 rolige minutter på tredemølle, sykkel eller romaskin på et treningssenter, eller sprellemann hjemme. Den er første rad, merket «Oppvarming», og den teller med i tiden.',
          'Du kan bytte den mot annen kondisjon eller fjerne den, som alle andre rader. Når du lagrer planen som mal, lagres oppvarmingen sammen med den.',
          'Det første tunge løftet får også et lett oppvarmingssett. En nybegynner får ett på det første løftet med vekter, for å øve på bevegelsen før de ordentlige settene.',
          'Når du starter fra en mal eller gjentar en tidligere økt, spør ikke appen om oppvarming: malen har sin egen. Bare en tom økt spør hvordan du vil varme opp.',
        ],
      },
      {
        heading: 'Samme svar, samme plan',
        paragraphs: [
          'De samme svarene gir alltid den samme anbefalte planen. Det er med vilje: når du gjentar en plan, lærer du løftene og ser tallene gå opp.',
          'Vil du ha noe annet? Trykk «Prøv en annen plan» for en annen plan som passer de samme svarene. «Tilbake til anbefalt» henter den første tilbake. «Endre nivå» tar deg ett steg tilbake med valgene dine beholdt.',
          'Du kan også bytte én øvelse, fjerne en, flytte den eller legge til din egen før du starter.',
        ],
      },
      {
        heading: 'Ta vare på en plan du liker',
        paragraphs: [
          'Trykk «Lagre som mal» for å beholde planen med sett og mål for reps. Neste gang starter du den fra malene dine med ett trykk.',
          'Når du gjør en øvelse igjen, fyller appen inn vekt og reps fra forrige gang. Prøv å legge på litt når de siste settene kjennes lette.',
        ],
      },
    ],
    sources: [
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
      { label: 'Bull et al. (2020) WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
    ],
  },
]
