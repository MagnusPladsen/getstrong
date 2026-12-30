import type { HelpArticle } from '../../help-content'

export const TRAINING_ARTICLES: HelpArticle[] = [
  {
    slug: 'your-first-8-weeks-of-lifting',
    category: 'training',
    title: 'Your first 8 weeks: what to expect',
    summary: 'You get stronger fast and see change in the mirror more slowly. Here is what happens when you start lifting.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Why you get stronger so fast',
        paragraphs: [
          'Most of your early strength comes from your nervous system learning to use the muscle you already have. A classic 8-week study found these nerve changes drove most of the first gains. Muscle growth took over after about 3 to 5 weeks.',
          'You are also learning the movements. As your technique gets smoother, your numbers can climb quickly from week to week.',
        ],
      },
      {
        heading: 'When muscle growth starts',
        paragraphs: [
          'Studies can measure bigger muscles after about 3 weeks of training. But early on, part of that is swelling from muscle damage, not new muscle.',
          'In one 10-week study of untrained men, thigh muscle size was up about 3% at week 3 and about 10% by week 10.',
          'Change in the mirror tends to lag behind, so your log is a better guide.',
        ],
      },
      {
        heading: 'Soreness is normal, then it fades',
        paragraphs: [
          'New exercises often make you sore, especially the lowering part of a lift. Soreness usually peaks 2 to 3 days after the workout.',
          'It eases as your body adapts. In one study, signs of muscle damage were highest after the first session and much lower by week 3.',
          'Light movement can ease soreness for a while. Get it checked if the pain is sharp, sits in a joint or does not fade.',
        ],
      },
      {
        heading: 'How often to train and when to add weight',
        paragraphs: [
          'The WHO recommends that adults train all major muscle groups on 2 or more days a week. For beginners, the American College of Sports Medicine (ACSM) suggests 2 to 3 days a week, with weights you can lift for about 8 to 12 reps.',
          'When you can do 1 to 2 reps more than your target, add a little weight. ACSM suggests steps of about 2 to 10%.',
        ],
      },
      {
        heading: 'Progress differs a lot between people',
        paragraphs: [
          'In a study of 585 people who trained one arm for 12 weeks, strength gains ranged from none to more than double. Compare yourself with your own log, not with others.',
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
    title: 'Building your training week',
    summary: 'How often to train, and how to split the week so it fits your life.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'How often to train',
        paragraphs: [
          'Two to four sessions a week is plenty for most people. The WHO recommends strength training on at least two days a week.',
          'When the total weekly work is the same, training a muscle once, twice or three times a week builds about the same amount of muscle. So pick the schedule you can keep.',
        ],
      },
      {
        heading: 'Three simple ways to split the week',
        paragraphs: [
          'Two or three days: full-body sessions. Each one has a squat or leg press, a push, a pull and a hinge, like a deadlift or hip thrust.',
          'Four days: upper body and lower body, twice each.',
          'Five or more days: push, pull and legs. The built-in Push, Pull, Leg and Core templates give you a ready-made start.',
        ],
      },
      {
        heading: 'Make it stick',
        paragraphs: [
          'Set a weekly goal you can hit even in a busy week. Hitting 3 sessions every week for a year beats 6 sessions for a month.',
          'Do the big, multi-joint exercises first, while you are fresh. Smaller exercises come after.',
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
    title: 'Sets, reps and rest: what matters',
    summary: 'How many reps, how many sets and how long to rest, without overthinking it.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'How many reps',
        paragraphs: [
          'If you are new, start with sets of 8 to 12 reps. They are heavy enough to build strength and light enough to practise good form.',
          'For muscle, a wide range of reps works, from heavy sets of about 6 to light sets of 20 or more, as long as the sets are hard. Heavy sets with few reps matter most if your goal is the most you can lift once.',
        ],
      },
      {
        heading: 'How many sets',
        paragraphs: [
          'Start with about 10 hard sets per muscle group a week, spread over your sessions. More weekly sets for a muscle generally means more growth, up to a point.',
          'Hard means the last few reps take real effort, with 1 to 3 reps left in the tank.',
        ],
      },
      {
        heading: 'How long to rest',
        paragraphs: [
          'Rest about 2 to 3 minutes on big lifts like squats, presses and rows, and 1 to 2 minutes on smaller exercises. The rest timer starts on its own after each set.',
          'In one study, resting 3 minutes between sets built more strength and muscle than resting 1 minute. The longer rest let people do more reps on the next set.',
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
    title: 'Progressive overload: how you keep getting stronger',
    summary: 'Your body adapts to what you ask of it, so ask for a little more over time.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'The one rule behind progress',
        paragraphs: [
          'To keep getting stronger, make the work a little harder over weeks and months. Muscles adapt to what you give them. Once a weight feels easy, it stops being a reason to grow.',
        ],
      },
      {
        heading: 'Ways to add a little more',
        paragraphs: [
          'Do one more rep with the same weight. Add a little weight once you reach the top of your rep range. Add a set. Or do the same work with cleaner, more controlled reps.',
          'A simple method: pick a range like 8 to 12 reps. When you can do 12 clean reps on every set, add the smallest weight step and start again near 8.',
          'GetStrong fills in your last weights and suggests when to go up, so you can see what to beat each time.',
        ],
      },
      {
        heading: 'Expect slow, uneven progress',
        paragraphs: [
          'Progress is not a straight line. Some sessions you will only match last time, and that is fine. Over months, small steps add up to big changes.',
          'Never add weight at the cost of form. A heavier rep that breaks form is not progress.',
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
    title: 'Stuck on a plateau? Why progress stalls and how to restart it',
    summary: 'Progress slows for everyone. These changes, backed by studies, help you get moving again.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Why progress stalls',
        paragraphs: [
          'When you start lifting, almost any program works. With more experience, the same program stops being enough of a challenge, and you need to change something.',
          'Stalls usually have one of four causes: the workload stopped going up, the total work is too low, fatigue has built up, or recovery and eating are not keeping up.',
          'Check your log before you change anything. A plateau means weeks with no progress in weight or reps, not one bad day.',
        ],
      },
      {
        heading: 'Add reps or sets, not only weight',
        paragraphs: [
          'You do not have to add weight every week. A study in trained lifters found that adding reps at the same weight built muscle and strength about as well as adding weight.',
          'A common guideline: once you can do 1 or 2 reps more than your target, add about 2 to 10 percent to the load. Then work back up the rep range with the new weight.',
          'If you have done the same 3 sets for months, more work may help. A meta-analysis found that more weekly sets per muscle tended to give more muscle growth.',
        ],
      },
      {
        heading: 'Change the plan, not only the effort',
        paragraphs: [
          'Changing your training over time can help strength. In a meta-analysis, planned changes in load and volume gave more 1RM strength than a program that never changed, when total work was equal.',
          'Switching between heavier and lighter days helped trained lifters more than beginners. Muscle growth was the same with both approaches.',
          'If you feel flat, try a lighter week, often called a deload. Coaches broadly agree it helps manage fatigue. It has barely been tested in studies, so treat it as sensible practice, not proven science.',
        ],
      },
      {
        heading: 'What to do',
        paragraphs: [
          'Log every session so you can spot a real plateau. Use the progression hints to add a rep or a little weight when you hit your target.',
          'Eat enough protein. In one large review, the benefit for muscle gain levelled off at about 1.6 g per kg of body weight a day.',
          'Change one thing at a time, like reps, sets or exercise order. Give it a few weeks before you judge it.',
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
    title: 'Deload weeks: what they are and when you need one',
    summary: 'What a deload is, when you might need one, and what the little research there is shows.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What a deload is',
        paragraphs: [
          'A deload is a planned stretch of easier training. A panel of expert coaches defined it as a period of less training stress, meant to ease physical and mental fatigue so you train better afterwards.',
          'In a survey of 246 competitive strength and physique athletes, a typical deload lasted about a week and came about every 5 to 6 weeks.',
          'Most cut sets, reps and weight, and stopped further from failure. They still trained on their usual days.',
        ],
      },
      {
        heading: 'What the research says',
        paragraphs: [
          'Not much yet. The coaches’ consensus paper itself calls deloading widely used but under-researched.',
          'In one 9-week study, trained lifters who took a full week off halfway gained about the same muscle as those who kept training. They gained a little less leg strength. This was a week of no lifting, not a lighter week.',
          'In an older study, men took 3-week breaks between 6-week bench press blocks. After 24 weeks they had similar muscle and strength to men who trained without breaks. So a short break is unlikely to cost you much.',
        ],
      },
      {
        heading: 'Signs you might need one',
        paragraphs: [
          'Athletes in the survey deloaded when their lifts stalled, or when muscle soreness or joint aches built up. Their main reason was managing energy and fatigue.',
          'A 2020 review found that true overtraining seems rare in lifting. A deload is for managing normal fatigue, not for fixing something serious.',
        ],
      },
      {
        heading: 'How to deload',
        paragraphs: [
          'Keep your usual days and exercises. Do fewer sets, use a bit less weight, and end each set with several reps left in the tank.',
          'The deload research comes from experienced lifters. If you are new and your lifts keep going up, there is no clear reason to plan one yet.',
          'Missed a week because of travel or illness? Do not stress. Start back a little lighter and build up again.',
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
    title: 'Sore after training? What DOMS is and what helps',
    summary: 'Soreness is normal after new or hard training. It does not tell you how good the workout was.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What DOMS is',
        paragraphs: [
          'DOMS stands for delayed onset muscle soreness. It is the stiff, tender feeling that shows up a day or so after a workout, not during it.',
          'It usually starts 1 to 3 days after training and fades within a few days. It rarely lasts more than about 5 days.',
          'It is most common when you try something new, come back after a break or do more than you are used to. Classic triggers are lowering a weight slowly, lunges and walking downhill.',
        ],
      },
      {
        heading: 'Soreness does not measure a good workout',
        paragraphs: [
          'Being sore does not mean you grew more muscle. In one study, two groups gained the same size and strength, even though only one group got sore and showed signs of muscle damage at the start.',
          'Another study found that the early weeks, when muscle damage was high, were not what drove muscle growth. Growth tracked better with training once the damage had calmed down.',
          'Your muscles also adapt quickly. After one hard session, the same workout causes much less soreness next time. Feeling less sore usually means you adapted, not that the session was too easy.',
        ],
      },
      {
        heading: 'What helps',
        paragraphs: [
          'Gentle movement is the most reliable way to ease the ache, but the relief only lasts while you move. Light cardio or an easy session for other muscles works well.',
          'In a large review, massage did the most to reduce soreness. Active recovery, compression clothing, cold water and contrast baths helped a bit too.',
          'Based on an older review, stretching does not seem to reduce soreness. Neither do ultrasound or electrical stimulation.',
        ],
      },
      {
        heading: 'How to handle it',
        paragraphs: [
          'Ease into new exercises over 1 to 2 weeks instead of going all out on day one. Keep the first sessions of a new program a little lighter.',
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
    summary: 'For most people, cardio alongside lifting barely affects muscle or strength. Here is how to combine them.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'The worry: the interference effect',
        paragraphs: [
          'Some people worry that cardio blunts the muscle and strength you build from lifting. Researchers call this the interference effect.',
          'Early studies did find some. A 2012 meta-analysis saw smaller gains when lifters added a lot of cardio, especially running. More cardio sessions and longer sessions were linked to smaller gains.',
        ],
      },
      {
        heading: 'What newer research says',
        paragraphs: [
          'A 2022 meta-analysis of 43 studies found that adding cardio did not reduce gains in muscle size or maximal strength compared with lifting alone.',
          'The one thing that did suffer was explosive strength, like jumping and fast movements. That drop was bigger when cardio and lifting were done in the same session.',
          'The two reviews disagree on whether running is worse than cycling. The newer one found no clear difference, so this is not settled.',
        ],
      },
      {
        heading: 'Why do both',
        paragraphs: [
          'For adults, the WHO recommends 150 to 300 minutes of moderate cardio, or 75 to 150 minutes of vigorous cardio, each week. It also recommends muscle-strengthening activity on 2 or more days a week.',
          'So for health, the question is how to fit cardio in without wrecking your lifting.',
        ],
      },
      {
        heading: 'How to combine them',
        paragraphs: [
          'If you can, do cardio and lifting on different days, or at least a few hours apart. If they share a session, lift first and do cardio after.',
          'Keep hard cardio away from the day before heavy leg work, so tired legs do not hold back your squats and deadlifts.',
          'If your lifts stall after you add cardio, cut back on cardio before you cut your lifting. Easy cardio is less likely to get in the way than long or very hard sessions.',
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
    title: 'Start with help: a workout built for you',
    summary: 'Answer two short questions and get a ready workout with exercises that fit you.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What it does',
        paragraphs: [
          'Start with help builds a workout for you. You say what you want to train, how used you are to lifting and what equipment you have. The app picks the exercises, sets and reps.',
          'You find it under Start workout. It takes three steps: muscles, level and equipment, then the plan.',
        ],
      },
      {
        heading: 'If you are not sure what to train',
        paragraphs: [
          'Tap "I am not sure". You get an easy workout for the whole body, made only of simple, well-known exercises. It is a good place to begin, and a good plan to repeat for the first weeks.',
          'You can also tap a quick pick such as Upper body or Push, tap muscles on the body, or tick them in the list. Pick as many as you like.',
        ],
      },
      {
        heading: 'Level and equipment',
        paragraphs: [
          'Beginner gives you simple exercises that are easy to learn, such as machines and bodyweight moves. Intermediate adds free weights. Advanced adds heavy barbell lifts.',
          'Tap Gym if you train at a gym. At home, tick what you have: dumbbells, a bench, resistance bands or a pull-up bar. Bodyweight exercises are always included. The plan only uses things you ticked.',
          'With no equipment at all, back and biceps are hard to train: they need something to pull on. The plan says so, and names what fixes it: a pull-up bar or a resistance band. With a pull-up bar you get pull-ups and chin-ups, and chin-ups train your biceps too.',
        ],
      },
      {
        heading: 'How the plan is put together',
        paragraphs: [
          'Big exercises that use several muscles come first, while you are fresh. Smaller exercises come last. Pushing and pulling are balanced, so your shoulders get even work.',
          'Most exercises get 2 to 4 sets of 8 to 12 reps. That range builds both strength and muscle and is easy to learn with. The time you pick sets how many exercises you get.',
          'Pick a weight you can lift for all the reps with good form, with a couple of reps to spare. Tap a picture to see how the exercise is done.',
        ],
      },
      {
        heading: 'The warm-up is part of the plan',
        paragraphs: [
          'Every plan starts with a short warm-up: about 5 easy minutes on a treadmill, bike or rower in a gym, or jumping jacks at home. It is the first row, marked "Warm-up", and it counts in the time.',
          'You can swap it for other cardio or remove it, like any row. When you save the plan as a template, the warm-up is saved with it.',
          'Your first heavy lift also gets a light warm-up set. A beginner gets one on the first lift with weights, to practise the movement before the real sets.',
          'Starting from a template or repeating a past workout does not ask about a warm-up: the template holds its own. Only an empty workout asks how you want to warm up.',
        ],
      },
      {
        heading: 'Same answers, same plan',
        paragraphs: [
          'The same answers always give the same recommended plan. That is on purpose: repeating a plan is how you learn the lifts and see your numbers go up.',
          'Want something else? Tap "Try another plan" for a different plan that fits the same answers. "Back to recommended" brings the first one back. "Change level" takes you back a step with your choices kept.',
          'You can also swap one exercise, remove one, move it or add your own before you start.',
        ],
      },
      {
        heading: 'Keep a plan you like',
        paragraphs: [
          'Tap "Save as template" to keep the plan with its sets and target reps. Next time you can start it from your templates in one tap.',
          'When you do an exercise again, the app fills in the weight and reps from last time. Try to add a little when the last sets feel easy.',
        ],
      },
    ],
    sources: [
      { label: 'American College of Sports Medicine (2009) Progression models in resistance training for healthy adults. Med Sci Sports Exerc', url: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
      { label: 'Bull et al. (2020) WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2020-102955' },
    ],
  },
]
