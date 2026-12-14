import type { HelpArticle } from '../../help-content'

export const HEALTH_ARTICLES: HelpArticle[] = [
  {
    slug: 'why-train',
    category: 'health',
    title: 'Po co trenować?',
    summary: 'Co regularny trening daje twojemu ciału, nastrojowi i mózgowi, teraz i w późniejszym życiu.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'To, co robisz po dwudziestce i trzydziestce, procentuje później',
        paragraphs: [
          'Masa i siła mięśni są największe we wczesnej dorosłości, a potem powoli spadają. Gdy ten spadek zajdzie wystarczająco daleko, nazywa się go sarkopenią. Wiąże się ona z upadkami, kruchością i utratą samodzielności w starszym wieku.',
          'Trening siłowy to główne narzędzie, jakie mamy, żeby ten spadek spowolnić. Mięśnie i nawyki, które budujesz teraz, to rezerwa na kolejne dziesięciolecia.',
          'Osoby, które wykonują ćwiczenia wzmacniające mięśnie, mają o około 10 do 17% niższe ryzyko przedwczesnej śmierci, chorób serca, nowotworów i cukrzycy typu 2 niż osoby, które ich nie robią.',
        ],
      },
      {
        heading: 'Nastrój i depresja',
        paragraphs: [
          'Ruch wyraźnie łagodzi objawy depresji. Duży przegląd z 2024 roku, obejmujący ponad 200 badań, wskazał spacery lub bieganie, jogę i trening siłowy jako jedne z najskuteczniejszych opcji. Wyższa intensywność dawała większy efekt.',
          'Sam trening siłowy zmniejsza objawy depresji, niezależnie od tego, czy ktoś dużo zyskuje na sile.',
          'Aktywność wydaje się też chronić przed zachorowaniem na depresję.',
        ],
      },
      {
        heading: 'Mózg, myślenie i energia',
        paragraphs: [
          'U starszych osób rok regularnego treningu tlenowego powiększył hipokamp i poprawił pamięć. Hipokamp to część mózgu, która odgrywa główną rolę w pamięci.',
          'Regularny ruch sprawia też, że ludzie czują się bardziej pełni energii i mniej zmęczeni, także wtedy, gdy nie są chorzy.',
        ],
      },
      {
        heading: 'Ile wystarczy?',
        paragraphs: [
          'WHO zaleca dorosłym 150 do 300 minut umiarkowanej aktywności tygodniowo albo 75 do 150 minut intensywnej. Do tego ćwiczenia wzmacniające mięśnie co najmniej dwa dni w tygodniu.',
          'Trochę to lepiej niż nic. Zacznij od tego, co możesz teraz, i stopniowo dokładaj.',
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
    title: 'Sen i regeneracja',
    summary: 'Silniejszy stajesz się między treningami, a nie w ich trakcie.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Postęp dzieje się podczas odpoczynku',
        paragraphs: [
          'Trening to sygnał. Regeneracja to czas, w którym ciało się odbudowuje. Bez wystarczającego odpoczynku ten sam trening daje ci mniej.',
        ],
      },
      {
        heading: 'Najważniejszy jest sen',
        paragraphs: [
          'Eksperci od snu zalecają dorosłym co najmniej 7 godzin snu na dobę, regularnie.',
          'W jednym badaniu jedna nieprzespana noc zmniejszyła budowę mięśni po posiłku o 18%. Podniosła też poziom kortyzolu, hormonu stresu, i obniżyła testosteron.',
          'Kładź się spać o stałej porze, w ciemnym i chłodnym pokoju. Odłóż ekrany i kofeinę na kilka godzin przed snem.',
        ],
      },
      {
        heading: 'Dni wolne i zakwasy',
        paragraphs: [
          'Daj danej partii mięśni dzień lub dwa, zanim znowu mocno ją przetrenujesz. Spokojne spacery albo lekkie cardio w dni wolne są w porządku i mogą zmniejszyć sztywność.',
          'Zakwasy dzień lub dwa po nowym ćwiczeniu są normalne. Mijają, gdy trenujesz regularnie. Ostry ból albo ból w stawie to powód, żeby przerwać i dać się zbadać.',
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
    title: 'Białko: podstawy',
    summary: 'Ile białka potrzebujesz, kiedy je jeść i czy potrzebujesz odżywek.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Ile',
        paragraphs: [
          'U większości osób przyrost mięśni przestaje rosnąć przy około 1,6 g białka na kg masy ciała dziennie. Jeśli ważysz 75 kg, celuj w około 120 g.',
          'Więcej nie da ci więcej mięśni. Do około 2,2 g na kg może pomóc chronić mięśnie, gdy redukujesz tkankę tłuszczową.',
          'Kalkulator białka wylicza twój cel na podstawie masy ciała i celu treningowego.',
        ],
      },
      {
        heading: 'Rozłóż je na cały dzień',
        paragraphs: [
          'Celuj w około 20 do 40 g białka w posiłku, w trzech lub czterech posiłkach dziennie. To działa lepiej niż zjedzenie większości naraz.',
        ],
      },
      {
        heading: 'Najpierw jedzenie',
        paragraphs: [
          'Mięso, ryby, jajka, nabiał, fasola, soczewica i tofu to dobre źródła. Odżywka białkowa nie jest potrzebna, ale to wygodny sposób, żeby dobić do celu, gdy samo jedzenie nie wystarcza.',
          'Jeśli masz chorobę nerek albo inną chorobę, porozmawiaj z lekarzem, zanim zwiększysz ilość białka.',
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
    title: 'Rozciąganie i mobilność: co daje, a czego nie',
    summary: 'Rozciąganie poprawia gibkość, ale słabo chroni przed kontuzjami. Trening w pełnym zakresie ruchu też pomaga.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Rozciąganie statyczne i dynamiczne',
        paragraphs: [
          'Rozciąganie statyczne to utrzymywanie pozycji bez ruchu, zwykle przez 15 do 60 sekund. Rozciąganie dynamiczne to wielokrotne przechodzenie przez zakres ruchu, na przykład wymachy nóg albo krążenia ramion.',
          'Oba od razu zwiększają gibkość. Ten krótkotrwały efekt zwykle znika w ciągu mniej więcej pół godziny.',
        ],
      },
      {
        heading: 'Czy rozciąganie przed treningiem osłabia?',
        paragraphs: [
          'Długie rozciąganie statyczne tuż przed treningiem może na chwilę zmniejszyć siłę albo moc. Efekt był większy przy 60 sekundach lub dłużej na mięsień niż przy krótszym rozciąganiu.',
          'Gdy po rozciąganiu ludzie wykonali trochę ruchu dynamicznego, spadek w większości znikał. Samo rozciąganie dynamiczne tuż przed wysiłkiem dawało niewielką poprawę.',
        ],
      },
      {
        heading: 'Czy rozciąganie chroni przed kontuzjami?',
        paragraphs: [
          'Niewiele, według obecnych danych. Duża metaanaliza wykazała, że programy rozciągania nie zmniejszały liczby kontuzji sportowych.',
          'W tym samym przeglądzie trening siłowy zmniejszył liczbę kontuzji do mniej niż jednej trzeciej. Jeśli chcesz uniknąć kontuzji, budowanie siły wygląda na dużo lepszą inwestycję niż rozciąganie.',
        ],
      },
      {
        heading: 'Trening siłowy może poprawić gibkość',
        paragraphs: [
          'Trening siłowy w pełnym zakresie ruchu poprawia gibkość mniej więcej tak samo jak rozciąganie. Dwie metaanalizy nie znalazły realnej różnicy między nimi.',
          'Największą poprawę widziano u osób nietrenujących lub mało aktywnych. W jednym przeglądzie trening wyłącznie z masą ciała nie poprawił wyraźnie zakresu ruchu.',
          'Co z tego wynika: rozgrzej się lekkimi seriami i ruchem dynamicznym, a w każdym ćwiczeniu używaj pełnego zakresu, który kontrolujesz. Rozciągaj się, jeśli to lubisz albo potrzebujesz większego zakresu do swojego sportu. Nie musisz.',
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
    title: 'Ból czy zwykły dyskomfort? Kiedy przerwać, a kiedy szukać pomocy',
    summary: 'Pieczenie mięśni i zakwasy następnego dnia są normalne. Ostry ból, obrzęk albo drętwienie to sygnał, żeby przerwać.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Normalny dyskomfort na treningu',
        paragraphs: [
          'Ciężkie serie są nieprzyjemne. Pieczenie w pracującym mięśniu, ciężki oddech i zmęczenie pod koniec serii to coś zupełnie normalnego.',
          'Zakwasy dzień lub dwa później też są normalne, zwłaszcza po nowych ćwiczeniach. Ból powinien być tępy, rozlany po mięśniu i minąć w ciągu kilku dni.',
        ],
      },
      {
        heading: 'Sygnały, żeby przerwać',
        paragraphs: [
          'Jeśli ruch sprawia ból, przerwij ćwiczenie. Nie próbuj przez to przechodzić, bo możesz pogłębić kontuzję.',
          'Ból ostry, nagły albo umiejscowiony w stawie, a nie w mięśniu, to sygnał ostrzegawczy. Tak samo ból, który narasta w trakcie lub po treningu, albo nowy obrzęk.',
          'Szukaj pilnej pomocy, jeśli usłyszysz trzask, miejsce wygląda na zniekształcone, czujesz drętwienie lub mrowienie albo skóra robi się sina, szara lub zimna.',
        ],
      },
      {
        heading: 'Kiedy iść do lekarza lub fizjoterapeuty',
        paragraphs: [
          'Idź do specjalisty, jeśli masz silny ból, obrzęk lub siniak, nie możesz w ogóle obciążyć tego miejsca albo ból nie mija po kilku dniach.',
          'Zgłoś się też, jeśli drobne naciągnięcie się pogarsza albo nie poprawia mimo domowego leczenia. Większość łagodnych skręceń i naciągnięć mija w ciągu około dwóch tygodni. Poważne mogą trwać miesiącami.',
          'Zakwasy trwające ponad tydzień albo ciemny mocz po ciężkim treningu to nie są zwykłe zakwasy. Daj się zbadać.',
        ],
      },
      {
        heading: 'Powrót po drobnym urazie',
        paragraphs: [
          'Przez pierwsze dwa dni chroń to miejsce i daj mu odpocząć. Jeśli jest obrzęk, użyj lodu i lekkiego ucisku. Gdy ból na to pozwoli, zacznij delikatnie ruszać tym miejscem, żeby nie zesztywniało.',
          'Gdy wracasz, zacznij lżej niż wcześniej, od około połowy zwykłego wysiłku, i zwiększaj powoli. Jedna z placówek NHS radzi dokładać nie więcej niż około 10% tygodniowo.',
          'Lekki dyskomfort, który mija po treningu, zwykle jest w porządku. Jeśli ból robi się ostrzejszy albo większy, przerwij i zrób krok wstecz. Zapisz w dzienniku, jaki to był trening i jak się czujesz następnego dnia.',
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
    title: 'Trening siłowy dla kobiet: co mówią badania',
    summary: 'Kobiety reagują na trening siłowy podobnie jak mężczyźni. Daje siłę i wspiera kości oraz zdrowie na długie lata.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Czy od dźwigania zrobię się masywna?',
        paragraphs: [
          'Przegląd badań, w których mężczyźni i kobiety robili ten sam plan, wykazał podobny względny przyrost masy mięśni i siły nóg. Kobiety zyskały nawet więcej siły górnej części ciała w stosunku do punktu wyjścia.',
          'Kobiety dobrze reagują więc na trening siłowy. Mięśnie rosną powoli u wszystkich, a to ty decydujesz, jak trenujesz. Więc to ty decydujesz, dokąd to zmierza.',
        ],
      },
      {
        heading: 'Korzyści, których nie widać w lustrze',
        paragraphs: [
          'WHO zaleca regularne ćwiczenia wzmacniające mięśnie dorosłym w każdym wieku. W dużych badaniach populacyjnych osoby trenujące siłowo miały o 10 do 17% niższe ryzyko przedwczesnej śmierci, chorób serca, nowotworów i cukrzycy typu 2.',
          'Te badania pokazują związek, a nie dowód przyczyny. Największą korzyść widziano przy około 30 do 60 minutach tygodniowo. To dwa krótkie treningi.',
          'Liczą się też kości. Jedno badanie objęło kobiety po menopauzie z niską gęstością kości. Osiem miesięcy ciężkiego treningu siłowego i skoków pod okiem trenera, dwa razy w tygodniu, poprawiło gęstość kości kręgosłupa i biodra w porównaniu z lekkimi ćwiczeniami w domu.',
        ],
      },
      {
        heading: 'Twój plan nie musi być inny',
        paragraphs: [
          'Podstawy są takie same dla wszystkich. Dźwigaj z dobrą techniką, z czasem dokładaj ciężar lub powtórzenia i regularnie trenuj każdą partię mięśni. Zwykły szablon siłowy w zupełności wystarczy.',
          'A co z cyklem? Duży przegląd wykazał, że wyniki mogą lekko spadać w pierwszych dniach miesiączki. Efekt był znikomy, a badania w większości niskiej jakości. Inny przegląd ekspercki stwierdził, że brakuje dowodów, by faza cyklu w istotny sposób zmieniała siłę lub przyrost mięśni.',
          'Uczciwa odpowiedź brzmi: to zależy od osoby. Trenuj normalnie, odpuść trochę w dni, kiedy czujesz się gorzej, i używaj dziennika, żeby wychwycić własne wzorce.',
        ],
      },
      {
        heading: 'Ciąża i czas po porodzie',
        paragraphs: [
          'Służba zdrowia zachęca do aktywności w ciąży i często możesz dalej robić trening, który już robisz. Nowe ćwiczenia zaczynaj ostrożnie.',
          'Każda ciąża jest inna. Porozmawiaj z położną lub lekarzem o tym, co jest dla ciebie dobre, zwłaszcza jeśli masz jakąś chorobę. To samo dotyczy powrotu do dźwigania po porodzie.',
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
    title: 'Kreatyna: co robi i czy jej potrzebujesz',
    summary: 'Najlepiej przebadany suplement dla trenujących siłowo: co robi, ile brać i co badania mówią o bezpieczeństwie.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Co robi kreatyna',
        paragraphs: [
          'Kreatyna pomaga mięśniom uzupełniać szybkie źródło energii podczas krótkiego, ciężkiego wysiłku, na przykład ciężkiej serii. Organizm wytwarza ją sam, a mięso i ryby dostarczają więcej. Przy zwykłej diecie zapasy w mięśniach są jednak wypełnione tylko w około 60 do 80%.',
          'Przegląd 35 badań z 2022 roku wykazał, że kreatyna razem z treningiem siłowym dawała około 1,1 kg więcej beztłuszczowej masy ciała niż sam trening, w każdym wieku. Ta masa obejmuje też wodę, którą kreatyna wciąga do mięśni, więc nie całość to nowa tkanka mięśniowa.',
          'Przyrost siły jest mniejszy, ale realny. Przegląd 53 badań wykazał niewielki wzrost siły górnej części ciała, na przykład w wyciskaniu na ławce.',
          'U kobiet wyniki wyglądają słabiej. W przeglądzie z 2022 roku mężczyźni z kreatyną zyskali około 1,5 kg więcej beztłuszczowej masy. U kobiet przyrost był mały i niejednoznaczny statystycznie.',
        ],
      },
      {
        heading: 'Ile brać',
        paragraphs: [
          'Nie musisz robić fazy nasycenia. Bierz 3 do 5 g monohydratu kreatyny dziennie, a mięśnie wypełnią się w około cztery tygodnie.',
          'Faza nasycenia to około 20 g dziennie, w czterech porcjach po 5 g, przez 5 do 7 dni. Potem bierzesz 3 do 5 g dziennie. Działa szybciej, ale często dodaje 1 do 3 kg, głównie wody. Ponad 10 g naraz może podrażnić żołądek.',
        ],
      },
      {
        heading: 'Czy jest bezpieczna?',
        paragraphs: [
          'U zdrowych osób badania z dawkami do 30 g dziennie przez nawet pięć lat wykazały, że kreatyna jest bezpieczna i dobrze tolerowana. Jedyny regularnie zgłaszany skutek uboczny to wzrost masy ciała.',
          'Przy zwykłych dawkach badania nie wykazały uszkodzenia nerek u zdrowych osób. Kreatyna może podnieść kreatyninę w badaniu krwi, a ten wskaźnik służy do oceny pracy nerek. Powiedz lekarzowi, że ją bierzesz.',
          'Obawa o wypadanie włosów pochodzi z jednego małego badania z 2009 roku na 20 rugbystach, w którym wzrósł poziom hormonu DHT. W tym badaniu w ogóle nie mierzono włosów. Badanie z 2025 roku, które je mierzyło, nie wykazało zmian w DHT ani we włosach po 12 tygodniach. Było jednak małe i obejmowało tylko młodych mężczyzn.',
        ],
      },
      {
        heading: 'Czy warto ją brać?',
        paragraphs: [
          'Kreatyna przydaje się najbardziej, jeśli trenujesz siłowo albo robisz krótkie, ciężkie wysiłki. Starsze osoby też mogą skorzystać, ale tylko razem z treningiem siłowym. Sama kreatyna daje niewiele.',
          'Bierz 3 do 5 g dziennie i pomiń fazę nasycenia, chyba że chcesz szybszych efektów. Najpierw porozmawiaj z lekarzem, jeśli masz chorobę nerek lub inną chorobę, jesteś w ciąży albo przyjmujesz leki.',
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
    title: 'Kofeina przed treningiem: ile naprawdę pomaga',
    summary: 'Kofeina daje niewielki zastrzyk siły i wytrzymałości. Oto rozsądna dawka i sposób, żeby nie zepsuć sobie snu.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Czy pomaga?',
        paragraphs: [
          'W wielu badaniach, choć nie we wszystkich, kofeina poprawia wyniki. Dotyczy to wytrzymałości mięśniowej, siły, sprintu i skoków. Najwyraźniej pomaga w wysiłku wytrzymałościowym i wydaje się działać zarówno u osób trenujących, jak i nietrenujących.',
          'W treningu siłowym efekt jest mały. Przegląd 10 badań siłowych wykazał, że kofeina lekko podnosiła maksymalny ciężar na jedno powtórzenie. Efekt był wyraźny dla górnej części ciała, ale nie dla nóg.',
        ],
      },
      {
        heading: 'Ile i kiedy',
        paragraphs: [
          'Badania regularnie pokazują korzyści przy 3 do 6 mg na kg masy ciała, zwykle około 60 minut przed wysiłkiem. Nawet 2 mg na kg może działać. Bardzo wysokie dawki, około 9 mg na kg, dają więcej skutków ubocznych bez wyraźnej dodatkowej korzyści.',
          'Jeśli ważysz 70 kg, 3 mg na kg to około 210 mg. Europejscy eksperci od bezpieczeństwa żywności uznają pojedyncze dawki do około 200 mg, czyli mniej więcej 3 mg na kg, za bezpieczne dla zdrowych dorosłych, nawet w ciągu dwóch godzin przed ciężkim wysiłkiem. Zacznij więc od dolnej granicy.',
          'Nie wiadomo na pewno, czy osoby regularnie pijące kawę odczuwają słabszy efekt. Jedno badanie wykazało, że efekt znikał po czterech tygodniach codziennej kofeiny. Inne badania wciąż widziały korzyści u osób pijących ją na co dzień.',
        ],
      },
      {
        heading: 'Skutki uboczne i sen',
        paragraphs: [
          'Częste skutki uboczne to kołatanie serca, niepokój, bóle głowy i słaby sen. Twoja reakcja zależy częściowo od genów, więc niektórzy czują drżenie już po dużo mniejszej dawce.',
          'Kofeina może psuć sen długo po wypiciu. W jednym badaniu 400 mg wypite sześć godzin przed snem wciąż wyraźnie skracało sen. Europejscy eksperci od bezpieczeństwa żywności zauważają, że nawet 100 mg tuż przed snem może u części dorosłych pogorszyć sen.',
          'Europejski Urząd ds. Bezpieczeństwa Żywności (EFSA) i amerykańska FDA uznają do 400 mg dziennie za w porządku dla większości zdrowych dorosłych. Według FDA to mniej więcej dwa do trzech dużych kubków kawy (około 350 ml każdy).',
          'Jeśli jesteś w ciąży, limit EFSA to 200 mg dziennie. Czysta kofeina w proszku jest ryzykowna: około 1200 mg przyjęte szybko może wywołać drgawki.',
        ],
      },
      {
        heading: 'Jak spróbować',
        paragraphs: [
          'Zacznij od około 2 do 3 mg na kg mniej więcej godzinę przed treningiem i zobacz, jak się czujesz. Trzymaj się poniżej 400 mg dziennie łącznie. Jeśli trenujesz wieczorem, odpuść kofeinę przed treningiem.',
          'Porozmawiaj z lekarzem, zanim zaczniesz brać kofeinę do treningu, jeśli masz chorobę serca lub inną chorobę, jesteś w ciąży albo przyjmujesz leki.',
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
    title: 'Nawodnienie: ile pić, kiedy trenujesz',
    summary: 'Ile pić każdego dnia i wokół treningu, po czym poznać, że brakuje ci płynów, i kiedy liczą się elektrolity.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Ile pić każdego dnia',
        paragraphs: [
          'NHS sugeruje około 6 do 8 kubków lub szklanek płynów dziennie, ale nazywa to tylko wskazówką. Liczy się woda, chude mleko, herbata i kawa. Jedzenie też dostarcza trochę płynów.',
          'Potrzebujesz więcej, gdy jest gorąco, przy długiej aktywności, gdy chorujesz albo jesteś w ciąży lub karmisz piersią. Prosty test to kolor moczu: jasnożółty zwykle oznacza, że pijesz wystarczająco.',
        ],
      },
      {
        heading: 'Oznaki, że brakuje ci płynów',
        paragraphs: [
          'Częste oznaki to pragnienie, suchość w ustach, ból głowy, zawroty głowy lub zmęczenie oraz ciemny mocz o silnym zapachu albo rzadsze oddawanie moczu niż zwykle.',
          'Pij małymi łykami, a powinno ci się poprawić. Szukaj pomocy lekarskiej, jeśli nadal kręci ci się w głowie przy wstawaniu, serce bije bardzo szybko albo masz poczucie dezorientacji.',
        ],
      },
      {
        heading: 'Picie wokół treningu',
        paragraphs: [
          'Zaczynaj trening z dobrym nawodnieniem. W trakcie wysiłku typowy cel to nie stracić z potem więcej niż około 2% masy ciała. Większa utrata może pogorszyć wytrzymałość, zwłaszcza w upale. Jeśli ważysz 70 kg, 2% to 1,4 kg.',
          'Ludzie pocą się bardzo różnie, mniej więcej od 0,5 do 1,9 litra na godzinę, więc nie ma jednej właściwej ilości. Zważ się przed typowym treningiem i po nim, uwzględniając wypite płyny. Różnica to mniej więcej tyle, ile wody ubyło z potem.',
          'Pragnienie nie jest zbyt dokładną wskazówką w trakcie wysiłku, ale nie wlewaj w siebie dużo więcej, niż wypocisz. Za dużo płynów może rozcieńczyć sód we krwi. To hiponatremia. Zdarza się rzadko, ale jest groźna.',
        ],
      },
      {
        heading: 'Elektrolity i co robić',
        paragraphs: [
          'Napoje sportowe z elektrolitami i węglowodanami mogą w niektórych sytuacjach sprawdzić się lepiej niż woda, na przykład przy długich lub bardzo spoconych treningach. Ludzie tracą z potem różne ilości soli, więc indywidualny plan działa lepiej niż sztywna zasada.',
          'Pij regularnie przez cały dzień, pilnuj jasnego koloru moczu i zabieraj wodę na siłownię. Jeśli na treningach tracisz dużo masy z potem, pij więcej i rozważ elektrolity.',
          'Po chorobie z wymiotami lub biegunką zapytaj w aptece o doustne płyny nawadniające.',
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
    title: 'Jak zrzucić tłuszcz i nie stracić mięśni',
    summary: 'Trenuj dalej siłowo, jedz dużo białka i chudnij powoli, a utrzymasz mięśnie na redukcji.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Trzymaj umiarkowany deficyt',
        paragraphs: [
          'Żeby zrzucić tłuszcz, musisz jeść mniej, niż spalasz, ale duży deficyt utrudnia utrzymanie mięśni. Przegląd z 2022 roku wykazał, że deficyt około 500 kcal dziennie wystarczał, by zatrzymać przyrost beztłuszczowej masy. Autorzy radzili zostać poniżej tej wartości, jeśli chcesz chronić mięśnie.',
          'Celuj w utratę około 0,5 do 1% masy ciała tygodniowo. Jeśli ważysz 80 kg, to mniej więcej 0,4 do 0,8 kg tygodniowo.',
          'Wolniej może znaczyć lepiej. W badaniu na sportowcach wyczynowych ci, którzy tracili około 0,7% tygodniowo, zyskali beztłuszczową masę w trakcie diety. Ci, którzy chudli szybciej, nie zyskali.',
        ],
      },
      {
        heading: 'Trenuj dalej siłowo',
        paragraphs: [
          'Trening siłowy daje ciału powód, żeby zachować mięśnie na diecie. U starszych osób z otyłością dodanie treningu siłowego do diety zapobiegło około 93% utraty mięśni, którą widziano przy samej diecie, przy podobnej utracie tłuszczu. Ten przegląd objął tylko sześć badań.',
          'Siła też może się utrzymać. Ten sam przegląd z 2022 roku wykazał podobne przyrosty siły z deficytem kalorycznym i bez niego, nawet gdy przyrost beztłuszczowej masy był mniejszy.',
        ],
      },
      {
        heading: 'Jedz więcej białka',
        paragraphs: [
          'Przy budowie mięśni korzyści przestają rosnąć przy około 1,6 g białka na kg masy ciała dziennie, ale górna granica sięga około 2,2 g. Gdy jesz mniej, zapotrzebowanie na białko wydaje się rosnąć, więc na deficycie celuj w górną granicę. Jeśli ważysz 75 kg, to około 165 g.',
          'W jednym badaniu młodzi mężczyźni byli na ostrym deficycie 40% i ciężko trenowali. Ci, którzy jedli 2,4 g na kg zamiast 1,2 g, zyskali w cztery tygodnie około 1,2 kg więcej beztłuszczowej masy i stracili więcej tłuszczu.',
        ],
      },
      {
        heading: 'Jak to połączyć',
        paragraphs: [
          'Jedz około 500 kcal dziennie lub mniej poniżej zapotrzebowania i celuj w utratę 0,5 do 1% masy ciała tygodniowo. Trenuj siłowo jak zwykle i podnieś białko w stronę 2,2 g na kg. Jeśli ciężary mocno spadają, zwolnij tempo chudnięcia.',
          'Jeśli masz chorobę, jesteś w ciąży albo bierzesz leki wpływające na apetyt lub poziom cukru we krwi, porozmawiaj z lekarzem, zanim zaczniesz dietę.',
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
    title: 'Trening siłowy z wiekiem',
    summary: 'Nigdy nie jest za późno, żeby stać się silniejszym. Trening siłowy pomaga starszym osobom zachować siłę, równowagę i samodzielność.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Co dzieje się z mięśniami z wiekiem',
        paragraphs: [
          'Sarkopenia to stopniowa utrata siły i masy mięśni. Często występuje w starszym wieku, ale może zacząć się wcześniej. Specjaliści uznają dziś niską siłę za jej główny objaw.',
          'Długoterminowe badania osób w wieku około 75 lat pokazują, że masa mięśni spada o mniej więcej 0,6 do 1% rocznie. Siła spada szybciej, o około 2,5 do 4% rocznie. Utrata siły jest mocniej związana z niepełnosprawnością i przedwczesną śmiercią niż utrata masy mięśni.',
        ],
      },
      {
        heading: 'Co daje trening siłowy',
        paragraphs: [
          'Trening siłowy działa w każdym wieku. Przegląd 49 badań u dorosłych po pięćdziesiątce wykazał średnio około 1,1 kg więcej beztłuszczowej masy. Większa objętość treningu dawała większe przyrosty.',
          'W klasycznym małym badaniu dziesięć schorowanych osób z domu opieki, w wieku około 90 lat, przez osiem tygodni trenowało siłowo z dużym ciężarem. Dziewięć osób, które dotrwały do końca, średnio ponad dwukrotnie zwiększyło siłę nóg i zaczęło lepiej chodzić.',
          'Ruch pomaga też zapobiegać upadkom. Duży przegląd Cochrane wykazał, że programy ćwiczeń zmniejszały liczbę upadków o około 23%. Programy łączące równowagę i siłę zmniejszały ją prawdopodobnie o około jedną trzecią. Dowody dla samego treningu siłowego są mniej pewne.',
        ],
      },
      {
        heading: 'Ile i jak bezpiecznie zacząć',
        paragraphs: [
          'WHO zaleca dorosłym ćwiczenia wzmacniające mięśnie co najmniej 2 dni w tygodniu. Starszym osobom zaleca dodatkowo różnorodną aktywność łączącą równowagę i siłę 3 lub więcej dni w tygodniu, żeby zapobiegać upadkom.',
          'Zacznij od tego, co możesz teraz, i zwiększaj powoli. Każda aktywność jest lepsza niż żadna. W badaniach nad zapobieganiem upadkom skutki uboczne to głównie drobne bóle i naciągnięcia.',
          'Porozmawiaj z lekarzem, zanim zaczniesz, jeśli masz długą przerwę od ćwiczeń albo jakąś chorobę.',
        ],
      },
      {
        heading: 'Od czego zacząć',
        paragraphs: [
          'Trenuj główne partie mięśni co najmniej dwa razy w tygodniu i dodaj ćwiczenia równowagi, na przykład stanie na jednej nodze albo tai chi. Przysiady do krzesła, wejścia na stopień, wiosłowanie i pompki przy ścianie to łatwy start.',
          'Jeśli pomagasz rodzicowi lub starszemu krewnemu, zacznijcie lekko, pilnujcie dobrej techniki i cieszcie się z małych postępów. Można stać się silniejszym nawet po dziewięćdziesiątce.',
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
