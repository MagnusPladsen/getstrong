import type { HelpArticle } from '../../help-content'

export const TECHNIQUE_ARTICLES: HelpArticle[] = [
  {
    slug: 'control-beats-heavy',
    category: 'technique',
    title: 'Control beats heavy: get more from every rep',
    summary: 'A lighter weight lifted slowly and cleanly builds more than a heavy one thrown around.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Fight gravity, don’t throw the weight',
        paragraphs: [
          'Muscles grow from the work they do, not from the number on the plate. When you swing, bounce or jerk a weight, momentum and other body parts take over part of the job. The muscle you meant to train gets less of it.',
          'Treat every rep as a fight with gravity. Lift with control, lower with control, and keep the weight on the muscle the whole way.',
        ],
      },
      {
        heading: 'Lighter weights build muscle too',
        paragraphs: [
          'A review of 21 studies found that lighter loads (60% of your max or less) built as much muscle as heavy loads, as long as the sets were taken close to failure.',
          'Heavy weights are better for one thing: your maximal one-rep strength. If you want muscle and everyday strength, a weight you can move cleanly for 8 to 15 reps does the job. It is also easier on joints and tendons.',
          'Adding weight that forces bad form buys you risk, not extra growth.',
        ],
      },
      {
        heading: 'Go slow on the way down',
        paragraphs: [
          'Lowering the weight is half the work. Don’t let it drop. Take about 2 to 3 seconds to lower it, feel the stretch at the bottom, then lift.',
          'Muscles are strongest while lowering. Training that phase well has been linked to bigger gains in strength and size.',
          'Slow does not mean super slow. Reps lasting from half a second up to about 8 seconds build muscle about equally. Very slow reps of 10 seconds or more seem to work less well. Aim for control, not crawling.',
        ],
      },
      {
        heading: 'How it looks in practice',
        paragraphs: [
          'Lift in about 1 to 2 seconds and lower in about 2 to 3 seconds. Use the full range you can control. No bouncing out of the bottom.',
          'Pick a weight you can do for 8 to 15 clean reps. The last 1 to 3 reps should be hard, but your form should still look like the first rep. You don’t need to go all the way to failure.',
          'When your form breaks, the set is over. Next session, try for one more clean rep before you add weight.',
        ],
      },
      {
        heading: 'Nobody is impressed by ego lifting',
        paragraphs: [
          'Anyone who has trained for a few years has learned this, usually the hard way. They can tell a heavy, sloppy rep from a controlled one at a glance, and the controlled one is what they respect.',
          'Leave your ego at the door. The person lifting lighter with perfect form is the one still training, and still growing, years from now.',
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
    title: 'How to warm up',
    summary: 'A short warm-up that gets you ready to lift without wasting time.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Why bother',
        paragraphs: [
          'Warming up helps you lift better. A review of 32 studies found it improved performance in most of the measures tested, with little sign that it ever hurts.',
          'It also gives you a few minutes to check how your body feels today before the weights get heavy.',
        ],
      },
      {
        heading: 'A simple routine',
        paragraphs: [
          'Start with 5 to 10 minutes of easy cardio, like a brisk walk, a light jog or the bike. Keep going until you feel warm and breathe a little faster.',
          'Then move the joints you are about to use: leg swings, hip circles, arm circles, bodyweight squats or lunges.',
          'Finish with 1 or 2 lighter sets of your first exercise. For example, do half your working weight for 8 to 10 reps, then a bit heavier for a few reps.',
        ],
      },
      {
        heading: 'Save long stretches for later',
        paragraphs: [
          'Holding long static stretches right before lifting can briefly reduce your strength. Use moving stretches in your warm-up. Keep long holds for after training or a separate session.',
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
    title: 'How to breathe and brace on heavy lifts',
    summary: 'Why a held breath helps on heavy sets, how to brace, and who should breathe through the lift instead.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What bracing does',
        paragraphs: [
          'Bracing means taking a big breath and tightening your stomach muscles around it before you move the weight. Holding that breath against a closed throat is called the Valsalva maneuver.',
          'A 2013 review found that this breath hold raises the pressure inside your abdomen. That pressure may help keep your spine and trunk stiff under a heavy load.',
        ],
      },
      {
        heading: 'When to breathe',
        paragraphs: [
          'On a heavy set, breathe in and brace before each rep. That goes for lifts that start at the top, like a squat, and at the floor, like a deadlift. Hold the brace through the hardest part of the rep. Then breathe out at the end and reset for the next one.',
          'The same review notes that a short breath hold is hard to avoid above about 80% of your max, or when a lighter set gets close to failure. On warm-ups and small exercises like curls, just breathe steadily: out as you lift, in as you lower.',
        ],
      },
      {
        heading: 'Blood pressure and who should be careful',
        paragraphs: [
          'Blood pressure climbs a lot during heavy lifting. In a small 1985 study of five experienced bodybuilders, the average peak during a heavy double-leg press reached 320/250 mmHg. Part of that rise came from the breath hold.',
          'In another small study, athletes did a max leg press two ways. With a full breath hold, the average peak was about 311/284 mmHg. With a slow breath out, it was about 198/175 mmHg.',
          'If you have high blood pressure, especially if it is not well controlled, skip very heavy lifts and don’t hold your breath. Breathe out as you lift or push and in as you lower. Talk to a doctor before lifting heavy if you have high blood pressure or a heart condition.',
        ],
      },
      {
        heading: 'What to do',
        paragraphs: [
          'For heavy sets of squats, deadlifts and presses, a big breath and a firm brace is normal and useful. The review found that health risks from bracing in healthy lifters are unconfirmed, though the research is limited.',
          'For lighter sets, machines and small muscles, breathe out on the effort and in on the way down. Use the rest timer to get your breathing back to normal before the next set.',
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
    title: 'Full range of motion vs partial reps',
    summary: 'What research says about range of motion for muscle and strength, and where partial reps fit in.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Full range is the safe default',
        paragraphs: [
          'Use the full range on most exercises. A 2021 meta-analysis of 16 studies found that full range training built more strength than partial range training. It also built more muscle in the legs.',
          'A 2023 meta-analysis also favored full range for most outcomes, but the differences were trivial to small. Full range wins, just not by a huge margin.',
        ],
      },
      {
        heading: 'You get strong in the range you train',
        paragraphs: [
          'Strength gains tend to be specific to the part of the movement you practice. If you only do quarter squats, expect your quarter squat to improve more than your deep squat.',
          'That is one more reason to use the full range on your main lifts. It makes you strong through the whole movement, not only the easy part.',
        ],
      },
      {
        heading: 'What about lengthened partials?',
        paragraphs: [
          'Lengthened partials are reps done only in the stretched part of a movement, like the bottom half of a calf raise. Some small studies found they built as much muscle as full reps or more, for example in the calves and thighs.',
          'A large 2025 trial with about 300 people across 15 sites found that full reps and lengthened partials gave practically the same gains in arm and thigh size. They are a useful option, not a shortcut.',
          'Partials done only in the short, easy part of a movement look less useful for growth. In one knee-extension study, that group grew less than the groups that trained the stretched position.',
        ],
      },
      {
        heading: 'What to do',
        paragraphs: [
          'Use the full range you can control on most exercises. Go as deep as your mobility allows without losing your position.',
          'If a joint hurts at the end of the range, a shorter range is a fair choice. One review lists injury and personal preference as good reasons to use partials.',
          'Curious about lengthened partials? Try them on one exercise, like calf raises or leg extensions, and note it in your log so you can compare.',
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
    title: 'Free weights vs machines: which should you use?',
    summary: 'Free weights and machines build similar muscle and strength. Here is how to choose.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What the research says',
        paragraphs: [
          'Both work about equally well. A 2023 meta-analysis pooled 13 studies with over 1,000 adults who trained for at least 6 weeks. Compared head to head, free weights and machines gave similar gains in strength, jump height and muscle size.',
          'Single studies agree. In one, 46 young adults trained with either free weights or machines for 8 weeks and gained similar muscle and strength on most tests.',
          'In another, 38 trained men did barbell or machine versions of the same lifts for 8 weeks. The results were similar, with no extra joint discomfort in either group.',
        ],
      },
      {
        heading: 'You get better at what you practice',
        paragraphs: [
          'Strength is specific to the tool. In the meta-analysis, people who trained with free weights improved more on free-weight tests. People who trained on machines tended to improve more on machine tests.',
          'So if you want a bigger barbell squat, squat with a barbell. If you just want to get stronger and build muscle, either works.',
        ],
      },
      {
        heading: 'Pros and cons',
        paragraphs: [
          'Machines guide the path of the weight, so they are quick to learn and easy to adjust. You can push close to failure without worrying about balance.',
          'Free weights ask for more balance and control, so they take more practice. A barbell, some plates and a bench cover a lot of exercises, which helps if you train at home.',
        ],
      },
      {
        heading: 'How to choose',
        paragraphs: [
          'Pick what you enjoy, can do with good form and can get to regularly. The meta-analysis authors concluded that the choice comes down to your own preferences and goals.',
          'A mix works well for most people: a few free-weight basics like squats, presses and rows, plus machines for extra work. Whatever you choose, add weight or reps over time.',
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
