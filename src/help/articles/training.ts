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
  {
    slug: 'muscle-soreness-doms',
    category: 'training',
    title: 'Sore after training? What DOMS means and what helps',
    summary: 'Muscle soreness is normal after new or hard training, but it is not a score for how good your workout was.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What DOMS is',
        paragraphs: [
          'DOMS stands for delayed onset muscle soreness. It is the stiff, tender feeling that shows up a day or so after a workout, not during it.',
          'It usually starts one to three days after training and fades within a few days. It rarely lasts more than about five days.',
          'It is most common when you try something new, come back after a break, or do more than you are used to. Lowering a weight slowly, lunges and walking downhill are classic triggers.',
        ],
      },
      {
        heading: 'Soreness is not a measure of a good workout',
        paragraphs: [
          'Being sore does not mean you grew more muscle. In one study, two groups gained the same size and strength, even though only one group got sore and showed signs of muscle damage at the start.',
          'Another study found that the early, damage-heavy weeks of training were not what drove muscle growth. Growth tracked better with training once the damage had calmed down.',
          'Your muscles also adapt quickly. After one hard session, the same workout causes much less soreness next time. So feeling less sore usually means you adapted, not that the session was too easy.',
        ],
      },
      {
        heading: 'What actually helps',
        paragraphs: [
          'Gentle movement is the most reliable way to ease the ache, but the relief only lasts while you are moving. Light cardio or an easy session for other muscles works well.',
          'In a large review, massage did the most to reduce soreness. Active recovery, compression clothing, cold water and contrast baths helped a bit too.',
          'Stretching does not seem to reduce soreness. Neither do ultrasound or electrical stimulation, based on an older review.',
        ],
      },
      {
        heading: 'Practical takeaways',
        paragraphs: [
          'Ease into new exercises over one to two weeks instead of going all out on day one. Keep the first sessions of a new program a little lighter.',
          'If you are very sore, train other muscle groups or go lighter for a day or two. You do not need to chase soreness to make progress.',
          'Soreness that lasts more than a week, feels sharp and constant, or comes with a lot of swelling is not normal DOMS. Dark or bloody urine after hard training needs medical care straight away.',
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
    title: 'Cardio and strength together: does cardio kill your gains?',
    summary: 'Doing cardio alongside lifting barely affects muscle or strength for most people. Here is how to combine them.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'The interference effect',
        paragraphs: [
          'The worry is simple: cardio might blunt the muscle and strength you build from lifting. Researchers call this the interference effect.',
          'Early studies did find some interference. A 2012 meta-analysis saw smaller gains when lifters added a lot of cardio, especially running, and more cardio sessions and longer sessions were linked to smaller gains.',
        ],
      },
      {
        heading: 'What newer research says',
        paragraphs: [
          'A 2022 meta-analysis of 43 studies found that adding cardio did not reduce gains in muscle size or maximal strength compared with lifting alone.',
          'The one thing that did suffer was explosive strength, like jumping and fast movements. That drop was bigger when cardio and lifting were done in the same session.',
          'The two reviews disagree on whether running is worse than cycling. The newer one found no clear difference, so the honest answer is that it is not settled.',
        ],
      },
      {
        heading: 'Why it is worth doing both',
        paragraphs: [
          'The WHO recommends 150 to 300 minutes of moderate cardio, or 75 to 150 minutes of vigorous cardio, each week for adults. It also recommends muscle-strengthening activity on two or more days a week.',
          'So for health, the question is not whether to do cardio, but how to fit it in without wrecking your lifting.',
        ],
      },
      {
        heading: 'How to combine them in practice',
        paragraphs: [
          'If you can, do cardio and lifting on different days or at least a few hours apart. If they share a session, lift first, then do cardio.',
          'Keep hard cardio away from the day before heavy leg work, so tired legs do not hold back your squats and deadlifts.',
          'If your lifts stall after adding cardio, cut back on cardio volume before cutting your lifting. Easy cardio is less likely to get in the way than long or very hard sessions.',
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
    slug: 'breaking-through-plateaus',
    category: 'training',
    title: 'Stuck on a plateau? Why progress stalls and how to restart it',
    summary: 'Progress slows for everyone. These evidence-based changes help you start moving again.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Why progress stalls',
        paragraphs: [
          'When you start lifting, almost any program works. As you get more experienced, the same program stops being enough of a challenge, and you need to change something.',
          'Stalls usually come from a few common causes: the workload stopped increasing, there is not enough total work, fatigue has built up, or recovery and eating are not keeping up.',
          'Before you change anything, check your log. A plateau means weeks with no progress in weight or reps, not one bad day.',
        ],
      },
      {
        heading: 'Progress the right way',
        paragraphs: [
          'You do not have to add weight every week. A study in trained lifters found that adding reps at the same weight built muscle and strength about as well as adding weight.',
          'A common guideline is to add about 2 to 10 percent to the load once you can do one or two reps more than your target. Then work back up the rep range with the new weight.',
          'If you have done the same three sets for months, more work may help. A meta-analysis found that more weekly sets per muscle tended to produce more muscle growth.',
        ],
      },
      {
        heading: 'Change the plan, not just the effort',
        paragraphs: [
          'Varying your training over time can help strength. In a meta-analysis, planned changes in load and volume gave more 1RM strength than a program that never changed, when total work was equal.',
          'Switching between heavier and lighter days helped trained lifters more than beginners. Muscle growth did not differ between these approaches.',
          'If you feel flat, a lighter week, often called a deload, is a common tool. Coaches broadly agree it helps manage fatigue, but it has barely been tested in studies, so treat it as sensible practice, not proven science.',
        ],
      },
      {
        heading: 'Practical takeaways',
        paragraphs: [
          'Log every session so you can see a real plateau. Use progression hints to add a rep or a small amount of weight when you hit your target.',
          'Eat enough protein. Benefits for muscle gain level off around 1.6 g per kg of body weight per day in one large review.',
          'Change one thing at a time, like reps, sets or exercise order, and give it a few weeks before you judge it.',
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
    slug: 'breathing-and-bracing-on-heavy-lifts',
    category: 'training',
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
          'On a heavy set, breathe in and brace before each rep, whether it starts at the top like a squat or at the floor like a deadlift. Hold the brace through the hardest part of the rep, then breathe out at the end and reset for the next one.',
          'The same review notes that a short breath hold is hard to avoid with loads above about 80% of your max, or when a lighter set gets close to failure. On warm-ups and small exercises like curls, just breathe steadily: out as you lift, in as you lower.',
        ],
      },
      {
        heading: 'Blood pressure and who should be careful',
        paragraphs: [
          'Blood pressure climbs a lot during heavy lifting. In a small 1985 study of five experienced bodybuilders, the average peak during a heavy double-leg press reached 320/250 mmHg, and part of that rise came from the breath hold.',
          'In another small study, athletes did a max leg press two ways. With a full breath hold the average peak was about 311/284 mmHg, and with a slow breath out it was about 198/175 mmHg.',
          'If you have high blood pressure, especially if it is not well controlled, skip very heavy lifts and do not hold your breath. Breathe out as you lift or push and in as you lower, and talk to a doctor before lifting heavy if you have high blood pressure or a heart condition.',
        ],
      },
      {
        heading: 'Practical takeaways',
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
    category: 'training',
    title: 'Full range of motion vs partial reps',
    summary: 'What research says about range of motion for muscle and strength, and where partial reps fit in.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Full range is the safe default',
        paragraphs: [
          'A 2021 meta-analysis of 16 studies found that full range training built more strength than partial range training. It also built more muscle in the legs.',
          'A 2023 meta-analysis also favored full range for most outcomes, but the differences were trivial to small. So full range wins, just not by a huge margin.',
        ],
      },
      {
        heading: 'You get strong in the range you train',
        paragraphs: [
          'Strength gains tend to be specific to the part of the movement you practice. If you only do quarter squats, expect your quarter squat to improve more than your deep squat.',
          'That is one more reason to use the full range on your main lifts. It makes you strong through the whole movement, not just the easy part.',
        ],
      },
      {
        heading: 'What about lengthened partials?',
        paragraphs: [
          'Lengthened partials are reps done only in the stretched part of a movement, like the bottom half of a calf raise. Some small studies found they built as much or more muscle than full reps, for example in the calves and thighs.',
          'A large 2025 trial with about 300 people across 15 sites found full reps and lengthened partials gave practically the same gains in arm and thigh size. So they are a useful option, not a shortcut.',
          'Partials done only in the short, easy part of a movement look less useful for growth. In one knee-extension study, that group grew less than the groups that trained the stretched position.',
        ],
      },
      {
        heading: 'Practical takeaways',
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
    slug: 'deload-weeks-and-rest-breaks',
    category: 'training',
    title: 'Deload weeks: what they are and when you need one',
    summary: 'What a deload is, signs you might need one, and what the limited research actually shows.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What a deload is',
        paragraphs: [
          'A deload is a planned stretch of easier training. A panel of expert coaches defined it as a period of reduced training stress meant to ease physical and mental fatigue and help you train better afterward.',
          'In a survey of 246 competitive strength and physique athletes, a typical deload lasted about a week and came roughly every 5 to 6 weeks. Most cut sets, reps and weight and stopped further from failure, but kept training on their usual days.',
        ],
      },
      {
        heading: 'What the research says',
        paragraphs: [
          'Honest answer: not much yet. The coaches’ consensus paper itself calls deloading widely used but under-researched.',
          'In one 9-week study, trained lifters who took a full week off halfway gained about the same muscle as those who kept training, but gained a little less leg strength. Note that this was a week of no lifting, not a lighter week.',
          'In an older study, men who took 3-week breaks between 6-week bench press blocks ended up with similar muscle and strength after 24 weeks as men who trained without breaks. So a short break is unlikely to cost you much.',
        ],
      },
      {
        heading: 'Signs you might need one',
        paragraphs: [
          'Athletes in the survey said they deload when their lifts stall, or when muscle soreness or joint aches build up. Managing energy and fatigue was their main reason.',
          'True overtraining seems rare in lifting, according to a 2020 review. A deload is about managing normal fatigue, not fixing something serious.',
        ],
      },
      {
        heading: 'Practical takeaways',
        paragraphs: [
          'To deload, keep your usual days and exercises. Do fewer sets, use a bit less weight, and end each set with several reps left in the tank.',
          'The deload research comes from experienced lifters. If you are new and your lifts keep going up, there is no clear reason to schedule one yet.',
          'If you miss a week because of travel or illness, do not stress. Start back a little lighter and build up again.',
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
    slug: 'free-weights-vs-machines',
    category: 'training',
    title: 'Free weights vs machines: which should you use?',
    summary: 'Research finds free weights and machines build similar muscle and strength. Here is how to choose.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What the research says',
        paragraphs: [
          'A 2023 meta-analysis pooled 13 studies with over 1,000 adults who trained for at least 6 weeks. When the two were compared head to head, free weights and machines gave similar gains in strength, jump height and muscle size.',
          'Single studies agree. In one, 46 young adults trained with either free weights or machines for 8 weeks and gained similar muscle and strength on most tests. In another, 38 trained men did barbell or machine versions of the same lifts for 8 weeks with similar results and no extra joint discomfort in either group.',
        ],
      },
      {
        heading: 'You get better at what you practice',
        paragraphs: [
          'Strength is specific to the tool. In the meta-analysis, free-weight trainees improved more on free-weight tests, and machine trainees tended to improve more on machine tests.',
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
  {
    slug: 'your-first-8-weeks-of-lifting',
    category: 'training',
    title: 'Your first 8 weeks: what to expect',
    summary: 'Fast early strength, some soreness, slower visible change: what really happens when you start lifting.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Why you get stronger so fast',
        paragraphs: [
          'Early on, much of your strength gain comes from your nervous system learning to use the muscle you already have. A classic 8-week study found these nerve-related changes drove most of the first gains, with muscle growth taking over after about 3 to 5 weeks.',
          'You are also learning the movements. As your technique gets smoother, your numbers can climb quickly from week to week.',
        ],
      },
      {
        heading: 'Muscle growth starts, but slowly',
        paragraphs: [
          'Studies can measure bigger muscles after about 3 weeks of training. But early on, part of that increase is swelling from muscle damage, not new muscle.',
          'In one 10-week study of untrained men, thigh muscle size was up about 3% at week 3 and about 10% by week 10. Change in the mirror tends to lag behind, so your log is a better guide.',
        ],
      },
      {
        heading: 'Soreness is normal, then it fades',
        paragraphs: [
          'Soreness after new exercises is common, especially from the lowering part of a lift. It usually peaks 2 to 3 days after the workout.',
          'It tends to ease as your body adapts. In one study, signs of muscle damage were highest after the first session and much lower by week 3.',
          'Light movement can ease soreness for a while. Pain that is sharp, sits in a joint, or does not fade is worth getting checked.',
        ],
      },
      {
        heading: 'Realistic progress and consistency',
        paragraphs: [
          'The WHO recommends that adults train all major muscle groups on 2 or more days a week. For beginners, the American College of Sports Medicine suggests 2 to 3 days a week with weights you can lift for about 8 to 12 reps.',
          'When you can do 1 to 2 reps more than your target, add a little weight. ACSM suggests steps of about 2 to 10%.',
          'Progress varies a lot between people. In a study of 585 people training one arm for 12 weeks, strength gains ranged from none to more than double, so compare yourself with your own log, not with others.',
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
]
