export interface HelpSource {
  label: string
  url: string
}

export interface HelpArticle {
  slug: string
  title: string
  summary: string
  isMentalHealth: boolean
  sections: { heading: string; paragraphs: string[] }[]
  sources: HelpSource[]
}

export interface Helpline {
  name: string
  phone?: string
  detail: string
  url: string
}

export const NORWAY_HELPLINES: Helpline[] = [
  { name: 'Emergency (ambulance)', phone: '113', detail: 'If someone is in immediate danger.', url: 'https://www.helsenorge.no/en/' },
  { name: 'Legevakt (out-of-hours doctor)', phone: '116 117', detail: 'Urgent help when your GP is closed.', url: 'https://www.helsenorge.no/en/' },
  { name: 'Mental Helse Hjelpetelefonen', phone: '116 123', detail: 'Free, anonymous, open 24/7.', url: 'https://mentalhelse.no' },
  { name: 'Kirkens SOS', phone: '22 40 00 40', detail: 'Crisis line, open 24/7. Chat also available.', url: 'https://www.kirkens-sos.no' },
  { name: 'ROS — eating disorders', detail: 'Advice and support about eating disorders.', url: 'https://www.nettros.no' },
]

export const INTERNATIONAL_HELPLINE: Helpline = {
  name: 'Find A Helpline',
  detail: 'Free directory of crisis lines in over 130 countries.',
  url: 'https://findahelpline.com',
}

export const HELP_ARTICLES: HelpArticle[] = [
  {
    slug: 'why-train',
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
    slug: 'low-motivation',
    title: 'When motivation is low',
    summary: 'Practical ways to keep going on the days you don’t feel like it.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Motivation follows action',
        paragraphs: [
          'Most people don’t feel motivated before they start — the feeling often shows up a few minutes in. Aim to start, not to feel ready.',
          'Make the first step tiny: put on your training clothes, or promise yourself just one exercise. You can stop after that if you still want to.',
        ],
      },
      {
        heading: 'Make it easier to show up',
        paragraphs: [
          'Train at the same times each week so it becomes routine rather than a daily decision.',
          'Use templates so you never have to plan on the spot, and keep sessions short when life is busy. A 20-minute workout you do beats a 90-minute one you skip.',
          'Look at your Progress page. Seeing the line go up over months is more motivating than any single day.',
        ],
      },
      {
        heading: 'When it is more than a slump',
        paragraphs: [
          'If you have lost interest in most things, feel low most days for more than two weeks, or struggle with sleep, appetite or hope, that can be depression — and it is treatable. Talk to your doctor.',
        ],
      },
    ],
    sources: [
      { label: 'NHS — Depression in adults: symptoms', url: 'https://www.nhs.uk/mental-health/conditions/depression-in-adults/symptoms/' },
    ],
  },
  {
    slug: 'back-after-a-break',
    title: 'Getting back after a break',
    summary: 'How to return to training without getting hurt or discouraged.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Start lighter than you think',
        paragraphs: [
          'Strength comes back faster than it was first built, but your joints and tendons need time too. For your first sessions, use clearly lighter weights than before and fewer sets, and let the first week feel easy.',
          'Expect some muscle soreness in the first week. It fades quickly as you train regularly again.',
        ],
      },
      {
        heading: 'Build back over a few weeks',
        paragraphs: [
          'Add weight or a set each session as long as your form stays good. How quickly your old numbers come back depends on how long the break was — after a short one it can be a few weeks, after a long one expect longer.',
          'A break is not lost progress. Coming back is the habit that matters most over a lifetime of training.',
        ],
      },
    ],
    sources: [],
  },
  {
    slug: 'body-image',
    title: 'Body image and body dysmorphia',
    summary: 'When thoughts about how you look start to take over.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Training for how you feel',
        paragraphs: [
          'Many people start training to change how they look, and that is fine. It can help to also set goals about what your body can do — lifting more, running further, feeling better — because those keep improving even when the mirror seems not to.',
        ],
      },
      {
        heading: 'What body dysmorphia is',
        paragraphs: [
          'Body dysmorphic disorder (BDD) is a mental health condition where someone spends a lot of time worrying about flaws in their appearance that others often can’t see.',
          'One form, muscle dysmorphia, is the belief that your body is too small or not muscular enough, even when it is not. It was first described in weightlifters and bodybuilders.',
        ],
      },
      {
        heading: 'Signs to take seriously',
        paragraphs: [
          'Checking mirrors constantly or avoiding them completely, comparing yourself to others all the time, training through injury, or feeling panic when you miss a session.',
          'Rigid eating that controls your life, or using steroids or other substances to change your body.',
          'If this sounds like you, you are not alone and it can be treated. Talk to your doctor, or contact one of the helplines below.',
        ],
      },
    ],
    sources: [
      { label: 'NHS — Body dysmorphic disorder (BDD)', url: 'https://www.nhs.uk/mental-health/conditions/body-dysmorphia/' },
      { label: 'Pope et al. (1997) Muscle dysmorphia: an underrecognized form of body dysmorphic disorder. Psychosomatics', url: 'https://doi.org/10.1016/S0033-3182(97)71400-2' },
    ],
  },
]

export function findHelpArticle(slug: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((article) => article.slug === slug)
}
