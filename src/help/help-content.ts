export interface HelpSource {
  label: string
  url: string
}

export type ArticleCategory = 'training' | 'mindset' | 'health' | 'support'

export const ARTICLE_CATEGORIES: { id: ArticleCategory; title: string }[] = [
  { id: 'training', title: 'Train smarter' },
  { id: 'mindset', title: 'Mindset' },
  { id: 'health', title: 'Health' },
  { id: 'support', title: 'Support' },
]

export interface HelpArticle {
  slug: string
  title: string
  summary: string
  category: ArticleCategory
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
    slug: 'control-beats-heavy',
    category: 'training',
    title: 'Control beats heavy: get more from every rep',
    summary: 'Why a lighter weight lifted slowly and cleanly builds more than a heavy one thrown around.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Fight gravity, don’t throw the weight',
        paragraphs: [
          'Your muscles grow from the work they do, not from the number on the plate. When you swing, bounce or jerk a weight, momentum and other body parts do part of the job, and the muscle you meant to train gets less of it.',
          'Treat every rep as a fight with gravity. Lift with control, lower with control, and keep the weight on the muscle the whole way.',
        ],
      },
      {
        heading: 'Lighter weights build muscle too',
        paragraphs: [
          'A review of 21 studies found that lighter loads (60% of your max or less) built as much muscle as heavy loads, as long as the sets were taken close to failure.',
          'Heavy weights are better for one thing: your maximal one-rep strength. If muscle and everyday strength are your goal, a weight you can move cleanly for 8–15 reps does the job, with less strain on joints and tendons.',
          'So adding weight that forces bad form buys you risk, not extra growth.',
        ],
      },
      {
        heading: 'Slow on the way down',
        paragraphs: [
          'The lowering half of a rep is half of the work. Don’t let the weight drop. Take about 2–3 seconds to lower it, feel the stretch at the bottom, then lift.',
          'Muscles are strongest while lowering, and training that phase well has been linked to bigger gains in strength and size.',
          'Slow does not mean super slow. Studies show reps lasting from half a second up to about 8 seconds build muscle about equally, while very slow reps of 10 seconds or more seem to work less well. Controlled is the goal, not crawling.',
        ],
      },
      {
        heading: 'How it looks in practice',
        paragraphs: [
          'Lift in about 1–2 seconds, lower in about 2–3 seconds, and use the full range you can control. No bouncing out of the bottom.',
          'Pick a weight you can do for 8–15 clean reps. The last 1–3 reps should be hard, but your form should still look like the first rep. Going all the way to failure is not needed.',
          'When your form breaks, the set is over. Next session, try for one more clean rep before you add weight.',
        ],
      },
      {
        heading: 'Nobody is impressed by ego lifting',
        paragraphs: [
          'Everyone who has trained for a few years has learned this, usually the hard way. They can tell a heavy, sloppy rep from a controlled one at a glance, and it is the controlled one they respect.',
          'Leave your ego at the door. The person lifting lighter with perfect form is the one still training and still growing years from now.',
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
    category: 'training',
    title: 'How to warm up',
    summary: 'A short warm-up that gets you ready to lift without wasting time.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Why bother',
        paragraphs: [
          'A review of 32 studies found that warming up improved performance in most of the measures tested, with little sign that it ever hurts.',
          'It also gives you a few minutes to check how your body feels today before the weights get heavy.',
        ],
      },
      {
        heading: 'A simple routine',
        paragraphs: [
          'Start with 5–10 minutes of easy cardio, like a brisk walk, a light jog or the bike, until you feel warm and breathe a little faster.',
          'Then move through the joints you are about to use: leg swings, hip circles, arm circles, bodyweight squats or lunges.',
          'Finish with 1–2 lighter warm-up sets of your first exercise, for example half your working weight for 8–10 reps, then a bit heavier for a few reps.',
        ],
      },
      {
        heading: 'Save long stretches for later',
        paragraphs: [
          'Holding long static stretches right before lifting can briefly reduce strength. Use moving stretches in your warm-up, and keep long holds for after training or a separate session.',
        ],
      },
    ],
    sources: [
      { label: 'Fradkin et al. (2010) Effects of warming-up on physical performance: systematic review with meta-analysis. J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0b013e3181c643a0' },
      { label: 'Behm & Chaouachi (2011) Acute effects of static and dynamic stretching on performance. Eur J Appl Physiol', url: 'https://doi.org/10.1007/s00421-011-1879-2' },
    ],
  },
  {
    slug: 'progressive-overload',
    category: 'training',
    title: 'Progressive overload: how you keep getting stronger',
    summary: 'Your body adapts to what you ask of it, so ask for a little more over time.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'The one rule behind progress',
        paragraphs: [
          'Muscles adapt to the work you give them. Once a weight feels easy, it stops being a reason to grow. To keep improving, the challenge has to rise slowly over weeks and months.',
        ],
      },
      {
        heading: 'Ways to add a little more',
        paragraphs: [
          'Do one more rep with the same weight. Add a small amount of weight once you reach the top of your rep range. Add a set. Or do the same work with cleaner, more controlled reps.',
          'A simple method: pick a range like 8–12 reps. When you can do 12 clean reps on every set, add the smallest weight step and start again near 8.',
          'GetStrong fills in your last weights and suggests when to go up, so you can see what to beat each time.',
        ],
      },
      {
        heading: 'Slow and steady wins',
        paragraphs: [
          'Progress will not be a straight line. Some sessions you will match last time, and that is fine. Over months, small steps add up to big changes.',
          'Never add weight at the cost of form. A heavier rep that breaks form is not progress.',
        ],
      },
    ],
    sources: [
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
    ],
  },
  {
    slug: 'sets-reps-rest',
    category: 'training',
    title: 'Sets, reps and rest: what actually matters',
    summary: 'How many reps, how many sets and how long to rest, without overthinking it.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Reps',
        paragraphs: [
          'For muscle, a wide range of reps works, from heavy sets of around 6 to lighter sets of 20 or more, as long as the sets are hard. Heavy, low-rep sets matter most if your goal is the most you can lift once.',
          'If you are new, sets of 8–12 reps are a good place to start. They are heavy enough to build strength and light enough to practise good form.',
        ],
      },
      {
        heading: 'Sets',
        paragraphs: [
          'More weekly sets for a muscle generally means more growth, up to a point. A good starting point is about 10 hard sets per muscle group a week, spread over your sessions.',
          'Hard means the last few reps are a real effort, with 1–3 reps left in the tank.',
        ],
      },
      {
        heading: 'Rest',
        paragraphs: [
          'In one study, resting 3 minutes between sets built more strength and muscle than resting 1 minute, because people could do more reps on the next set.',
          'Rest about 2–3 minutes on big lifts like squats, presses and rows, and 1–2 minutes on smaller exercises. The rest timer starts on its own after each set.',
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
    slug: 'weekly-plan',
    category: 'training',
    title: 'Building your training week',
    summary: 'How often to train and how to split it up so it fits your life.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'How often',
        paragraphs: [
          'When the total weekly work is the same, training a muscle once, twice or three times a week builds about the same amount of muscle. Pick the schedule you can keep.',
          'Two to four sessions a week is plenty for most people. The WHO recommends strength training on at least two days a week.',
        ],
      },
      {
        heading: 'Three simple setups',
        paragraphs: [
          'Two or three days: full-body sessions, each with a squat or leg press, a push, a pull and a hinge like a deadlift or hip thrust.',
          'Four days: upper body and lower body, twice each.',
          'Five or more days: push, pull and legs. The built-in Push, Pull, Leg and Core templates are a ready-made start.',
        ],
      },
      {
        heading: 'Make it stick',
        paragraphs: [
          'Set a weekly goal you can hit even in a busy week. Hitting 3 sessions every week for a year beats 6 sessions for a month.',
          'Put big, multi-joint exercises first in a session, while you are fresh, and smaller exercises after.',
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
  {
    slug: 'low-motivation',
    category: 'mindset',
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
    category: 'mindset',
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
    category: 'support',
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

export function articlesInCategory(category: ArticleCategory): HelpArticle[] {
  return HELP_ARTICLES.filter((article) => article.category === category)
}

/** Other articles in the same group, for the end of an article. */
export function relatedArticles(article: HelpArticle, count: number): HelpArticle[] {
  return articlesInCategory(article.category)
    .filter((other) => other.slug !== article.slug)
    .slice(0, count)
}

export function findHelpArticle(slug: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((article) => article.slug === slug)
}
