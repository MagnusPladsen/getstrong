import type { HelpArticle } from '../../help-content'

export const HEALTH_ARTICLES: HelpArticle[] = [
  {
    slug: 'why-train',
    category: 'health',
    title: 'Hvorfor trene?',
    summary: 'Hva jevn trening gjør for kroppen, humøret og hjernen, både nå og senere i livet.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Det du gjør i 20- og 30-årene, betaler seg senere',
        paragraphs: [
          'Muskelmasse og styrke er på topp tidlig i voksen alder og synker så sakte. Når tapet blir stort nok, kalles det sarkopeni. Det henger sammen med fall, skrøpelighet og at man mister selvstendigheten i alderdommen.',
          'Styrketrening er det viktigste verktøyet vi har for å bremse den nedgangen. Musklene og vanene du bygger nå, er en reserve du kan tære på i flere tiår.',
          'Folk som driver med muskelstyrkende aktivitet, har rundt 10 til 17 % lavere risiko for tidlig død, hjertesykdom, kreft og type 2-diabetes enn folk som ikke gjør det.',
        ],
      },
      {
        heading: 'Humør og depresjon',
        paragraphs: [
          'Trening gir sikker effekt mot depresjonssymptomer. En stor gjennomgang fra 2024 av over 200 studier fant at gåing eller jogging, yoga og styrketrening var blant det som virket best. Høyere intensitet ga større effekt.',
          'Styrketrening alene gir færre depresjonssymptomer, uansett om man blir mye sterkere eller ikke.',
          'Å være aktiv ser også ut til å beskytte mot å bli deprimert i utgangspunktet.',
        ],
      },
      {
        heading: 'Hjerne, tenking og energi',
        paragraphs: [
          'Hos eldre gjorde ett år med jevn kondisjonstrening hippocampus større og bedret hukommelsen. Hippocampus er en del av hjernen som er sentral for hukommelsen.',
          'Jevn trening gir også mer overskudd og mindre slitenhet, også hos folk som ikke er syke.',
        ],
      },
      {
        heading: 'Hvor mye er nok?',
        paragraphs: [
          'WHO anbefaler voksne 150 til 300 minutter moderat aktivitet i uka, eller 75 til 150 minutter med høy intensitet. I tillegg kommer muskelstyrkende trening minst to dager i uka.',
          'Litt er bedre enn ingenting. Begynn der du er, og bygg deg opp.',
        ],
      },
    ],
    sources: [
      { label: 'Cruz-Jentoft et al. (2019) Sarcopenia: revised European consensus. Age and Ageing', url: 'https://doi.org/10.1093/ageing/afy169' },
      { label: 'Momma et al. (2022) Muscle-strengthening activities and risk of disease and mortality. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2021-105061' },
      { label: 'Noetel et al. (2024) Effect of exercise for depression: network meta-analysis. BMJ', url: 'https://doi.org/10.1136/bmj-2023-075847' },
      { label: 'Gordon et al. (2018) Resistance exercise training and depressive symptoms. JAMA Psychiatry', url: 'https://doi.org/10.1001/jamapsychiatry.2018.0572' },
      { label: 'Schuch et al. (2018) Physical activity and incident depression. Am J Psychiatry', url: 'https://doi.org/10.1176/appi.ajp.2018.17111194' },
      { label: 'Erickson et al. (2011) Exercise training increases size of hippocampus. PNAS', url: 'https://doi.org/10.1073/pnas.1015950108' },
      { label: 'Puetz et al. (2006) Chronic exercise and feelings of energy and fatigue. Psychological Bulletin', url: 'https://doi.org/10.1037/0033-2909.132.6.866' },
      { label: 'Bull et al. (2020) WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
    ],
  },
  {
    slug: 'sleep-and-recovery',
    category: 'health',
    title: 'Søvn og restitusjon',
    summary: 'Du blir sterkere mellom øktene, ikke under dem.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Fremgangen skjer når du hviler',
        paragraphs: [
          'Treningen er signalet. Restitusjonen er når kroppen bygger seg opp igjen. Uten nok hvile gir den samme treningen mindre igjen.',
        ],
      },
      {
        heading: 'Søvn betyr mest',
        paragraphs: [
          'Søvneksperter anbefaler voksne å sove minst 7 timer hver natt, jevnlig.',
          'I én studie kuttet én natt uten søvn muskeloppbyggingen etter et måltid med 18 %. Den økte også stresshormonet kortisol og senket testosteronet.',
          'Legg deg til fast tid, og ha et mørkt og kjølig soverom. Legg bort skjermer og koffein de siste timene før leggetid.',
        ],
      },
      {
        heading: 'Hviledager og støle muskler',
        paragraphs: [
          'Gi en muskelgruppe en dag eller to før du trener den hardt igjen. Rolige gåturer eller lett kondisjon på hviledager er helt greit og kan gjøre deg mindre stiv.',
          'Det er normalt å være støl en dag eller to etter en ny øvelse. Det går over når du trener jevnlig. Skarp smerte, eller smerte i et ledd, er grunn til å stoppe og få det sjekket.',
        ],
      },
    ],
    sources: [
      { label: 'Watson et al. (2015) Recommended amount of sleep for a healthy adult. AASM and SRS consensus. Sleep', url: 'https://doi.org/10.5665/sleep.4716' },
      { label: 'Lamon et al. (2021) Acute sleep deprivation and skeletal muscle protein synthesis. Physiological Reports', url: 'https://doi.org/10.14814/phy2.14660' },
    ],
  },
  {
    slug: 'protein-basics',
    category: 'health',
    title: 'Protein: det grunnleggende',
    summary: 'Hvor mye protein du trenger, når du bør spise det, og om du trenger proteinshakes.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hvor mye',
        paragraphs: [
          'For de fleste flater muskelveksten ut ved rundt 1,6 g protein per kg kroppsvekt om dagen. Veier du 75 kg, sikter du mot rundt 120 g.',
          'Mer enn det gir ikke mer muskler. Opptil rundt 2,2 g per kg kan hjelpe deg å beholde musklene mens du går ned i fett.',
          'Proteinkalkulatoren regner ut målet ditt ut fra kroppsvekt og mål.',
        ],
      },
      {
        heading: 'Fordel det utover dagen',
        paragraphs: [
          'Sikt mot rundt 20 til 40 g protein per måltid, fordelt på tre eller fire måltider. Det fungerer bedre enn å få i seg det meste på én gang.',
        ],
      },
      {
        heading: 'Mat først',
        paragraphs: [
          'Kjøtt, fisk, egg, meieriprodukter, bønner, linser og tofu er gode kilder. Du trenger ikke proteinpulver, men det er en enkel måte å nå målet på når maten ikke strekker til.',
          'Har du nyresykdom eller en annen sykdom, snakk med legen før du øker proteininntaket.',
        ],
      },
    ],
    sources: [
      { label: 'Morton et al. (2018) Protein supplementation and resistance training-induced gains: meta-analysis. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2017-097608' },
      { label: 'Jäger et al. (2017) ISSN position stand: protein and exercise. J Int Soc Sports Nutr', url: 'https://doi.org/10.1186/s12970-017-0177-8' },
    ],
  },
  {
    slug: 'stretching-and-mobility',
    category: 'health',
    title: 'Tøying og bevegelighet: hva det gjør og ikke gjør',
    summary: 'Tøying gjør deg mer bevegelig, men forebygger lite skader. Å løfte gjennom fullt bevegelsesutslag hjelper også.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Statisk og dynamisk tøying',
        paragraphs: [
          'Statisk tøying betyr å holde en strekk i ro, vanligvis i 15 til 60 sekunder. Dynamisk tøying betyr å bevege deg gjennom et utslag om og om igjen, som beinsving eller armsirkler.',
          'Begge gjør deg mer bevegelig med en gang. Den kortsiktige gevinsten forsvinner som regel i løpet av en halvtime.',
        ],
      },
      {
        heading: 'Blir du svakere av å tøye før du løfter?',
        paragraphs: [
          'Lange statiske strekk rett før trening kan gjøre deg litt svakere eller mindre eksplosiv en kort stund. Effekten var større med 60 sekunder eller mer per muskel enn med kortere strekk.',
          'Når folk gjorde litt dynamisk bevegelse etter tøyingen, forsvant nedgangen stort sett. Dynamisk tøying alene ga en liten forbedring når den ble gjort rett før aktivitet.',
        ],
      },
      {
        heading: 'Forebygger tøying skader?',
        paragraphs: [
          'Ikke mye, ut fra det vi vet i dag. En stor metaanalyse fant at tøyeprogrammer ikke ga færre idrettsskader.',
          'I den samme gjennomgangen kuttet styrketrening skadene til under en tredjedel. Vil du unngå skader, ser det ut til å være mye mer å hente på å bli sterkere enn på å tøye.',
        ],
      },
      {
        heading: 'Løfting kan gjøre deg mer bevegelig',
        paragraphs: [
          'Styrketrening med fullt bevegelsesutslag gjør deg omtrent like bevegelig som tøying. To metaanalyser fant ingen reell forskjell mellom de to.',
          'Størst fremgang var det hos folk som var utrente eller inaktive. I én gjennomgang ga trening med bare kroppsvekt ingen tydelig bedring i bevegelighet.',
          'Slik gjør du det: Varm opp med lette sett og dynamiske bevegelser, og bruk hele utslaget du kontrollerer i hver øvelse. Tøy hvis du liker det eller trenger mer bevegelighet til en idrett. Du må ikke.',
        ],
      },
    ],
    sources: [
      { label: 'Behm et al. (2016) Acute effects of muscle stretching on physical performance, range of motion and injury incidence: systematic review. Applied Physiology, Nutrition, and Metabolism', url: 'https://doi.org/10.1139/apnm-2015-0235' },
      { label: 'Lauersen, Bertelsen & Andersen (2014) The effectiveness of exercise interventions to prevent sports injuries: meta-analysis of RCTs. British Journal of Sports Medicine', url: 'https://doi.org/10.1136/bjsports-2013-092538' },
      { label: 'Afonso et al. (2021) Strength training versus stretching for improving range of motion: systematic review and meta-analysis. Healthcare', url: 'https://doi.org/10.3390/healthcare9040427' },
      { label: 'Alizadeh et al. (2023) Resistance training induces improvements in range of motion: systematic review and meta-analysis. Sports Medicine', url: 'https://doi.org/10.1007/s40279-022-01804-x' },
    ],
  },
  {
    slug: 'pain-vs-normal-discomfort',
    category: 'health',
    title: 'Smerte eller vanlig ubehag? Når du bør stoppe og få hjelp',
    summary: 'Brennende muskler og støle muskler dagen etter er normalt. Skarp smerte, hevelse eller nummenhet er tegn på at du bør stoppe.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Vanlig ubehag på trening',
        paragraphs: [
          'Tunge sett er ubehagelige. Det er forventet å kjenne at muskelen brenner, å puste tungt og å bli sliten mot slutten av et sett.',
          'Det er også normalt å være støl en dag eller to etterpå, særlig etter nye øvelser. Det skal kjennes dumpt, sitte spredt i muskelen og gå over i løpet av noen dager.',
        ],
      },
      {
        heading: 'Varseltegn på at du bør stoppe',
        paragraphs: [
          'Gjør en bevegelse vondt, stopp øvelsen. Ikke prøv å presse deg gjennom det, for det kan gjøre en skade verre.',
          'Smerte som er skarp, kommer plutselig eller sitter i et ledd og ikke i muskelen, er et faresignal. Det samme gjelder smerte som blir stadig verre under eller etter trening, og ny hevelse.',
          'Få hjelp med en gang hvis du hørte et knekk, området ser feilstilt ut, det kjennes numment eller prikker, eller huden blir blå, grå eller kald.',
        ],
      },
      {
        heading: 'Når du bør gå til lege eller fysioterapeut',
        paragraphs: [
          'Oppsøk helsepersonell hvis du har sterke smerter, hevelse eller blåmerker, ikke klarer å belaste området i det hele tatt, eller smerten ikke har gitt seg etter noen dager.',
          'Få det også sjekket hvis en liten strekk blir verre eller ikke blir bedre av egenbehandling. De fleste milde forstuinger og strekkskader blir bedre i løpet av rundt to uker. Alvorlige kan ta måneder.',
          'Stølhet som varer mer enn en uke, eller mørk urin etter en hard økt, er ikke vanlig treningsstølhet. Få det sjekket.',
        ],
      },
      {
        heading: 'Tilbake etter en liten skade',
        paragraphs: [
          'De første par dagene skal du skjerme området og la det hvile. Bruk is og lett kompresjon hvis det er hovent. Så snart smerten tillater det, begynner du å bevege det forsiktig så det ikke stivner.',
          'Når du begynner igjen, start lettere enn før, på rundt halvparten av vanlig innsats, og bygg deg sakte opp. En NHS-tjeneste foreslår å øke med ikke mer enn rundt 10 % i uka.',
          'Lett ubehag som går over etter treningen, er som regel greit. Blir smerten skarpere eller verre, stopp og ta et steg tilbake. Skriv i dagboken hva du gjorde og hvordan det kjentes dagen etter.',
        ],
      },
    ],
    sources: [
      { label: 'Cleveland Clinic. Delayed Onset Muscle Soreness (DOMS)', url: 'https://my.clevelandclinic.org/health/diseases/delayed-onset-muscle-soreness' },
      { label: 'NIAMS (US National Institutes of Health). Sports Injuries: Diagnosis, Treatment, and Steps to Take', url: 'https://www.niams.nih.gov/health-topics/sports-injuries/diagnosis-treatment-and-steps-to-take' },
      { label: 'Leeds Community Healthcare NHS Trust. Return to activity or sport after injury', url: 'https://leedscommunityhealthcare.nhs.uk/our-services-a-z/musculoskeletal-msk/return-to-activity-or-sport-after-injury/' },
      { label: 'NHS. Sprains and strains', url: 'https://www.nhs.uk/conditions/sprains-and-strains/' },
    ],
  },
  {
    slug: 'strength-training-for-women',
    category: 'health',
    title: 'Styrketrening for kvinner: hva forskningen sier',
    summary: 'Kvinner responderer på styrketrening omtrent som menn. Det gir styrke og er bra for skjelettet og helsa på lang sikt.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Blir jeg stor og klumpete?',
        paragraphs: [
          'En gjennomgang av studier der menn og kvinner fulgte samme program, fant lik relativ økning i muskelmasse og beinstyrke. Kvinnene fikk faktisk mer overkroppsstyrke i forhold til der de startet.',
          'Kvinner responderer altså godt på styrketrening. Muskler bygges sakte for alle, og du bestemmer selv hvordan du trener. Da bestemmer du også hvor det bærer.',
        ],
      },
      {
        heading: 'Mer enn utseende',
        paragraphs: [
          'WHO anbefaler jevnlig muskelstyrkende aktivitet for voksne i alle aldre. I store befolkningsstudier hadde de som styrketrente, 10 til 17 % lavere risiko for tidlig død, hjertesykdom, kreft og type 2-diabetes.',
          'Studiene viser en sammenheng, ikke bevis for årsak. Størst gevinst kom ved rundt 30 til 60 minutter i uka. Det er to korte økter.',
          'Skjelettet teller også. Én studie så på kvinner etter overgangsalderen med lav beintetthet. Åtte måneder med tung styrketrening og hopp under veiledning, to ganger i uka, ga bedre beintetthet i rygg og hofte enn lett hjemmetrening.',
        ],
      },
      {
        heading: 'Programmet ditt trenger ikke være annerledes',
        paragraphs: [
          'Det grunnleggende er likt for alle. Løft med god teknikk, øk vekt eller repetisjoner over tid, og tren hver muskelgruppe jevnlig. En vanlig styrkemal fungerer fint.',
          'Hva med syklusen? En stor gjennomgang fant at prestasjonen kanskje faller litt de første dagene av mensen. Effekten var bitteliten, og studiene var stort sett av lav kvalitet. En annen fagartikkel konkluderte med at det ikke er nok bevis for at syklusfasen endrer styrke eller muskelvekst på noen merkbar måte.',
          'Det ærlige svaret er at det varierer fra person til person. Tren som vanlig, ta det lettere på dager du føler deg dårlig, og bruk dagboken til å se dine egne mønstre.',
        ],
      },
      {
        heading: 'Graviditet og tiden etterpå',
        paragraphs: [
          'Helsetjenesten oppfordrer til å holde seg aktiv i svangerskapet, og ofte kan du fortsette med treningen du allerede gjør. Begynn forsiktig med nye øvelser.',
          'Alle svangerskap er forskjellige. Snakk med jordmor eller lege om hva som passer for deg, særlig hvis du har en sykdom. Det samme gjelder når du skal begynne å løfte igjen etter fødselen.',
        ],
      },
    ],
    sources: [
      { label: 'Roberts, Nuckols & Krieger (2020) Sex differences in resistance training: a systematic review and meta-analysis. Journal of Strength and Conditioning Research', url: 'https://doi.org/10.1519/JSC.0000000000003521' },
      { label: 'Bull et al. (2020) World Health Organization 2020 guidelines on physical activity and sedentary behaviour. British Journal of Sports Medicine', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
      { label: 'Momma et al. (2022) Muscle-strengthening activities are associated with lower risk and mortality in major non-communicable diseases. British Journal of Sports Medicine', url: 'https://doi.org/10.1136/bjsports-2021-105061' },
      { label: 'Watson et al. (2018) High-intensity resistance and impact training improves bone mineral density in postmenopausal women (LIFTMOR). Journal of Bone and Mineral Research', url: 'https://doi.org/10.1002/jbmr.3284' },
      { label: 'McNulty et al. (2020) The effects of menstrual cycle phase on exercise performance in eumenorrheic women: a systematic review and meta-analysis. Sports Medicine', url: 'https://doi.org/10.1007/s40279-020-01319-3' },
      { label: 'Colenso-Semple et al. (2023) Current evidence shows no influence of women’s menstrual cycle phase on acute strength performance or adaptations to resistance exercise training. Frontiers in Sports and Active Living', url: 'https://doi.org/10.3389/fspor.2023.1054542' },
      { label: 'NHS: Exercise in pregnancy', url: 'https://www.nhs.uk/pregnancy/keeping-well/exercise/' },
    ],
  },
  {
    slug: 'creatine-basics',
    category: 'health',
    title: 'Kreatin: hva det gjør, og om du trenger det',
    summary: 'Det mest studerte kosttilskuddet for styrketrening: hva det gjør, hvor mye du bør ta, og hva forskningen sier om sikkerhet.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hva kreatin gjør',
        paragraphs: [
          'Kreatin hjelper musklene å fylle på det raske energilageret under korte, harde tak, som et tungt sett. Kroppen lager litt selv, og kjøtt og fisk gir mer. Med vanlig kosthold er lagrene i musklene likevel bare rundt 60 til 80 % fulle.',
          'En gjennomgang fra 2022 av 35 studier fant at kreatin sammen med styrketrening ga rundt 1,1 kg mer fettfri masse enn trening alene, i alle aldre. Fettfri masse omfatter også vannet kreatin trekker inn i musklene, så ikke alt er ny muskel.',
          'Styrkegevinsten er mindre, men reell. En gjennomgang av 53 studier fant en liten økning i overkroppsstyrke, for eksempel i benkpress.',
          'Resultatene ser svakere ut for kvinner. I gjennomgangen fra 2022 fikk menn rundt 1,5 kg mer fettfri masse med kreatin. Hos kvinner var økningen liten og ikke statistisk tydelig.',
        ],
      },
      {
        heading: 'Hvor mye du bør ta',
        paragraphs: [
          'Du trenger ikke ladefase. Ta 3 til 5 g kreatinmonohydrat om dagen, så er musklene fylt opp på rundt fire uker.',
          'Ladefase betyr rundt 20 g om dagen, fordelt på fire doser à 5 g, i 5 til 7 dager. Etter det tar du 3 til 5 g om dagen. Det virker raskere, men gir ofte 1 til 3 kg ekstra vekt, mest vann. Mer enn 10 g på én gang kan gi vondt i magen.',
        ],
      },
      {
        heading: 'Er det trygt?',
        paragraphs: [
          'Hos friske folk har studier med opptil 30 g om dagen i så lenge som fem år vist at kreatin er trygt og tåles godt. Den eneste bivirkningen som går igjen, er vektøkning.',
          'Ved vanlige doser har forskningen ikke vist nyreskader hos friske. Kreatin kan gi høyere kreatinin på en blodprøve, og den verdien brukes til å sjekke nyrefunksjonen. Si fra til legen at du tar det.',
          'Frykten for hårtap kommer fra én liten studie fra 2009 av 20 rugbyspillere, der hormonet DHT steg. Den studien målte aldri håret. En studie fra 2025 som faktisk målte håret, fant ingen endring i DHT eller hår etter 12 uker. Den var liten og testet bare unge menn.',
        ],
      },
      {
        heading: 'Bør du ta det?',
        paragraphs: [
          'Kreatin er mest nyttig hvis du løfter eller gjør korte, harde tak. Eldre kan også ha nytte av det, men bare sammen med styrketrening. Kreatin alene gjør lite.',
          'Ta 3 til 5 g om dagen, og dropp ladefasen med mindre du vil ha raskere resultater. Snakk med legen først hvis du har nyresykdom eller en annen sykdom, er gravid eller bruker medisiner.',
        ],
      },
    ],
    sources: [
      { label: 'Kreider et al. (2017) ISSN position stand: safety and efficacy of creatine supplementation. J Int Soc Sports Nutr', url: 'https://doi.org/10.1186/s12970-017-0173-z' },
      { label: 'Antonio et al. (2021) Common questions and misconceptions about creatine supplementation. J Int Soc Sports Nutr', url: 'https://doi.org/10.1186/s12970-021-00412-w' },
      { label: 'Delpino et al. (2022) Creatine supplementation and lean body mass: systematic review and meta-analysis. Nutrition', url: 'https://doi.org/10.1016/j.nut.2022.111791' },
      { label: 'Lanhers et al. (2017) Creatine supplementation and upper limb strength performance: meta-analysis. Sports Medicine', url: 'https://doi.org/10.1007/s40279-016-0571-4' },
      { label: 'van der Merwe et al. (2009) Creatine supplementation and DHT to testosterone ratio in rugby players. Clin J Sport Med', url: 'https://doi.org/10.1097/JSM.0b013e3181b8b52f' },
      { label: 'Lak et al. (2025) Does creatine cause hair loss? A 12-week randomized controlled trial. J Int Soc Sports Nutr', url: 'https://doi.org/10.1080/15502783.2025.2495229' },
    ],
  },
  {
    slug: 'caffeine-before-training',
    category: 'health',
    title: 'Koffein før trening: hvor mye som faktisk hjelper',
    summary: 'Koffein gir et lite løft i styrke og utholdenhet. Her er en fornuftig dose, og hvordan du skåner søvnen.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hjelper det?',
        paragraphs: [
          'I mange studier, men ikke alle, gir koffein bedre prestasjon. Det gjelder muskulær utholdenhet, styrke, sprint og hopp. Tydeligst er effekten på utholdenhetstrening, og den ser ut til å gjelde både trente og utrente.',
          'For styrketrening er effekten liten. En gjennomgang av 10 styrkestudier fant at koffein økte 1RM litt. Effekten var tydelig for overkroppen, men ikke for beina.',
        ],
      },
      {
        heading: 'Hvor mye og når',
        paragraphs: [
          'Studier viser jevnt over effekt ved 3 til 6 mg per kg kroppsvekt, som regel tatt rundt 60 minutter før trening. Så lite som 2 mg per kg kan virke. Svært høye doser, rundt 9 mg per kg, gir flere bivirkninger uten tydelig ekstra effekt.',
          'Veier du 70 kg, er 3 mg per kg rundt 210 mg. Europeiske mattrygghetseksperter sier at enkeltdoser opptil rundt 200 mg, eller omtrent 3 mg per kg, ikke er noen sikkerhetsrisiko for friske voksne, heller ikke innen to timer før hard trening. Så start i nedre ende.',
          'Det er ikke avklart om de som drikker kaffe jevnlig, får mindre effekt. Én studie fant at effekten forsvant etter fire uker med daglig koffein. Andre studier så fortsatt effekt hos vanebrukere.',
        ],
      },
      {
        heading: 'Bivirkninger og søvn',
        paragraphs: [
          'Vanlige bivirkninger er hjertebank, uro, hodepine og dårlig søvn. Hvordan du reagerer, avhenger delvis av genene, så noen blir skjelvne av mye mindre.',
          'Koffein kan ødelegge søvnen lenge etter at du drakk det. I én studie ga 400 mg seks timer før leggetid fortsatt merkbart dårligere søvn. Europeiske mattrygghetseksperter påpeker at selv 100 mg nær leggetid kan påvirke søvnen hos noen voksne.',
          'Både EUs mattrygghetsorgan EFSA og amerikanske FDA regner opptil 400 mg om dagen som greit for de fleste friske voksne. Ifølge FDA er det omtrent to til tre store kopper kaffe (rundt 350 ml hver).',
          'Er du gravid, er grensen til EFSA 200 mg om dagen. Rent koffeinpulver er risikabelt: rundt 1200 mg inntatt raskt kan gi krampeanfall.',
        ],
      },
      {
        heading: 'Slik prøver du det',
        paragraphs: [
          'Start med rundt 2 til 3 mg per kg omtrent en time før trening, og kjenn etter hvordan det virker. Hold deg under 400 mg totalt per dag. Dropp koffein før trening hvis du trener om kvelden.',
          'Snakk med legen før du bruker koffein til trening hvis du har hjertesykdom eller en annen sykdom, er gravid eller bruker medisiner.',
        ],
      },
    ],
    sources: [
      { label: 'Guest et al. (2021) ISSN position stand: caffeine and exercise performance. J Int Soc Sports Nutr', url: 'https://doi.org/10.1186/s12970-020-00383-4' },
      { label: 'Grgic et al. (2018) Effects of caffeine intake on muscle strength and power: meta-analysis. J Int Soc Sports Nutr', url: 'https://doi.org/10.1186/s12970-018-0216-0' },
      { label: 'Drake et al. (2013) Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed. J Clin Sleep Med', url: 'https://doi.org/10.5664/jcsm.3170' },
      { label: 'EFSA NDA Panel (2015) Scientific opinion on the safety of caffeine. EFSA Journal', url: 'https://doi.org/10.2903/j.efsa.2015.4102' },
      { label: 'EFSA (topic page) Caffeine', url: 'https://www.efsa.europa.eu/en/topics/topic/caffeine' },
      { label: 'US FDA (consumer update) Spilling the beans: how much caffeine is too much?', url: 'https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much' },
    ],
  },
  {
    slug: 'hydration-basics',
    category: 'health',
    title: 'Væske: hvor mye du bør drikke når du trener',
    summary: 'Hvor mye du bør drikke hver dag og rundt øktene, tegn på at du har for lite væske, og når elektrolytter betyr noe.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hvor mye du bør drikke hver dag',
        paragraphs: [
          'NHS foreslår rundt 6 til 8 kopper eller glass drikke om dagen, men kaller det bare en pekepinn. Vann, lettmelk, te og kaffe teller. Maten gir deg også litt væske.',
          'Du trenger mer når det er varmt, ved lange perioder med aktivitet, når du er syk, og hvis du er gravid eller ammer. En enkel sjekk er urinen: lys gul betyr som regel at du drikker nok.',
        ],
      },
      {
        heading: 'Tegn på at du har for lite væske',
        paragraphs: [
          'Vanlige tegn er tørste, tørr munn, hodepine, svimmelhet eller tretthet, og mørk urin som lukter sterkt, eller at du tisser mindre enn vanlig.',
          'Drikk litt og litt, så bør du føle deg bedre. Søk medisinsk hjelp hvis du fortsatt blir svimmel når du reiser deg, hjertet hamrer eller du blir forvirret.',
        ],
      },
      {
        heading: 'Drikke rundt øktene',
        paragraphs: [
          'Start økta godt hydrert. Under trening er det vanlige målet å ikke svette ut mer enn rundt 2 % av kroppsvekten. Større tap kan gå ut over utholdenheten, særlig i varmen. Veier du 70 kg, er 2 % lik 1,4 kg.',
          'Hvor mye folk svetter, varierer mye, fra rundt 0,5 til 1,9 liter i timen. Det finnes altså ingen fasit. Vei deg før og etter en vanlig økt, og trekk fra det du drakk. Forskjellen er omtrent det du svettet ut.',
          'Tørste er ikke et veldig presist mål under trening, men ikke tving i deg mye mer enn du svetter ut. For mye drikke kan tynne ut natriumet i blodet. Det kalles hyponatremi. Det er sjeldent, men alvorlig.',
        ],
      },
      {
        heading: 'Elektrolytter, og hva du bør gjøre',
        paragraphs: [
          'Sportsdrikk med elektrolytter og karbohydrater kan slå vanlig vann i noen situasjoner, som lange eller svært svette økter. Folk mister ulike mengder salt i svetten, så en personlig plan fungerer bedre enn en fast regel.',
          'Drikk jevnt gjennom dagen, hold urinen lys og ta med vann på treningssenteret. Mister du mye vekt i svette på øktene, drikk mer og vurder elektrolytter.',
          'Har du vært syk med oppkast eller diaré, spør på apoteket om væskeerstatning.',
        ],
      },
    ],
    sources: [
      { label: 'NHS (2023) Water, drinks and your health', url: 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/' },
      { label: 'NHS Dehydration', url: 'https://www.nhs.uk/conditions/dehydration/' },
      { label: 'Sawka et al. / ACSM (2007) Position stand: exercise and fluid replacement. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/mss.0b013e31802ca597' },
      { label: 'Belval et al. (2019) Practical hydration solutions for sports. Nutrients', url: 'https://doi.org/10.3390/nu11071550' },
    ],
  },
  {
    slug: 'lose-fat-keep-muscle',
    category: 'health',
    title: 'Gå ned i fett uten å miste muskler',
    summary: 'Fortsett å løfte, spis rikelig med protein og gå sakte ned i vekt, så beholder du musklene mens du kutter.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hold underskuddet moderat',
        paragraphs: [
          'For å gå ned i fett må du spise mindre enn du forbrenner, men et stort underskudd gjør det vanskeligere å beholde musklene. En gjennomgang fra 2022 fant at et underskudd på rundt 500 kcal om dagen var nok til å stoppe økningen i fettfri masse. Den anbefalte å holde seg under det hvis du vil beskytte musklene.',
          'Sikt mot å gå ned rundt 0,5 til 1 % av kroppsvekten i uka. Veier du 80 kg, er det omtrent 0,4 til 0,8 kg i uka.',
          'Saktere kan være bedre. I en studie av toppidrettsutøvere fikk de som gikk ned rundt 0,7 % i uka, mer fettfri masse mens de slanket seg. De som gikk raskere ned, fikk ikke det.',
        ],
      },
      {
        heading: 'Fortsett å løfte',
        paragraphs: [
          'Styrketrening gir kroppen en grunn til å beholde musklene mens du slanker deg. Hos eldre med fedme hindret styrketrening i tillegg til diett rundt 93 % av muskeltapet man så med diett alene, med like stort fettap. Den gjennomgangen tok bare med seks studier.',
          'Styrken kan også holde seg. Den samme gjennomgangen fra 2022 fant like stor styrkefremgang med og uten kaloriunderskudd, selv når økningen i fettfri masse var mindre.',
        ],
      },
      {
        heading: 'Spis mer protein',
        paragraphs: [
          'For muskelvekst flater gevinsten ut ved rundt 1,6 g protein per kg kroppsvekt om dagen, men det øvre området går opp til rundt 2,2 g. Du ser ut til å trenge mer protein når du spiser mindre, så sikt mot den øvre enden i et underskudd. Veier du 75 kg, er det rundt 165 g.',
          'I én studie hadde unge menn et bratt underskudd på 40 % og trente hardt. De som spiste 2,4 g per kg i stedet for 1,2 g, fikk rundt 1,2 kg mer fettfri masse og mistet mer fett på fire uker.',
        ],
      },
      {
        heading: 'Slik setter du det sammen',
        paragraphs: [
          'Spis rundt 500 kcal eller mindre under behovet ditt om dagen, og sikt mot å gå ned 0,5 til 1 % av kroppsvekten i uka. Fortsett med den vanlige styrketreningen, og dra proteinet opp mot 2,2 g per kg. Faller løftene kraftig, sett ned tempoet.',
          'Har du en sykdom, er gravid eller bruker medisiner som påvirker matlyst eller blodsukker, snakk med legen før du slanker deg.',
        ],
      },
    ],
    sources: [
      { label: 'Murphy & Koehler (2022) Energy deficiency impairs resistance training gains in lean mass but not strength. Scand J Med Sci Sports', url: 'https://doi.org/10.1111/sms.14075' },
      { label: 'Helms et al. (2014) Evidence-based recommendations for natural bodybuilding contest preparation. J Int Soc Sports Nutr', url: 'https://doi.org/10.1186/1550-2783-11-20' },
      { label: 'Garthe et al. (2011) Effect of two different weight-loss rates on body composition and strength in elite athletes. IJSNEM', url: 'https://doi.org/10.1123/ijsnem.21.2.97' },
      { label: 'Sardeli et al. (2018) Resistance training prevents muscle loss induced by caloric restriction in obese elderly. Nutrients', url: 'https://doi.org/10.3390/nu10040423' },
      { label: 'Morton et al. (2018) Protein supplementation and resistance training gains: meta-analysis. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2017-097608' },
      { label: 'Helms et al. (2014) Dietary protein during caloric restriction in resistance-trained lean athletes. IJSNEM', url: 'https://doi.org/10.1123/ijsnem.2013-0054' },
      { label: 'Longland et al. (2016) Higher vs lower dietary protein during an energy deficit with intense exercise. Am J Clin Nutr', url: 'https://doi.org/10.3945/ajcn.115.119339' },
    ],
  },
  {
    slug: 'strength-training-older-adults',
    category: 'health',
    title: 'Styrketrening når du blir eldre',
    summary: 'Det er aldri for sent å bli sterkere. Styrketrening hjelper eldre å holde seg sterke, stødige og selvstendige.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Hva som skjer med musklene når vi blir eldre',
        paragraphs: [
          'Sarkopeni er et gradvis tap av muskelstyrke og muskelmasse. Det er vanlig i høy alder, men kan starte tidligere. Fagfolk regner nå lav styrke som det viktigste tegnet.',
          'Langtidsstudier av folk rundt 75 år viser at muskelmassen faller med omtrent 0,6 til 1 % i året. Styrken faller raskere, med rundt 2,5 til 4 % i året. Å miste styrke henger tettere sammen med funksjonsnedsettelse og tidlig død enn å miste muskelmasse.',
        ],
      },
      {
        heading: 'Hva styrketrening gjør',
        paragraphs: [
          'Styrketrening virker i alle aldre. En gjennomgang av 49 studier av voksne over 50 fant i snitt rundt 1,1 kg mer fettfri masse. Mer treningsvolum ga større fremgang.',
          'I en kjent liten studie trente ti skrøpelige sykehjemsbeboere rundt 90 år tung styrketrening i åtte uker. De ni som fullførte, mer enn doblet beinstyrken i snitt, og de gikk bedre.',
          'Trening hjelper også mot fall. En stor Cochrane-gjennomgang fant at treningsprogrammer kuttet antall fall med rundt 23 %. Programmer som blander balanse og styrke, kuttet dem trolig med rundt en tredjedel. Dokumentasjonen for styrketrening alene er mer usikker.',
        ],
      },
      {
        heading: 'Hvor mye, og hvordan du starter trygt',
        paragraphs: [
          'WHO anbefaler voksne muskelstyrkende trening minst 2 dager i uka. For eldre kommer variert aktivitet som blander balanse og styrke, 3 eller flere dager i uka, i tillegg for å forebygge fall.',
          'Begynn der du er, og øk sakte. All aktivitet er bedre enn ingen. I studier på fallforebygging var bivirkningene stort sett små vondter og strekk.',
          'Snakk med lege før du begynner hvis du ikke har trent på en stund eller har en sykdom.',
        ],
      },
      {
        heading: 'Hvor du kan begynne',
        paragraphs: [
          'Tren de store muskelgruppene minst to ganger i uka, og legg til balansetrening som å stå på ett bein eller tai chi. Knebøy ned til en stol, step-up, roing og push-ups mot veggen er enkle steder å starte.',
          'Hjelper du en forelder eller en eldre slektning, start lett, ha fokus på god teknikk og gled dere over små fremskritt. Det går an å bli sterkere selv i 90-årene.',
        ],
      },
    ],
    sources: [
      { label: 'Cruz-Jentoft et al. (2019) Sarcopenia: revised European consensus on definition and diagnosis. Age and Ageing', url: 'https://doi.org/10.1093/ageing/afy169' },
      { label: 'Mitchell et al. (2012) Sarcopenia, dynapenia and the impact of advancing age on muscle size and strength. Front Physiol', url: 'https://doi.org/10.3389/fphys.2012.00260' },
      { label: 'Peterson et al. (2011) Influence of resistance exercise on lean body mass in aging adults: meta-analysis. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181eb6265' },
      { label: 'Fiatarone et al. (1990) High-intensity strength training in nonagenarians. JAMA', url: 'https://doi.org/10.1001/jama.1990.03440220053029' },
      { label: 'Sherrington et al. (2019) Exercise for preventing falls in older people living in the community. Cochrane Database Syst Rev', url: 'https://doi.org/10.1002/14651858.CD012424.pub2' },
      { label: 'Fragala et al. (2019) Resistance training for older adults: NSCA position statement. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000003230' },
      { label: 'Bull et al. (2020) WHO 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
      { label: 'NHS Physical activity guidelines for older adults', url: 'https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-older-adults/' },
    ],
  },
]
