import type { HelpArticle } from '../../help-content'

export const MINDSET_ARTICLES: HelpArticle[] = [
  {
    slug: 'low-motivation',
    category: 'mindset',
    title: 'Når motivasjonen er lav',
    summary: 'Måter å holde det gående på de dagene du ikke har lyst.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Motivasjonen kommer etter at du starter',
        paragraphs: [
          'Sikt på å komme i gang, ikke på å føle deg klar. De fleste kjenner ikke på motivasjon før de starter. Den dukker ofte opp etter noen minutter.',
          'Gjør første steg bitte lite: ta på deg treningstøyet, eller lov deg selv bare én øvelse. Du kan stoppe der om du fortsatt vil.',
        ],
      },
      {
        heading: 'Gjør det lettere å komme seg av gårde',
        paragraphs: [
          'Tren på de samme tidene hver uke. Da blir det en rutine og ikke et valg du må ta hver dag.',
          'Bruk maler så du slipper å planlegge på stedet, og hold øktene korte når hverdagen er travel. En økt på 20 minutter som blir gjort, slår en på 90 minutter som du dropper.',
          'Se på Fremgang-siden. Å se kurven gå opp over flere måneder motiverer mer enn en enkelt dag.',
        ],
      },
      {
        heading: 'Når det er mer enn en dårlig periode',
        paragraphs: [
          'Kanskje har du mistet interessen for det meste, følt deg nedfor de fleste dager i mer enn to uker, eller slitt med søvn, matlyst eller håp. Det kan være depresjon, og det kan behandles. Snakk med fastlegen din.',
        ],
      },
    ],
    sources: [
      { label: 'NHS — Depression in adults: symptoms', url: 'https://www.nhs.uk/mental-health/conditions/depression-in-adults/symptoms/' },
    ],
  },
  {
    slug: 'back-after-a-break',
    category: 'mindset',
    title: 'Tilbake etter en pause',
    summary: 'Slik kommer du tilbake til treningen uten å skade deg eller miste motet.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Start lettere enn du tror',
        paragraphs: [
          'Styrken kommer raskere tilbake enn den tok å bygge første gang, men ledd og sener trenger også tid. De første øktene bruker du tydelig lettere vekter enn før og færre sett. La den første uka føles lett.',
          'Regn med litt støle muskler den første uka. Det går fort over når du trener jevnlig igjen.',
        ],
      },
      {
        heading: 'Bygg deg opp over noen uker',
        paragraphs: [
          'Legg på vekt eller et sett hver økt så lenge teknikken holder. Hvor fort de gamle tallene kommer tilbake, kommer an på hvor lang pausen var. Etter en kort pause kan det ta noen uker. Etter en lang pause tar det lengre tid.',
          'En pause er ikke tapt fremgang. Å komme tilbake er den vanen som betyr mest gjennom et helt liv med trening.',
        ],
      },
    ],
    sources: [],
  },
  {
    slug: 'gym-anxiety',
    category: 'mindset',
    title: 'Nervøs på treningssenteret? Du er ikke alene',
    summary: 'Det er vanlig å være nervøs på treningssenteret. En plan, et rolig tidspunkt og litt øving gjør det lettere.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'En helt vanlig følelse',
        paragraphs: [
          'Hvis det knyter seg i magen når du går inn på treningssenteret, er du i godt selskap. Mange kjenner på uro ved å begynne på et senter, særlig hvis de aldri har vært medlem før.',
          'Forskere som studerer dette, beskriver treningsangst som en forståelig reaksjon på et travelt og ukjent sted. Det er ikke et tegn på at noe er galt med deg.',
        ],
      },
      {
        heading: 'Færre ser på deg enn du tror',
        paragraphs: [
          'Vi har en tendens til å overvurdere hvor mye andre legger merke til hvordan vi ser ut og hva vi gjør. Psykologer kaller det spotlighteffekten.',
          'Nervene dine får hver tabbe til å føles stor. For alle andre er du mest sannsynlig bare enda en som tar et sett, mens de er opptatt med sitt eget.',
        ],
      },
      {
        heading: 'Fjern gjettingen',
        paragraphs: [
          'Mye av stresset kommer av å ikke vite hva du skal gjøre. Velg en mal før du drar hjemmefra. Da går du inn og vet første øvelse, antall sett og antall repetisjoner.',
          'Gjør planen konkret: hvilke dager, hvilket klokkeslett, og hva du gjør hvis maskinen din er opptatt. Studier viser at slike hvis-så-planer hjelper folk å gjennomføre treningen, selv om effekten er moderat.',
        ],
      },
      {
        heading: 'Gjør det lettere for deg selv',
        paragraphs: [
          'Å trene på et roligere tidspunkt, bruke hodetelefoner eller ta med en venn er gode måter å komme i gang på. Forskere foreslår dette for folk som føler seg skremt av treningssenteret.',
          'Bruk det som et startpunkt, ikke et gjemmested. Målet er at senteret skal føles litt mer som ditt sted hver gang du er der.',
          'Planlegg økta, velg et rolig tidspunkt, start med øvelser du kan, og tell det å møte opp som seieren.',
        ],
      },
    ],
    sources: [
      { label: 'Quinn (2026) Understanding social gym intimidation and anxiety using the power-threat-meaning framework. Frontiers in Sports and Active Living', url: 'https://doi.org/10.3389/fspor.2026.1712367' },
      { label: 'Gilovich, Medvec & Savitsky (2000) The spotlight effect in social judgment. Journal of Personality and Social Psychology', url: 'https://doi.org/10.1037/0022-3514.78.2.211' },
      { label: 'Bélanger-Gravel, Godin & Amireault (2013) A meta-analytic review of the effect of implementation intentions on physical activity. Health Psychology Review', url: 'https://doi.org/10.1080/17437199.2011.560095' },
    ],
  },
  {
    slug: 'building-a-training-habit',
    category: 'mindset',
    title: 'Bygg en treningsvane som varer',
    summary: 'Vaner dannes når du gjentar det samme i samme situasjon. Slik gjør du treningen automatisk.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Vaner tar mer enn 21 dager',
        paragraphs: [
          'Regn med rundt to måneder. I en kjent studie gjentok folk en enkel daglig handling i samme situasjon i 12 uker. I snitt tok det rundt 66 dager før den føltes nesten automatisk.',
          'Spredningen var enorm, fra 18 til 254 dager. Føles treningen fortsatt tung å komme i gang med etter en måned, er ingenting galt. Du er bare midt i prosessen.',
        ],
      },
      {
        heading: 'Jevnhet slår intensitet',
        paragraphs: [
          'En studie av nye medlemmer på treningssenter så på hva som ga en sterkere treningsvane. Jevn trening, en enkel rutine og det å trives hjalp alle sammen. I den gruppa dannet vanen seg gjerne etter rundt seks uker med trening minst fire ganger i uka.',
          'Det er én studie, så se på tallene som en grov pekepinn. Lærdommen er tydeligere enn tallet: en økt du klarer å gjenta, slår en heroisk økt du gruer deg til.',
        ],
      },
      {
        heading: 'Knytt treningen til noe fast',
        paragraphs: [
          'Vaner vokser når den samme handlingen følger det samme signalet. Knytt økta til noe som allerede er i dagen din, som rett etter jobb eller etter at du har levert barna.',
          'Skriv planen ut: «Hvis det er mandag klokka 17.30, drar jeg på trening.» Forskning på mange slags mål viser at slike hvis-så-planer hjelper folk å gjøre det de har tenkt.',
        ],
      },
      {
        heading: 'Det går fint å droppe én gang',
        paragraphs: [
          'I vanestudien satte én glipp ikke folk nevneverdig tilbake. Det viktige er å komme i gang igjen ved neste mulighet.',
          'Sett et ukesmål du klarer også i en travel uke, og knytt det til et fast tidspunkt. Hold øktene enkle med en mal. Unngå å droppe to ganger på rad hvis du kan.',
        ],
      },
    ],
    sources: [
      { label: 'Lally et al. (2010) How are habits formed: Modelling habit formation in the real world. European Journal of Social Psychology', url: 'https://doi.org/10.1002/ejsp.674' },
      { label: 'Gardner, Lally & Wardle (2012) Making health habitual. British Journal of General Practice', url: 'https://doi.org/10.3399/bjgp12X659466' },
      { label: 'Kaushal & Rhodes (2015) Exercise habit formation in new gym members: a longitudinal study. Journal of Behavioral Medicine', url: 'https://doi.org/10.1007/s10865-015-9640-7' },
      { label: 'Gollwitzer & Sheeran (2006) Implementation intentions and goal achievement: a meta-analysis. Advances in Experimental Social Psychology', url: 'https://doi.org/10.1016/S0065-2601(06)38002-1' },
    ],
  },
  {
    slug: 'comparing-yourself-on-social-media',
    category: 'mindset',
    title: 'Når du sammenligner deg med andre på nett',
    summary: 'Treningsinnhold i feeden kan få deg til å føle deg verre i egen kropp. Din egen fremgang er den sammenligningen som teller.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Hvorfor scrolling kan svi',
        paragraphs: [
          'Treningsinnlegg kan få deg til å føle deg verre, selv når de er ment å motivere. I ett forsøk følte kvinner som så på «fitspiration»-bilder på Instagram seg verre i kroppen og i humøret enn kvinner som så på reisebilder. Effekten kom av at de sammenlignet utseendet sitt med personene på bildene.',
          'En annen studie fant at bilder av atletiske idealkropper også økte misnøyen med egen kropp. De fikk ikke folk til å trene noe hardere etterpå.',
        ],
      },
      {
        heading: 'Det du ser er ofte redigert',
        paragraphs: [
          'I en studie av tenåringsjenter svekket retusjerte selfier på Instagram kroppsbildet mer enn originalbildene. Jentene la merke til filtre, men endringer i kroppsformen gikk stort sett ubemerket hen.',
          'Lys, vinkler, posering, pump og redigering former et bilde. Du sammenligner deg selv en vanlig dag med noens beste bilde.',
        ],
      },
      {
        heading: 'Hvor sterk er sammenhengen?',
        paragraphs: [
          'Gjennomganger av mange studier finner en liten, men reell sammenheng mellom bruk av sosiale medier og bekymring for kroppen. Sammenhengen ser sterkere ut når folk bruker sosiale medier med fokus på utseende, som å se på og legge ut bilder av kropper.',
          'Det meste av denne forskningen viser sammenhenger, så den kan ikke bevise årsak og virkning. Likevel er det fornuftig å legge merke til hvordan enkelte kontoer får deg til å føle deg, og gjøre noe med det.',
        ],
      },
      {
        heading: 'Sammenlign deg med deg selv',
        paragraphs: [
          'Den eneste rettferdige sammenligningen er med deg selv for noen måneder siden. Fremgangsgrafene og dagboka viser hva kroppen din klarer nå. Det sier mer enn hvordan den ser ut på et bilde.',
          'Demp eller slutt å følge kontoer som får deg til å føle deg verre, og følg kontoer som lærer deg noe eller får deg til å le. Legg merke til om du scroller før trening, og om det hjelper.',
          'Hvis tanker om kroppen eller sammenligning går ut over matlyst, søvn, humør eller hverdagen, snakk med en lege eller en psykolog.',
        ],
      },
    ],
    sources: [
      { label: 'Tiggemann & Zaccardo (2015) "Exercise to be fit, not skinny": The effect of fitspiration imagery on women’s body image. Body Image', url: 'https://doi.org/10.1016/j.bodyim.2015.06.003' },
      { label: 'Robinson et al. (2017) Idealised media images: The effect of fitspiration imagery on body satisfaction and exercise behaviour. Body Image', url: 'https://doi.org/10.1016/j.bodyim.2017.06.001' },
      { label: 'Kleemans et al. (2018) Picture perfect: The direct effect of manipulated Instagram photos on body image in adolescent girls. Media Psychology', url: 'https://doi.org/10.1080/15213269.2016.1257392' },
      { label: 'Saiphoo & Vahedi (2019) A meta-analytic review of the relationship between social media use and body image disturbance. Computers in Human Behavior', url: 'https://doi.org/10.1016/j.chb.2019.07.028' },
      { label: 'Holland & Tiggemann (2016) A systematic review of the impact of social networking sites on body image and disordered eating outcomes. Body Image', url: 'https://doi.org/10.1016/j.bodyim.2016.02.008' },
    ],
  },
  {
    slug: 'setting-goals-that-keep-you-going',
    category: 'mindset',
    title: 'Mål som holder deg i gang',
    summary: 'Mål hjelper deg å trene mer, men typen mål betyr noe. Fokuser på det du gjør, ikke bare på resultatet.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Mål hjelper',
        paragraphs: [
          'Det lønner seg å ha et mål. En gjennomgang av 45 studier fant at folk som satte seg mål for fysisk aktivitet, ble tydelig mer aktive enn de som ikke gjorde det. En bredere gjennomgang av mange helsevaner fant en mindre, men pålitelig effekt.',
          'Spørsmålet er hva slags mål.',
        ],
      },
      {
        heading: 'Fokuser på prosessen',
        paragraphs: [
          'Et resultatmål handler om utfallet, som å nå et bestemt tall på vekta. Et prosessmål handler om det du gjør, som tre økter denne uka eller rett rygg på hver knebøy.',
          'I en gjennomgang av idrettsstudier hadde prosessmål klart størst effekt på prestasjonen, og de ga også bedre selvtillit. Resultatmål gjorde lite.',
          'Den forskningen gjelder idrett, ikke nybegynnere på treningssenteret, men tanken holder: styr det du kan styre.',
        ],
      },
      {
        heading: 'SMART er ikke den eneste veien',
        paragraphs: [
          'SMART-mål (spesifikke, målbare, oppnåelige, realistiske og tidsbestemte) er overalt. Forskere påpeker at forkortelsen ikke bygger på solid forskning. Veldig stramme mål kan gi press, særlig når du er ny.',
          'I en liten gåstudie kjente de med SMART-mål mer press. De med åpne mål, som «se hvor langt jeg klarer å gå», følte at de gjorde det bedre og hadde mer lyst til å gjøre det igjen.',
          'Begge kan fungere. Er du ny, kan et åpent mål ta bort presset. Når treningen har blitt rutine, gir et konkret mål deg noe å strekke deg etter.',
        ],
      },
      {
        heading: 'Få målene til å virke for deg',
        paragraphs: [
          'I den bredere gjennomgangen virket mål bedre når de var utfordrende, og når folk delte dem med andre. Det kan hjelpe å fortelle det til en venn eller trene sammen.',
          'Sett et ukesmål for antall økter som du klarer i en vanlig uke. Legg til ett lite prosessmål per økt, og ha et mer langsiktig mål i bakhodet. La fremgangsgrafene vise deg resultatene.',
        ],
      },
    ],
    sources: [
      { label: 'McEwan et al. (2016) The effectiveness of multi-component goal setting interventions for changing physical activity behaviour: a systematic review and meta-analysis. Health Psychology Review', url: 'https://doi.org/10.1080/17437199.2015.1104258' },
      { label: 'Epton et al. (2017) Unique effects of setting goals on behavior change: systematic review and meta-analysis. Journal of Consulting and Clinical Psychology', url: 'https://doi.org/10.1037/ccp0000260' },
      { label: 'Williamson et al. (2022) The performance and psychological effects of goal setting in sport: a systematic review and meta-analysis. International Review of Sport and Exercise Psychology', url: 'https://doi.org/10.1080/1750984X.2022.2116723' },
      { label: 'Swann et al. (2023) The (over)use of SMART goals for physical activity promotion: a narrative review and critique. Health Psychology Review', url: 'https://doi.org/10.1080/17437199.2021.2023608' },
      { label: 'Swann et al. (2020) Comparing the effects of goal types in a walking session with healthy adults: preliminary evidence for open goals in physical activity. Psychology of Sport and Exercise', url: 'https://doi.org/10.1016/j.psychsport.2019.01.003' },
    ],
  },
]
