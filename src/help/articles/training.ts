import type { HelpArticle } from '../help-content'

export const TRAINING_ARTICLES: HelpArticle[] = [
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
]
