import type { HelpArticle } from '../../help-content'

export const MINDSET_ARTICLES: HelpArticle[] = [
  {
    slug: 'low-motivation',
    category: 'mindset',
    title: 'Kiedy brakuje motywacji',
    summary: 'Sposoby, żeby nie odpuszczać w dni, kiedy ci się nie chce.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Motywacja przychodzi po działaniu',
        paragraphs: [
          'Celuj w to, żeby zacząć, a nie w to, żeby poczuć się gotowym. Większość ludzi nie czuje motywacji przed startem. To uczucie często pojawia się po kilku minutach.',
          'Zrób pierwszy krok malutki: włóż strój treningowy albo obiecaj sobie tylko jedno ćwiczenie. Potem możesz skończyć, jeśli nadal będziesz chcieć.',
        ],
      },
      {
        heading: 'Ułatw sobie przychodzenie na trening',
        paragraphs: [
          'Trenuj o tych samych porach w każdym tygodniu. Wtedy trening staje się rutyną, a nie decyzją, którą podejmujesz codziennie.',
          'Korzystaj z szablonów, żeby nie planować na miejscu, i skracaj treningi, kiedy masz dużo na głowie. 20-minutowy trening, który zrobisz, jest lepszy niż 90-minutowy, który odpuścisz.',
          'Zajrzyj na stronę Postępy. Linia rosnąca przez kolejne miesiące motywuje bardziej niż jakikolwiek pojedynczy dzień.',
        ],
      },
      {
        heading: 'Kiedy to coś więcej niż spadek formy',
        paragraphs: [
          'Może straciłeś zainteresowanie większością rzeczy, przez ponad dwa tygodnie czujesz się przygnębiony prawie codziennie albo masz problem ze snem, apetytem lub nadzieją. To może być depresja, a depresję da się leczyć. Porozmawiaj z lekarzem.',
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
    title: 'Powrót po przerwie',
    summary: 'Jak wrócić do treningów bez kontuzji i bez zniechęcenia.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Zacznij lżej, niż ci się wydaje',
        paragraphs: [
          'Siła wraca szybciej, niż budowała się za pierwszym razem, ale stawy i ścięgna też potrzebują czasu. Na pierwszych treningach bierz wyraźnie mniejsze ciężary niż kiedyś i rób mniej serii. Niech pierwszy tydzień będzie lekki.',
          'W pierwszym tygodniu spodziewaj się zakwasów. Szybko mijają, kiedy znów trenujesz regularnie.',
        ],
      },
      {
        heading: 'Odbudowuj formę przez kilka tygodni',
        paragraphs: [
          'Dokładaj ciężaru albo jedną serię na każdym treningu, dopóki technika jest dobra. To, jak szybko wrócą dawne wyniki, zależy od długości przerwy. Po krótkiej może to zająć kilka tygodni. Po długiej potrwa dłużej.',
          'Przerwa to nie stracony postęp. Powrót do treningów to nawyk, który liczy się najbardziej przez całe życie trenowania.',
        ],
      },
    ],
    sources: [],
  },
  {
    slug: 'gym-anxiety',
    category: 'mindset',
    title: 'Stresujesz się na siłowni? Nie jesteś sam',
    summary: 'Stres na siłowni jest częsty. Plan, spokojna pora i trochę praktyki sprawiają, że jest łatwiej.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Zupełnie normalne uczucie',
        paragraphs: [
          'Jeśli na samą myśl o wejściu na siłownię ściska cię w żołądku, jesteś w dobrym towarzystwie. Niepokój przed zapisaniem się na siłownię jest częsty, zwłaszcza u osób, które nigdy wcześniej nie miały karnetu.',
          'Badacze opisują lęk przed siłownią jako zrozumiałą reakcję na zatłoczone, obce miejsce. To nie znak, że coś jest z tobą nie tak.',
        ],
      },
      {
        heading: 'Patrzy na ciebie mniej osób, niż myślisz',
        paragraphs: [
          'Ludzie zwykle przeceniają, jak bardzo inni zwracają uwagę na ich wygląd i zachowanie. Psychologowie nazywają to efektem reflektora.',
          'Twoje nerwy sprawiają, że każdy błąd wydaje się głośny. Dla innych jesteś najpewniej po prostu kolejną osobą, która robi serię, podczas gdy oni skupiają się na swojej.',
        ],
      },
      {
        heading: 'Pozbądź się zgadywania',
        paragraphs: [
          'Dużo stresu bierze się z tego, że nie wiesz, co robić dalej. Wybierz szablon, zanim wyjdziesz z domu. Wtedy wchodzisz na salę i znasz pierwsze ćwiczenie, liczbę serii i powtórzeń.',
          'Zrób konkretny plan: w które dni, o której godzinie i co zrobisz, jeśli twoja maszyna będzie zajęta. Badania pokazują, że takie plany typu „jeśli, to” pomagają ludziom trzymać się ćwiczeń, choć efekt jest umiarkowany.',
        ],
      },
      {
        heading: 'Ułatw to sobie',
        paragraphs: [
          'Trening o spokojniejszej porze, słuchawki na uszach albo wyjście ze znajomym to dobre sposoby, żeby się oswoić. Badacze proponują je osobom, które czują się onieśmielone.',
          'Traktuj je jako punkt wyjścia, a nie kryjówkę. Chodzi o to, żeby siłownia z każdą wizytą była trochę bardziej twoim miejscem.',
          'Zaplanuj trening, wybierz spokojną porę, zacznij od ćwiczeń, które znasz, i licz samo przyjście jako sukces.',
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
    title: 'Jak zbudować trwały nawyk treningowy',
    summary: 'Nawyki powstają, gdy powtarzasz to samo w tych samych warunkach. Oto jak sprawić, żeby trening stał się automatyczny.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Nawyk to więcej niż 21 dni',
        paragraphs: [
          'Licz się z mniej więcej dwoma miesiącami. W znanym badaniu ludzie przez 12 tygodni powtarzali prostą codzienną czynność w tych samych warunkach. Średnio po około 66 dniach zaczynała ona przychodzić niemal automatycznie.',
          'Rozrzut był ogromny, od 18 do 254 dni. Jeśli po miesiącu trening nadal wymaga wysiłku, nic złego się nie dzieje. Po prostu jesteś w połowie drogi.',
        ],
      },
      {
        heading: 'Regularność wygrywa z intensywnością',
        paragraphs: [
          'Badanie nowych członków siłowni sprawdzało, co sprzyja silniejszemu nawykowi ćwiczeń. Pomagały regularność, prosta rutyna i to, że trening sprawiał przyjemność. W tej grupie nawyk zwykle powstawał po około sześciu tygodniach treningów co najmniej cztery razy w tygodniu.',
          'To jedno badanie, więc traktuj te liczby jako orientacyjne. Wniosek jest jaśniejszy niż sama liczba: trening, który dasz radę powtarzać, jest lepszy niż heroiczny, którego się boisz.',
        ],
      },
      {
        heading: 'Powiąż trening z sygnałem',
        paragraphs: [
          'Nawyki rosną, kiedy to samo działanie następuje po tym samym sygnale. Powiąż trening z czymś, co już jest w twoim dniu, na przykład zaraz po pracy albo po odwiezieniu dzieci.',
          'Zapisz plan wprost: „Jeśli jest poniedziałek, 17:30, to idę na siłownię”. Badania nad wieloma rodzajami celów pokazują, że takie plany typu „jeśli, to” pomagają ludziom robić to, co zamierzają.',
        ],
      },
      {
        heading: 'Jedno opuszczenie to nic złego',
        paragraphs: [
          'W badaniu nad nawykami opuszczenie jednego dnia nie cofało ludzi w poważny sposób. Liczy się powrót przy najbliższej okazji.',
          'Ustal tygodniowy cel, który zrealizujesz nawet w zabieganym tygodniu, i przypisz go do stałej pory. Upraszczaj treningi szablonem. Jeśli możesz, nigdy nie opuszczaj dwa razy z rzędu.',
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
    title: 'Porównywanie się z innymi w sieci',
    summary: 'Fitnessowe treści w social mediach mogą pogorszyć to, jak czujesz się we własnym ciele. Liczy się porównanie z własnymi postępami.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Dlaczego przewijanie potrafi zaboleć',
        paragraphs: [
          'Posty fitnessowe mogą pogorszyć ci samopoczucie, nawet jeśli mają motywować. W jednym eksperymencie kobiety oglądające na Instagramie zdjęcia typu „fitspiration” czuły się gorzej ze swoim ciałem i miały gorszy nastrój niż kobiety oglądające zdjęcia z podróży. Efekt wynikał z porównywania swojego wyglądu z osobami na zdjęciach.',
          'Inne badanie wykazało, że zdjęcia wysportowanych, idealnych sylwetek też zwiększały niezadowolenie z ciała. Nie sprawiały przy tym, że ludzie potem ćwiczyli ciężej.',
        ],
      },
      {
        heading: 'To, co widzisz, często jest obrobione',
        paragraphs: [
          'W badaniu nastoletnich dziewcząt retuszowane selfie z Instagrama obniżały ocenę własnego ciała bardziej niż oryginalne zdjęcia. Dziewczęta zauważały filtry, ale zmiany kształtu sylwetki w większości umykały ich uwadze.',
          'Światło, kąt, poza, pompa i obróbka zmieniają zdjęcie. Porównujesz siebie na co dzień z czyimś najlepszym kadrem.',
        ],
      },
      {
        heading: 'Jak silny jest ten związek?',
        paragraphs: [
          'Przeglądy wielu badań pokazują mały, ale realny związek między korzystaniem z social mediów a obawami o wygląd ciała. Związek wydaje się silniejszy, gdy ktoś używa social mediów z naciskiem na wygląd, na przykład oglądając i publikując zdjęcia sylwetki.',
          'Większość tych badań jest korelacyjna, więc nie dowodzi przyczyny i skutku. Mimo to dobrze jest obserwować, jak czujesz się po niektórych kontach, i coś z tym zrobić.',
        ],
      },
      {
        heading: 'Porównuj się z dawnym sobą',
        paragraphs: [
          'Jedyne uczciwe porównanie to porównanie z sobą sprzed kilku miesięcy. Wykresy postępów i dziennik pokazują, co twoje ciało potrafi teraz. To mówi więcej niż to, jak wygląda na zdjęciu.',
          'Wycisz albo przestań obserwować konta, po których czujesz się gorzej, a obserwuj te, które czegoś uczą albo cię bawią. Zwróć uwagę, czy przewijasz telefon przed treningiem i czy to ci pomaga.',
          'Jeśli myśli o ciele albo porównywanie się wpływają na twoje jedzenie, sen, nastrój lub codzienne życie, porozmawiaj z lekarzem albo specjalistą od zdrowia psychicznego.',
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
    title: 'Cele, które pomagają nie odpuszczać',
    summary: 'Cele pomagają trenować więcej, ale ważny jest ich rodzaj. Skup się na tym, co robisz, a nie tylko na wyniku.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Cele naprawdę pomagają',
        paragraphs: [
          'Warto mieć cel. Przegląd 45 badań wykazał, że osoby, które wyznaczały sobie cele dotyczące aktywności fizycznej, stawały się wyraźnie bardziej aktywne niż te, które tego nie robiły. Szerszy przegląd wielu zachowań zdrowotnych wykazał mniejszą, ale pewną korzyść.',
          'Pytanie brzmi: jaki cel.',
        ],
      },
      {
        heading: 'Skup się na procesie',
        paragraphs: [
          'Cel wynikowy dotyczy rezultatu, na przykład konkretnej liczby na wadze. Cel procesowy dotyczy tego, co robisz, na przykład trzech treningów w tym tygodniu albo prostych pleców w każdym przysiadzie.',
          'W przeglądzie badań sportowych cele procesowe miały zdecydowanie największy wpływ na wyniki i dodatkowo podnosiły pewność siebie. Cele wynikowe dawały niewiele.',
          'Te badania dotyczą sportu, a nie początkujących na siłowni, ale zasada się przenosi: kontroluj to, co możesz kontrolować.',
        ],
      },
      {
        heading: 'SMART to nie jedyna droga',
        paragraphs: [
          'Cele SMART (konkretne, mierzalne, osiągalne, realistyczne, określone w czasie) są wszędzie. Badacze zwracają jednak uwagę, że ten skrót nie powstał na solidnych dowodach. Bardzo sztywne cele mogą dokładać presji, zwłaszcza gdy dopiero zaczynasz.',
          'W małym badaniu z marszem osoby z celami SMART odczuwały większą presję. Osoby z celami otwartymi, na przykład „zobaczę, jak daleko dojdę”, czuły, że poszło im lepiej, i chętniej chciały to powtórzyć.',
          'Obie drogi mogą działać. Jeśli zaczynasz, otwarty cel może zdjąć z ciebie presję. Kiedy trening stanie się rutyną, konkretny cel da ci coś, do czego możesz dążyć.',
        ],
      },
      {
        heading: 'Niech cele pracują dla ciebie',
        paragraphs: [
          'W szerszym przeglądzie cele działały lepiej, gdy były ambitne i gdy ludzie dzielili się nimi z innymi. Może pomóc powiedzenie o celu znajomemu albo wspólne treningi.',
          'Ustal tygodniowy cel liczby treningów, który zrealizujesz w zwykłym tygodniu. Dodaj jeden mały cel procesowy na każdy trening, a dłuższy cel trzymaj w tle. Wyniki niech pokażą ci wykresy postępów.',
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
