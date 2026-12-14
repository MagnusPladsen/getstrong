import type { HelpArticle } from '../../help-content'

export const TECHNIQUE_ARTICLES: HelpArticle[] = [
  {
    slug: 'control-beats-heavy',
    category: 'technique',
    title: 'Kontrola wygrywa z ciężarem: wyciśnij więcej z każdego powtórzenia',
    summary: 'Lżejszy ciężar podnoszony powoli i czysto buduje więcej niż ciężki, którym rzucasz.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Walcz z grawitacją, nie rzucaj ciężarem',
        paragraphs: [
          'Mięśnie rosną od pracy, którą wykonują, a nie od liczby na talerzu. Kiedy bujasz ciężarem, odbijasz go albo szarpiesz, część pracy przejmuje rozpęd i inne partie ciała. Mięsień, który chciałeś trenować, dostaje jej mniej.',
          'Traktuj każde powtórzenie jak walkę z grawitacją. Podnoś pod kontrolą, opuszczaj pod kontrolą i trzymaj napięcie na mięśniu przez cały ruch.',
        ],
      },
      {
        heading: 'Lżejsze ciężary też budują mięśnie',
        paragraphs: [
          'Przegląd 21 badań wykazał, że lżejsze obciążenia (60% maksa lub mniej) budowały tyle samo mięśni co ciężkie, o ile serie kończono blisko upadku mięśniowego.',
          'Ciężkie obciążenia są lepsze w jednym: w sile maksymalnej na jedno powtórzenie. Jeśli zależy ci na mięśniach i sile na co dzień, wystarczy ciężar, który czysto podniesiesz 8 do 15 razy. Taki ciężar jest też łagodniejszy dla stawów i ścięgien.',
          'Dokładanie ciężaru kosztem techniki daje ci ryzyko, a nie dodatkowy wzrost.',
        ],
      },
      {
        heading: 'Powoli w dół',
        paragraphs: [
          'Opuszczanie ciężaru to połowa pracy. Nie pozwól mu opaść. Opuszczaj go przez około 2 do 3 sekund, poczuj rozciągnięcie na dole i dopiero wtedy podnieś.',
          'Mięśnie są najsilniejsze podczas opuszczania. Dobry trening tej fazy wiąże się z większymi przyrostami siły i masy.',
          'Powoli nie znaczy bardzo powoli. Powtórzenia trwające od pół sekundy do około 8 sekund budują mięśnie mniej więcej tak samo. Bardzo wolne powtórzenia, po 10 sekund lub dłużej, wydają się działać gorzej. Chodzi o kontrolę, nie o ślimacze tempo.',
        ],
      },
      {
        heading: 'Jak to wygląda w praktyce',
        paragraphs: [
          'Podnoś przez około 1 do 2 sekund, opuszczaj przez około 2 do 3 sekund. Pracuj w pełnym zakresie, nad którym masz kontrolę. Bez odbijania się z dołu.',
          'Wybierz ciężar, z którym zrobisz 8 do 15 czystych powtórzeń. Ostatnie 1 do 3 powinny być ciężkie, ale technika ma wyglądać jak w pierwszym. Nie musisz dochodzić do upadku mięśniowego.',
          'Kiedy technika się sypie, seria się kończy. Na następnym treningu spróbuj zrobić jedno czyste powtórzenie więcej, zanim dołożysz ciężaru.',
        ],
      },
      {
        heading: 'Dźwiganie dla ego nikomu nie imponuje',
        paragraphs: [
          'Każdy, kto trenuje od kilku lat, przekonał się o tym, zwykle na własnej skórze. Taka osoba od razu odróżni ciężkie, niechlujne powtórzenie od kontrolowanego, i to kontrolowane szanuje.',
          'Zostaw ego w szatni. Ten, kto podnosi mniej, ale z idealną techniką, za kilka lat wciąż będzie trenował i wciąż robił postępy.',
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
    title: 'Jak się rozgrzać',
    summary: 'Krótka rozgrzewka, która przygotuje cię do dźwigania bez marnowania czasu.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Po co się rozgrzewać',
        paragraphs: [
          'Rozgrzewka pomaga ci lepiej trenować. Przegląd 32 badań wykazał, że poprawiała wyniki w większości badanych testów, a niewiele wskazuje na to, by kiedykolwiek szkodziła.',
          'Daje ci też kilka minut, żeby sprawdzić, jak dziś czuje się twoje ciało, zanim ciężary zrobią się duże.',
        ],
      },
      {
        heading: 'Prosta rozgrzewka',
        paragraphs: [
          'Zacznij od 5 do 10 minut lekkiego cardio, na przykład szybkiego marszu, truchtu albo rowerka. Rób to, aż poczujesz ciepło i zaczniesz oddychać trochę szybciej.',
          'Potem porusz stawami, których będziesz używać: wymachy nóg, krążenia bioder, krążenia ramion, przysiady lub wykroki bez obciążenia.',
          'Na koniec zrób 1 lub 2 lżejsze serie pierwszego ćwiczenia. Na przykład połowa ciężaru roboczego na 8 do 10 powtórzeń, a potem trochę więcej na kilka powtórzeń.',
        ],
      },
      {
        heading: 'Długie rozciąganie zostaw na później',
        paragraphs: [
          'Długie rozciąganie statyczne tuż przed treningiem siłowym może na chwilę obniżyć twoją siłę. W rozgrzewce używaj rozciągania dynamicznego. Długie przytrzymania zostaw na po treningu albo na osobną sesję.',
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
    title: 'Jak oddychać i usztywniać tułów przy ciężkich bojach',
    summary: 'Dlaczego wstrzymany oddech pomaga w ciężkich seriach, jak się usztywnić i kto powinien raczej oddychać w trakcie ruchu.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Co daje usztywnienie',
        paragraphs: [
          'Usztywnienie tułowia to wzięcie dużego wdechu i napięcie wokół niego mięśni brzucha, zanim ruszysz ciężar. Wstrzymanie tego oddechu przy zamkniętej głośni to manewr Valsalvy.',
          'Przegląd z 2013 roku wykazał, że takie wstrzymanie oddechu podnosi ciśnienie w jamie brzusznej. To ciśnienie może pomagać utrzymać sztywny kręgosłup i tułów pod dużym obciążeniem.',
        ],
      },
      {
        heading: 'Kiedy oddychać',
        paragraphs: [
          'W ciężkiej serii przed każdym powtórzeniem weź wdech i się usztywnij. Dotyczy to bojów zaczynanych z góry, jak przysiad, i z podłogi, jak martwy ciąg. Trzymaj napięcie przez najtrudniejszą część powtórzenia. Potem zrób wydech na końcu i przygotuj się do następnego.',
          'Ten sam przegląd zauważa, że krótkiego wstrzymania oddechu trudno uniknąć powyżej około 80% maksa albo gdy lżejsza seria zbliża się do upadku mięśniowego. W seriach rozgrzewkowych i małych ćwiczeniach, jak uginanie ramion, po prostu oddychaj równo: wydech przy podnoszeniu, wdech przy opuszczaniu.',
        ],
      },
      {
        heading: 'Ciśnienie krwi i kto powinien uważać',
        paragraphs: [
          'Ciśnienie krwi mocno rośnie przy ciężkim dźwiganiu. W małym badaniu z 1985 roku na pięciu doświadczonych kulturystach średni szczyt podczas ciężkiego wypychania nogami obiema nogami sięgnął 320/250 mmHg. Część tego wzrostu wynikała ze wstrzymania oddechu.',
          'W innym małym badaniu sportowcy robili maksymalne wypychanie nogami na dwa sposoby. Przy pełnym wstrzymaniu oddechu średni szczyt wynosił około 311/284 mmHg, a przy powolnym wydechu około 198/175 mmHg.',
          'Jeśli masz nadciśnienie, zwłaszcza źle kontrolowane, odpuść bardzo ciężkie boje i nie wstrzymuj oddechu. Rób wydech przy podnoszeniu lub wypychaniu, a wdech przy opuszczaniu. Jeśli masz nadciśnienie albo chorobę serca, porozmawiaj z lekarzem, zanim zaczniesz dźwigać ciężko.',
        ],
      },
      {
        heading: 'Co robić',
        paragraphs: [
          'W ciężkich seriach przysiadów, martwego ciągu i wyciskań duży wdech i mocne usztywnienie to normalna i przydatna rzecz. Przegląd nie potwierdził ryzyka zdrowotnego usztywniania u zdrowych osób, choć badań jest niewiele.',
          'W lżejszych seriach, na maszynach i przy małych mięśniach rób wydech przy wysiłku, a wdech w drodze w dół. Używaj minutnika przerwy, żeby uspokoić oddech przed kolejną serią.',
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
    title: 'Pełny zakres ruchu czy niepełne powtórzenia',
    summary: 'Co badania mówią o zakresie ruchu dla mięśni i siły oraz gdzie pasują niepełne powtórzenia.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Pełny zakres to bezpieczny wybór',
        paragraphs: [
          'W większości ćwiczeń pracuj w pełnym zakresie. Metaanaliza 16 badań z 2021 roku wykazała, że trening w pełnym zakresie dawał więcej siły niż trening w niepełnym zakresie. Dawał też więcej mięśni w nogach.',
          'Metaanaliza z 2023 roku również przemawiała za pełnym zakresem w większości wyników, ale różnice były od znikomych do małych. Pełny zakres wygrywa, tylko nie jakąś wielką przewagą.',
        ],
      },
      {
        heading: 'Jesteś silny w zakresie, który trenujesz',
        paragraphs: [
          'Przyrosty siły zwykle dotyczą tej części ruchu, którą ćwiczysz. Jeśli robisz tylko ćwierćprzysiady, to ćwierćprzysiad poprawi się bardziej niż głęboki przysiad.',
          'To kolejny powód, żeby w głównych bojach pracować w pełnym zakresie. Dzięki temu jesteś silny w całym ruchu, a nie tylko w jego łatwej części.',
        ],
      },
      {
        heading: 'A co z niepełnymi powtórzeniami w rozciągnięciu?',
        paragraphs: [
          'To powtórzenia robione tylko w rozciągniętej części ruchu, na przykład w dolnej połowie wspięcia na palce. Kilka małych badań wykazało, że budowały tyle samo mięśni co pełne powtórzenia albo więcej, na przykład w łydkach i udach.',
          'Duże badanie z 2025 roku, z udziałem około 300 osób w 15 ośrodkach, wykazało, że pełne powtórzenia i niepełne w rozciągnięciu dawały praktycznie takie same przyrosty ramion i ud. To przydatna opcja, a nie droga na skróty.',
          'Niepełne powtórzenia tylko w krótkiej, łatwej części ruchu wyglądają na mniej przydatne dla wzrostu. W jednym badaniu z prostowaniem nóg ta grupa urosła mniej niż grupy trenujące w pozycji rozciągnięcia.',
        ],
      },
      {
        heading: 'Co robić',
        paragraphs: [
          'W większości ćwiczeń pracuj w pełnym zakresie, nad którym masz kontrolę. Schodź tak nisko, jak pozwala ci mobilność, bez utraty pozycji.',
          'Jeśli staw boli na końcu zakresu, krótszy zakres to rozsądny wybór. Jeden z przeglądów wymienia kontuzję i osobiste preferencje jako dobre powody, by robić niepełne powtórzenia.',
          'Chcesz spróbować niepełnych powtórzeń w rozciągnięciu? Sprawdź je w jednym ćwiczeniu, na przykład we wspięciach na palce albo prostowaniu nóg, i zanotuj to w dzienniku, żeby móc porównać.',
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
    title: 'Wolne ciężary czy maszyny: co wybrać?',
    summary: 'Wolne ciężary i maszyny budują podobnie dużo mięśni i siły. Oto jak wybrać.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Co mówią badania',
        paragraphs: [
          'Jedno i drugie działa mniej więcej tak samo. Metaanaliza z 2023 roku objęła 13 badań z udziałem ponad 1000 dorosłych, którzy trenowali co najmniej 6 tygodni. W bezpośrednim porównaniu wolne ciężary i maszyny dawały podobne przyrosty siły, wyskoku i masy mięśniowej.',
          'Pojedyncze badania mówią to samo. W jednym 46 młodych dorosłych trenowało przez 8 tygodni na wolnych ciężarach albo na maszynach i w większości testów zyskało podobnie dużo mięśni i siły.',
          'W innym 38 wytrenowanych mężczyzn przez 8 tygodni robiło te same boje ze sztangą albo na maszynach. Wyniki były podobne i w żadnej grupie nie było więcej dolegliwości stawów.',
        ],
      },
      {
        heading: 'Stajesz się lepszy w tym, co ćwiczysz',
        paragraphs: [
          'Siła zależy od sprzętu. W metaanalizie osoby trenujące na wolnych ciężarach poprawiły się bardziej w testach na wolnych ciężarach. Osoby trenujące na maszynach zwykle poprawiały się bardziej w testach na maszynach.',
          'Jeśli chcesz mocniejszy przysiad ze sztangą, rób przysiad ze sztangą. Jeśli po prostu chcesz być silniejszy i zbudować mięśnie, sprawdzi się jedno i drugie.',
        ],
      },
      {
        heading: 'Plusy i minusy',
        paragraphs: [
          'Maszyny prowadzą tor ruchu ciężaru, więc szybko się ich nauczysz i łatwo je ustawisz. Możesz dojść blisko upadku mięśniowego bez martwienia się o równowagę.',
          'Wolne ciężary wymagają więcej równowagi i kontroli, więc potrzebują więcej praktyki. Sztanga, kilka talerzy i ławka wystarczą do wielu ćwiczeń, co pomaga, jeśli trenujesz w domu.',
        ],
      },
      {
        heading: 'Jak wybrać',
        paragraphs: [
          'Wybierz to, co lubisz, co robisz z dobrą techniką i do czego masz regularny dostęp. Autorzy metaanalizy uznali, że wybór sprowadza się do twoich preferencji i celów.',
          'Dla większości osób dobrze działa połączenie: kilka podstawowych ćwiczeń z wolnymi ciężarami, jak przysiady, wyciskania i wiosłowania, plus maszyny jako dodatkowa praca. Cokolwiek wybierzesz, z czasem dokładaj ciężaru albo powtórzeń.',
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
