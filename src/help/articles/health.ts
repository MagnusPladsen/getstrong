import type { HelpArticle } from '../help-content'

export const HEALTH_ARTICLES: HelpArticle[] = [
  {
    slug: 'why-train',
    category: 'health',
    title: 'Why train?',
    summary: 'What regular training does for your body, mood and brain — now and later in life.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Your 20s and 30s pay off later',
        paragraphs: [
          'Muscle mass and strength peak in early adulthood and then slowly decline. When that loss goes far enough it is called sarcopenia, and it is linked to falls, frailty and losing independence in old age.',
          'Strength training is the main tool we have to slow that decline. The muscle and habits you build now are a reserve you draw on for decades.',
          'People who do muscle-strengthening activities have around 10–17% lower risk of dying early and of heart disease, cancer and type 2 diabetes, compared with people who do none.',
        ],
      },
      {
        heading: 'Mood and depression',
        paragraphs: [
          'Exercise reliably reduces symptoms of depression. A large 2024 review of over 200 trials found walking or jogging, yoga and strength training among the most effective options, with bigger effects at higher intensity.',
          'Strength training on its own reduces depressive symptoms, whether or not people gain much strength.',
          'Being active also seems to protect against developing depression in the first place.',
        ],
      },
      {
        heading: 'Brain, thinking and energy',
        paragraphs: [
          'In older adults, a year of regular aerobic exercise increased the size of the hippocampus — a brain area central to memory — and improved memory.',
          'Regular exercise also raises feelings of energy and reduces fatigue, including in people who are not ill.',
        ],
      },
      {
        heading: 'How much is enough?',
        paragraphs: [
          'The WHO recommends adults get 150–300 minutes of moderate activity a week (or 75–150 minutes of vigorous activity), plus muscle-strengthening work on at least two days a week.',
          'Some is better than none. Start where you are and build up.',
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
    title: 'Sleep and recovery',
    summary: 'You get stronger between workouts, not during them.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Growth happens while you rest',
        paragraphs: [
          'Training is the signal; recovery is when your body rebuilds. Without enough rest, the same training gives you less.',
        ],
      },
      {
        heading: 'Sleep is the biggest lever',
        paragraphs: [
          'Sleep experts recommend that adults get at least 7 hours a night, regularly.',
          'In one study, a single night without sleep cut muscle building after a meal by 18%, raised the stress hormone cortisol and lowered testosterone.',
          'Keep a steady bedtime, a dark and cool room, and put screens and caffeine away in the hours before bed.',
        ],
      },
      {
        heading: 'Rest days and sore muscles',
        paragraphs: [
          'Give a muscle group a day or two before training it hard again. Easy walks or light cardio on rest days are fine and can help you feel less stiff.',
          'Soreness a day or two after a new exercise is normal and fades as you train regularly. Sharp pain, or pain in a joint, is a reason to stop and get it checked.',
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
    title: 'Protein basics',
    summary: 'How much protein you need, when to eat it and whether you need shakes.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'How much',
        paragraphs: [
          'For building muscle, gains level off at around 1.6 g of protein per kg of bodyweight a day for most people. Someone who weighs 75 kg would aim for about 120 g.',
          'Eating more than that does not add more muscle, but up to about 2.2 g per kg can help protect muscle while you lose fat.',
          'The protein calculator works out your target from your bodyweight and goal.',
        ],
      },
      {
        heading: 'Spread it out',
        paragraphs: [
          'Aim for about 20–40 g of protein in each meal, spread over three or four meals a day, rather than most of it at once.',
        ],
      },
      {
        heading: 'Food first',
        paragraphs: [
          'Meat, fish, eggs, dairy, beans, lentils and tofu are good sources. Protein powder is not needed, but it is a handy way to reach your target when food alone falls short.',
          'If you have kidney disease or another medical condition, talk to your doctor before raising your protein intake.',
        ],
      },
    ],
    sources: [
      { label: 'Morton et al. (2018) Protein supplementation and resistance training-induced gains: meta-analysis. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2017-097608' },
      { label: 'Jäger et al. (2017) ISSN position stand: protein and exercise. J Int Soc Sports Nutr', url: 'https://doi.org/10.1186/s12970-017-0177-8' },
    ],
  },
]
