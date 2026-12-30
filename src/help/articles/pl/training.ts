import type { HelpArticle } from '../../help-content'

export const TRAINING_ARTICLES: HelpArticle[] = [
  {
    slug: 'your-first-8-weeks-of-lifting',
    category: 'training',
    title: 'Pierwsze 8 tygodni: czego się spodziewać',
    summary: 'Siła rośnie szybko, a zmiany w lustrze widać dopiero później. Tak wygląda początek treningu siłowego.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Dlaczego siła rośnie tak szybko',
        paragraphs: [
          'Na początku większość przyrostu siły bierze się stąd, że układ nerwowy uczy się używać mięśni, które już masz. Klasyczne 8-tygodniowe badanie wykazało, że to te zmiany nerwowe odpowiadały za większość pierwszych postępów. Po około 3 do 5 tygodniach główną rolę przejmował wzrost mięśni.',
          'Uczysz się też samych ruchów. Gdy technika staje się płynniejsza, twoje wyniki mogą szybko rosnąć z tygodnia na tydzień.',
        ],
      },
      {
        heading: 'Kiedy zaczynają rosnąć mięśnie',
        paragraphs: [
          'Badania wykazują większe mięśnie już po około 3 tygodniach treningu. Na początku część tego przyrostu to jednak obrzęk po uszkodzeniu mięśni, a nie nowe mięśnie.',
          'W 10-tygodniowym badaniu z udziałem niewytrenowanych mężczyzn mięśnie uda były większe o około 3% po 3 tygodniach i o około 10% po 10 tygodniach.',
          'Lustro zwykle nie nadąża, więc twój dziennik treningowy lepiej pokazuje postępy.',
        ],
      },
      {
        heading: 'Ból mięśni jest normalny i mija',
        paragraphs: [
          'Nowe ćwiczenia często wywołują ból mięśni, zwłaszcza faza opuszczania ciężaru. Ból jest zwykle najsilniejszy 2 do 3 dni po treningu.',
          'Słabnie, gdy ciało się przyzwyczaja. W jednym badaniu oznaki uszkodzenia mięśni były największe po pierwszym treningu, a w 3. tygodniu dużo mniejsze.',
          'Lekki ruch może na chwilę złagodzić ból. Pokaż się lekarzowi, jeśli ból jest ostry, dotyczy stawu albo nie mija.',
        ],
      },
      {
        heading: 'Jak często trenować i kiedy dokładać ciężar',
        paragraphs: [
          'WHO zaleca dorosłym trening wszystkich głównych grup mięśni co najmniej 2 dni w tygodniu. Początkującym American College of Sports Medicine (ACSM) proponuje 2 do 3 dni w tygodniu, z ciężarem, który podniesiesz około 8 do 12 razy.',
          'Gdy zrobisz 1 do 2 powtórzeń ponad cel, dołóż trochę ciężaru. ACSM proponuje zwiększanie o około 2 do 10%.',
        ],
      },
      {
        heading: 'Postępy u każdego wyglądają inaczej',
        paragraphs: [
          'W badaniu, w którym 585 osób przez 12 tygodni trenowało jedną rękę, przyrost siły wahał się od zera do ponad dwukrotności. Porównuj się ze swoim dziennikiem, a nie z innymi.',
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
    title: 'Jak ułożyć tydzień treningowy',
    summary: 'Jak często trenować i jak podzielić tydzień, żeby pasował do twojego życia.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Jak często trenować',
        paragraphs: [
          'Dwa do czterech treningów w tygodniu w zupełności wystarczy większości osób. WHO zaleca trening siłowy co najmniej dwa dni w tygodniu.',
          'Przy tej samej tygodniowej objętości trening mięśnia raz, dwa lub trzy razy w tygodniu daje mniej więcej taki sam przyrost. Wybierz więc plan, którego dasz radę się trzymać.',
        ],
      },
      {
        heading: 'Trzy proste podziały tygodnia',
        paragraphs: [
          'Dwa lub trzy dni: treningi całego ciała (FBW). Każdy ma przysiad lub wypychanie na suwnicy, ćwiczenie wypychające, ćwiczenie przyciągające i ruch z zawiasu biodrowego, np. martwy ciąg albo hip thrust.',
          'Cztery dni: góra i dół ciała, każde po dwa razy.',
          'Pięć lub więcej dni: push, pull i nogi. Wbudowane szablony Push, Pull, Leg i Core to gotowy start.',
        ],
      },
      {
        heading: 'Żeby wytrwać',
        paragraphs: [
          'Ustal cel tygodniowy, który zrealizujesz nawet w zabiegany tydzień. 3 treningi co tydzień przez rok dają więcej niż 6 treningów przez miesiąc.',
          'Duże ćwiczenia wielostawowe rób na początku, póki masz świeże siły. Mniejsze ćwiczenia zostaw na potem.',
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
    title: 'Serie, powtórzenia i przerwy: co się liczy',
    summary: 'Ile powtórzeń, ile serii i jak długie przerwy, bez zbędnego kombinowania.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Ile powtórzeń',
        paragraphs: [
          'Jeśli dopiero zaczynasz, rób serie po 8 do 12 powtórzeń. To dość ciężko, żeby budować siłę, i dość lekko, żeby ćwiczyć dobrą technikę.',
          'Dla masy mięśniowej sprawdza się szeroki zakres, od ciężkich serii po około 6 powtórzeń do lekkich po 20 i więcej, o ile serie są wymagające. Ciężkie serie z małą liczbą powtórzeń liczą się najbardziej, gdy twoim celem jest jak największy ciężar na jedno powtórzenie.',
        ],
      },
      {
        heading: 'Ile serii',
        paragraphs: [
          'Zacznij od około 10 wymagających serii na grupę mięśniową tygodniowo, rozłożonych na treningi. Więcej serii na mięsień w tygodniu zwykle daje większy przyrost, do pewnego momentu.',
          'Wymagająca seria to taka, w której ostatnie powtórzenia kosztują prawdziwy wysiłek, a w zapasie zostają 1 do 3 powtórzeń.',
        ],
      },
      {
        heading: 'Jak długo odpoczywać',
        paragraphs: [
          'Odpoczywaj około 2 do 3 minut przy dużych ćwiczeniach, takich jak przysiady, wyciskania i wiosłowania, i 1 do 2 minut przy mniejszych. Minutnik przerwy włącza się sam po każdej serii.',
          'W jednym badaniu 3 minuty przerwy między seriami dały więcej siły i mięśni niż 1 minuta. Dłuższa przerwa pozwalała zrobić więcej powtórzeń w kolejnej serii.',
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
    title: 'Progresywne przeciążenie: jak dalej robić postępy',
    summary: 'Ciało dopasowuje się do tego, czego od niego wymagasz. Z czasem wymagaj trochę więcej.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Jedna zasada stojąca za postępem',
        paragraphs: [
          'Żeby dalej robić postępy, trenuj z tygodnia na tydzień i z miesiąca na miesiąc odrobinę ciężej. Mięśnie dopasowują się do pracy, którą im dajesz. Gdy ciężar staje się łatwy, przestaje być powodem do wzrostu.',
        ],
      },
      {
        heading: 'Jak dołożyć trochę więcej',
        paragraphs: [
          'Zrób jedno powtórzenie więcej z tym samym ciężarem. Dołóż trochę ciężaru, gdy dojdziesz do górnej granicy zakresu powtórzeń. Dodaj serię. Albo zrób tę samą pracę czyściej i z większą kontrolą.',
          'Prosta metoda: wybierz zakres, np. 8 do 12 powtórzeń. Gdy zrobisz 12 czystych powtórzeń w każdej serii, dołóż najmniejszy możliwy ciężar i zacznij znowu od około 8.',
          'GetStrong wpisuje ciężary z poprzedniego treningu i podpowiada, kiedy dołożyć, więc zawsze widzisz, co masz pobić.',
        ],
      },
      {
        heading: 'Postęp bywa powolny i nierówny',
        paragraphs: [
          'Postęp nie idzie w linii prostej. Na niektórych treningach tylko powtórzysz poprzedni wynik i to jest w porządku. Przez miesiące małe kroki składają się na duże zmiany.',
          'Nigdy nie dokładaj ciężaru kosztem techniki. Cięższe powtórzenie ze złą techniką to nie postęp.',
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
    title: 'Stoisz w miejscu? Dlaczego postęp staje i jak go ruszyć',
    summary: 'Postęp zwalnia u każdego. Te zmiany, poparte badaniami, pomogą ci ruszyć dalej.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Dlaczego postęp staje',
        paragraphs: [
          'Na początku działa prawie każdy plan. Z czasem ten sam plan przestaje być wystarczającym wyzwaniem i trzeba coś zmienić.',
          'Zastój ma zwykle jedną z czterech przyczyn: obciążenie przestało rosnąć, łączna objętość jest za mała, narosło zmęczenie albo regeneracja i jedzenie nie nadążają.',
          'Zanim cokolwiek zmienisz, sprawdź dziennik. Zastój to tygodnie bez postępu w ciężarze lub powtórzeniach, a nie jeden słabszy dzień.',
        ],
      },
      {
        heading: 'Dokładaj powtórzenia lub serie, nie tylko ciężar',
        paragraphs: [
          'Nie musisz dokładać ciężaru co tydzień. Badanie na osobach wytrenowanych wykazało, że dokładanie powtórzeń przy tym samym ciężarze budowało mięśnie i siłę mniej więcej tak samo jak dokładanie ciężaru.',
          'Popularna zasada: gdy zrobisz 1 lub 2 powtórzenia ponad cel, zwiększ obciążenie o około 2 do 10 procent. Potem znowu idź w górę zakresu powtórzeń z nowym ciężarem.',
          'Jeśli od miesięcy robisz te same 3 serie, więcej pracy może pomóc. Metaanaliza wykazała, że więcej serii na mięsień w tygodniu zwykle dawało większy przyrost mięśni.',
        ],
      },
      {
        heading: 'Zmień plan, a nie tylko wysiłek',
        paragraphs: [
          'Zmienianie treningu w czasie może pomóc w budowaniu siły. W metaanalizie zaplanowane zmiany obciążenia i objętości dały większy przyrost siły w 1RM niż plan, który się nie zmieniał, przy tej samej łącznej pracy.',
          'Przeplatanie cięższych i lżejszych dni bardziej pomagało osobom wytrenowanym niż początkującym. Przyrost mięśni był taki sam przy obu podejściach.',
          'Jeśli brakuje ci energii, spróbuj lżejszego tygodnia, czyli deloadu. Trenerzy w większości zgadzają się, że pomaga on panować nad zmęczeniem. Prawie nikt go jednak nie zbadał, więc traktuj go jako rozsądną praktykę, a nie udowodnioną naukę.',
        ],
      },
      {
        heading: 'Co zrobić',
        paragraphs: [
          'Zapisuj każdy trening, żeby zobaczyć, czy to naprawdę zastój. Korzystaj z podpowiedzi progresji, żeby dołożyć powtórzenie lub trochę ciężaru, gdy osiągniesz cel.',
          'Jedz wystarczająco dużo białka. W dużym przeglądzie korzyść dla przyrostu mięśni przestawała rosnąć przy około 1,6 g na kg masy ciała dziennie.',
          'Zmieniaj jedną rzecz naraz, np. powtórzenia, serie albo kolejność ćwiczeń. Daj temu kilka tygodni, zanim ocenisz efekt.',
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
    title: 'Tydzień deloadu: czym jest i kiedy go potrzebujesz',
    summary: 'Czym jest deload, kiedy może ci się przydać i co mówią nieliczne badania.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Czym jest deload',
        paragraphs: [
          'Deload to zaplanowany okres lżejszego treningu. Panel doświadczonych trenerów określił go jako czas mniejszego obciążenia treningowego, który ma zmniejszyć zmęczenie fizyczne i psychiczne, żeby potem lepiej ci się trenowało.',
          'W ankiecie wśród 246 zawodników sportów siłowych i sylwetkowych typowy deload trwał około tygodnia i wypadał mniej więcej co 5 do 6 tygodni.',
          'Większość zmniejszała liczbę serii, powtórzeń i ciężar oraz kończyła serie dalej od upadku mięśniowego. Nadal trenowali w swoje zwykłe dni.',
        ],
      },
      {
        heading: 'Co mówią badania',
        paragraphs: [
          'Na razie niewiele. Sam dokument z konsensusem trenerów nazywa deload powszechnie stosowanym, ale słabo zbadanym.',
          'W 9-tygodniowym badaniu wytrenowane osoby, które w połowie wzięły cały tydzień wolnego, zyskały mniej więcej tyle samo mięśni co te, które trenowały dalej. Zyskały za to trochę mniej siły nóg. Był to tydzień zupełnie bez treningu siłowego, a nie lżejszy tydzień.',
          'W starszym badaniu mężczyźni robili 3-tygodniowe przerwy między 6-tygodniowymi blokami wyciskania na ławce. Po 24 tygodniach mieli podobne mięśnie i siłę jak mężczyźni trenujący bez przerw. Krótka przerwa raczej niewiele cię więc kosztuje.',
        ],
      },
      {
        heading: 'Oznaki, że możesz go potrzebować',
        paragraphs: [
          'Zawodnicy z ankiety robili deload, gdy ich wyniki stawały w miejscu albo gdy narastał ból mięśni lub stawów. Głównym powodem było panowanie nad energią i zmęczeniem.',
          'Według przeglądu z 2020 roku prawdziwe przetrenowanie w treningu siłowym zdarza się raczej rzadko. Deload służy do radzenia sobie ze zwykłym zmęczeniem, a nie do naprawiania czegoś poważnego.',
        ],
      },
      {
        heading: 'Jak zrobić deload',
        paragraphs: [
          'Zostaw swoje zwykłe dni i ćwiczenia. Rób mniej serii, weź trochę mniejszy ciężar i kończ każdą serię z kilkoma powtórzeniami w zapasie.',
          'Badania nad deloadem dotyczą doświadczonych osób. Jeśli dopiero zaczynasz, a twoje wyniki ciągle rosną, nie ma wyraźnego powodu, żeby już go planować.',
          'Wypadł ci tydzień przez wyjazd albo chorobę? Bez stresu. Wróć trochę lżej i stopniowo się odbuduj.',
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
    title: 'Zakwasy po treningu? Czym jest DOMS i co pomaga',
    summary: 'Ból mięśni po nowym lub ciężkim treningu jest normalny. Nie mówi jednak, jak dobry był trening.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Czym jest DOMS',
        paragraphs: [
          'DOMS to skrót od angielskiego delayed onset muscle soreness, czyli opóźnionej bolesności mięśni. Potocznie mówimy na to zakwasy. To uczucie sztywności i tkliwości, które pojawia się mniej więcej dzień po treningu, a nie w jego trakcie.',
          'Zwykle zaczyna się 1 do 3 dni po treningu i mija w ciągu kilku dni. Rzadko trwa dłużej niż około 5 dni.',
          'Najczęściej pojawia się, gdy robisz coś nowego, wracasz po przerwie albo robisz więcej niż zwykle. Typowe przyczyny to powolne opuszczanie ciężaru, wykroki i schodzenie z góry.',
        ],
      },
      {
        heading: 'Zakwasy nie mierzą dobrego treningu',
        paragraphs: [
          'Ból mięśni nie oznacza większego przyrostu mięśni. W jednym badaniu dwie grupy zyskały tyle samo masy i siły, choć tylko jedna miała zakwasy i na początku oznaki uszkodzenia mięśni.',
          'Inne badanie wykazało, że pierwsze tygodnie, gdy uszkodzenie mięśni było duże, nie napędzały wzrostu mięśni. Wzrost lepiej szedł w parze z treningiem, gdy uszkodzenie już się wyciszyło.',
          'Mięśnie też szybko się przyzwyczajają. Po jednym ciężkim treningu ten sam trening następnym razem daje dużo mniejsze zakwasy. Mniejszy ból zwykle oznacza więc, że ciało się dostosowało, a nie że trening był za łatwy.',
        ],
      },
      {
        heading: 'Co pomaga',
        paragraphs: [
          'Lekki ruch to najpewniejszy sposób na złagodzenie bólu, ale ulga trwa tylko tak długo, jak się ruszasz. Dobrze sprawdza się lekkie cardio albo spokojny trening innych partii.',
          'W dużym przeglądzie najbardziej zmniejszał ból masaż. Trochę pomagały też aktywna regeneracja, odzież kompresyjna, zimna woda i kąpiele kontrastowe.',
          'Według starszego przeglądu rozciąganie raczej nie zmniejsza bólu. Ultradźwięki i elektrostymulacja też nie.',
        ],
      },
      {
        heading: 'Jak sobie z tym radzić',
        paragraphs: [
          'Wprowadzaj nowe ćwiczenia stopniowo przez 1 do 2 tygodni, zamiast dawać z siebie wszystko pierwszego dnia. Pierwsze treningi nowego planu rób trochę lżej.',
          'Jeśli bardzo cię boli, trenuj inne partie albo przez dzień lub dwa ćwicz lżej. Nie musisz gonić za zakwasami, żeby robić postępy.',
          'Ból, który trwa dłużej niż tydzień, jest ostry i stały albo wiąże się z dużym obrzękiem, to nie zwykły DOMS. Ciemny lub krwisty mocz po ciężkim treningu wymaga natychmiastowej pomocy lekarskiej.',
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
    title: 'Cardio i trening siłowy razem: czy cardio zjada twoje efekty?',
    summary: 'U większości osób cardio obok treningu siłowego prawie nie wpływa na mięśnie ani siłę. Oto jak je połączyć.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Obawa: efekt interferencji',
        paragraphs: [
          'Niektórzy boją się, że cardio osłabia przyrost mięśni i siły z treningu siłowego. Naukowcy nazywają to efektem interferencji.',
          'Wczesne badania znalazły pewne jego ślady. Metaanaliza z 2012 roku wykazała mniejsze przyrosty, gdy osoby trenujące siłowo dodawały dużo cardio, zwłaszcza biegania. Więcej sesji cardio i dłuższe sesje wiązały się z mniejszymi przyrostami.',
        ],
      },
      {
        heading: 'Co mówią nowsze badania',
        paragraphs: [
          'Metaanaliza z 2022 roku obejmująca 43 badania wykazała, że dodanie cardio nie zmniejszało przyrostu masy mięśniowej ani siły maksymalnej w porównaniu z samym treningiem siłowym.',
          'Ucierpiała tylko siła eksplozywna, np. przy skokach i szybkich ruchach. Spadek był większy, gdy cardio i trening siłowy robiono na jednej sesji.',
          'Oba przeglądy różnią się w ocenie, czy bieganie szkodzi bardziej niż jazda na rowerze. Nowszy nie znalazł wyraźnej różnicy, więc sprawa nie jest rozstrzygnięta.',
        ],
      },
      {
        heading: 'Dlaczego robić jedno i drugie',
        paragraphs: [
          'WHO zaleca dorosłym 150 do 300 minut umiarkowanego cardio albo 75 do 150 minut intensywnego cardio tygodniowo. Zaleca też ćwiczenia wzmacniające mięśnie co najmniej 2 dni w tygodniu.',
          'Dla zdrowia chodzi więc o to, jak zmieścić cardio, nie psując treningu siłowego.',
        ],
      },
      {
        heading: 'Jak je połączyć',
        paragraphs: [
          'Jeśli możesz, rób cardio i trening siłowy w różne dni albo przynajmniej w odstępie kilku godzin. Jeśli robisz je na jednej sesji, najpierw ćwicz siłowo, a cardio zrób potem.',
          'Nie rób ciężkiego cardio dzień przed ciężkim treningiem nóg, żeby zmęczone nogi nie hamowały przysiadów i martwego ciągu.',
          'Jeśli po dodaniu cardio twoje wyniki stoją w miejscu, najpierw ogranicz cardio, a dopiero potem trening siłowy. Lekkie cardio rzadziej przeszkadza niż długie albo bardzo intensywne sesje.',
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
    title: 'Zacznij z pomocą: trening ułożony dla ciebie',
    summary: 'Odpowiedz na dwa krótkie pytania i dostań gotowy trening z ćwiczeniami, które do ciebie pasują.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Co to robi',
        paragraphs: [
          'Zacznij z pomocą układa dla ciebie trening. Mówisz, co chcesz trenować, jakie masz doświadczenie i jaki masz sprzęt. Aplikacja dobiera ćwiczenia, serie i powtórzenia.',
          'Znajdziesz to pod przyciskiem Zacznij trening. Są trzy kroki: mięśnie, poziom i sprzęt, a potem plan.',
        ],
      },
      {
        heading: 'Jeśli nie wiesz, co trenować',
        paragraphs: [
          'Dotknij „Nie wiem, co wybrać”. Dostaniesz łatwy trening całego ciała, złożony tylko z prostych, znanych ćwiczeń. To dobry początek i dobry plan do powtarzania przez pierwsze tygodnie.',
          'Możesz też dotknąć szybkiego wyboru, na przykład Góra ciała, dotknąć mięśni na sylwetce albo zaznaczyć je na liście. Wybierz tyle, ile chcesz.',
        ],
      },
      {
        heading: 'Poziom i sprzęt',
        paragraphs: [
          'Początkujący dostaje proste ćwiczenia, których łatwo się nauczyć, na przykład na maszynach i z masą ciała. Średni dodaje wolne ciężary. Zaawansowany dodaje ciężkie ćwiczenia ze sztangą.',
          'Dotknij Siłownia, jeśli trenujesz na siłowni. W domu zaznacz to, co masz: hantle, ławkę, gumy oporowe albo drążek. Ćwiczenia z masą ciała są zawsze w planie. Plan używa tylko tego, co zaznaczysz.',
          'Bez żadnego sprzętu trudno trenować plecy i biceps: potrzebują czegoś, co można ciągnąć. Plan to mówi i podaje, co pomoże: drążek albo guma oporowa. Z drążkiem dostajesz podciąganie nachwytem i podchwytem, a podchwyt trenuje też biceps.',
        ],
      },
      {
        heading: 'Jak powstaje plan',
        paragraphs: [
          'Duże ćwiczenia, które angażują kilka mięśni, są na początku, gdy masz najwięcej sił. Mniejsze są na końcu. Pchanie i ciągnięcie są wyrównane, żeby barki pracowały równo.',
          'Większość ćwiczeń ma 2 do 4 serii po 8 do 12 powtórzeń. Taki zakres buduje siłę i mięśnie i łatwo się na nim uczyć. Czas, który wybierzesz, decyduje o liczbie ćwiczeń.',
          'Wybierz ciężar, z którym zrobisz wszystkie powtórzenia z dobrą techniką i zostanie ci zapas paru powtórzeń. Dotknij obrazka, żeby zobaczyć, jak wykonać ćwiczenie.',
        ],
      },
      {
        heading: 'Rozgrzewka jest częścią planu',
        paragraphs: [
          'Każdy plan zaczyna się krótką rozgrzewką: około 5 spokojnych minut na bieżni, rowerze albo wioślarzu na siłowni, a w domu pajacyki. To pierwszy wiersz, oznaczony „Rozgrzewka”, i liczy się do czasu.',
          'Możesz zamienić ją na inne cardio albo usunąć, jak każdy wiersz. Gdy zapisujesz plan jako szablon, rozgrzewka zapisuje się razem z nim.',
          'Pierwsze ciężkie ćwiczenie dostaje też lekką serię rozgrzewkową. Początkujący dostaje jedną przy pierwszym ćwiczeniu z ciężarem, żeby przećwiczyć ruch przed właściwymi seriami.',
          'Gdy zaczynasz z szablonu albo powtarzasz trening, aplikacja nie pyta o rozgrzewkę: szablon ma własną. Tylko pusty trening pyta, jak chcesz się rozgrzać.',
        ],
      },
      {
        heading: 'Te same odpowiedzi, ten sam plan',
        paragraphs: [
          'Te same odpowiedzi zawsze dają ten sam polecany plan. To celowe: powtarzając plan, uczysz się ćwiczeń i widzisz, jak rosną wyniki.',
          'Chcesz czegoś innego? Dotknij „Pokaż inny plan”, żeby dostać inny plan do tych samych odpowiedzi. „Wróć do polecanego” przywraca pierwszy. „Zmień poziom” cofa o krok i zachowuje twoje wybory.',
          'Przed startem możesz też wymienić jedno ćwiczenie, usunąć je, przesunąć albo dodać własne.',
        ],
      },
      {
        heading: 'Zachowaj plan, który lubisz',
        paragraphs: [
          'Dotknij „Zapisz jako szablon”, żeby zachować plan z seriami i docelowymi powtórzeniami. Następnym razem zaczniesz go ze swoich szablonów jednym dotknięciem.',
          'Gdy robisz ćwiczenie ponownie, aplikacja wpisuje ciężar i powtórzenia z poprzedniego razu. Spróbuj dodać trochę, gdy ostatnie serie są łatwe.',
        ],
      },
    ],
    sources: [
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
      { label: 'Bull et al. (2020) WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
    ],
  },
]
