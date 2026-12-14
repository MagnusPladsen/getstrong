import type { HelpArticle } from '../../help-content'

export const HEALTH_ARTICLES: HelpArticle[] = [
  {
    slug: 'why-train',
    category: 'health',
    title: 'Why train?',
    summary: 'What regular training does for your body, mood and brain, now and later in life.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Your 20s and 30s pay off later',
        paragraphs: [
          'Muscle mass and strength peak in early adulthood and then slowly decline. When the loss goes far enough it is called sarcopenia. It is linked to falls, frailty and losing independence in old age.',
          'Strength training is the main tool we have to slow that decline. The muscle and habits you build now are a reserve you draw on for decades.',
          'People who do muscle-strengthening activities have around 10 to 17% lower risk of dying early, heart disease, cancer and type 2 diabetes than people who do none.',
        ],
      },
      {
        heading: 'Mood and depression',
        paragraphs: [
          'Exercise reliably reduces symptoms of depression. A large 2024 review of over 200 trials found walking or jogging, yoga and strength training among the most effective options. Higher intensity gave bigger effects.',
          'Strength training on its own reduces depressive symptoms, whether or not people gain much strength.',
          'Being active also seems to protect against getting depression in the first place.',
        ],
      },
      {
        heading: 'Brain, thinking and energy',
        paragraphs: [
          'In older adults, a year of regular aerobic exercise made the hippocampus bigger and improved memory. The hippocampus is a part of the brain that is central to memory.',
          'Regular exercise also makes people feel more energetic and less tired, including people who are not ill.',
        ],
      },
      {
        heading: 'How much is enough?',
        paragraphs: [
          'The WHO recommends 150 to 300 minutes of moderate activity a week for adults, or 75 to 150 minutes of vigorous activity. Add muscle-strengthening work on at least two days a week.',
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
          'Training is the signal. Recovery is when your body rebuilds. Without enough rest, the same training gives you less.',
        ],
      },
      {
        heading: 'Sleep matters most',
        paragraphs: [
          'Sleep experts recommend at least 7 hours a night for adults, on a regular basis.',
          'In one study, a single night without sleep cut muscle building after a meal by 18%. It also raised the stress hormone cortisol and lowered testosterone.',
          'Keep a steady bedtime and a dark, cool room. Put screens and caffeine away in the hours before bed.',
        ],
      },
      {
        heading: 'Rest days and sore muscles',
        paragraphs: [
          'Give a muscle group a day or two before you train it hard again. Easy walks or light cardio on rest days are fine and can make you feel less stiff.',
          'Soreness a day or two after a new exercise is normal. It fades as you train regularly. Sharp pain, or pain in a joint, is a reason to stop and get it checked.',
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
          'For most people, muscle gains level off at around 1.6 g of protein per kg of bodyweight a day. If you weigh 75 kg, aim for about 120 g.',
          'Eating more than that does not add more muscle. Up to about 2.2 g per kg can help protect muscle while you lose fat.',
          'The protein calculator works out your target from your bodyweight and goal.',
        ],
      },
      {
        heading: 'Spread it out',
        paragraphs: [
          'Aim for about 20 to 40 g of protein per meal, over three or four meals a day. That works better than eating most of it at once.',
        ],
      },
      {
        heading: 'Food first',
        paragraphs: [
          'Meat, fish, eggs, dairy, beans, lentils and tofu are good sources. You don’t need protein powder, but it is a handy way to reach your target when food alone falls short.',
          'If you have kidney disease or another medical condition, talk to your doctor before you eat more protein.',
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
    title: 'Stretching and mobility: what it does and what it doesn’t',
    summary: 'Stretching makes you more flexible, but it does little to prevent injuries. Lifting through a full range helps too.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Static and dynamic stretching',
        paragraphs: [
          'Static stretching means holding a stretch still, usually for 15 to 60 seconds. Dynamic stretching means moving through a range again and again, like leg swings or arm circles.',
          'Both make you more flexible right away. That short-term gain usually fades within about half an hour.',
        ],
      },
      {
        heading: 'Does stretching before lifting make you weaker?',
        paragraphs: [
          'Long static holds right before you train can make you slightly weaker or less powerful for a short time. The effect was bigger with 60 seconds or more per muscle than with shorter holds.',
          'When people did some dynamic movement after stretching, the drop mostly went away. Dynamic stretching on its own gave a small lift in performance when done just before activity.',
        ],
      },
      {
        heading: 'Does stretching prevent injuries?',
        paragraphs: [
          'Not much, based on current evidence. A large meta-analysis found that stretching programmes did not reduce sports injuries.',
          'In the same review, strength training cut injuries to less than a third. For preventing injuries, building strength looks like a far better use of your time than stretching.',
        ],
      },
      {
        heading: 'Lifting can make you more flexible',
        paragraphs: [
          'Strength training through a full range of motion improves flexibility about as well as stretching. Two meta-analyses found no real difference between the two.',
          'The biggest gains were in people who were untrained or inactive. In one review, training with only bodyweight did not clearly improve range of motion.',
          'What to do: warm up with light sets and dynamic movement, and use the full range you can control in each lift. Stretch if you enjoy it or need more range for a sport. You don’t have to.',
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
    title: 'Pain or normal discomfort? When to stop and when to get help',
    summary: 'Burning muscles and next-day soreness are normal. Sharp pain, swelling or numbness are signs to stop.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Normal training discomfort',
        paragraphs: [
          'Hard sets feel uncomfortable. A burning feeling in the working muscle, heavy breathing and fatigue near the end of a set are all expected.',
          'Muscle soreness a day or two later is also normal, especially after new exercises. It should feel dull, spread across the muscle and fade within a few days.',
        ],
      },
      {
        heading: 'Warning signs to stop',
        paragraphs: [
          'If a movement causes pain, stop the exercise. Don’t try to push through it, because that can make an injury worse.',
          'Pain that is sharp, sudden, or sits in a joint rather than the muscle is a red flag. So is pain that keeps getting worse during or after training, or new swelling.',
          'Get urgent help if you heard a crack, the area looks misshapen, it feels numb or tingly, or the skin turns blue, grey or cold.',
        ],
      },
      {
        heading: 'When to see a doctor or physio',
        paragraphs: [
          'See a health professional if you have severe pain, swelling or bruising, can’t put any weight on the area, or the pain hasn’t settled after a few days.',
          'Also get it checked if a minor strain is getting worse or not improving with self-care. Most mild sprains and strains get better within about two weeks. Severe ones can take months.',
          'Soreness that lasts more than a week, or dark urine after a hard session, is not normal training soreness. Get it checked.',
        ],
      },
      {
        heading: 'Coming back after a niggle',
        paragraphs: [
          'In the first couple of days, protect the area and rest it. Use ice and gentle compression if it is swollen. Once the pain allows, start moving it gently so it doesn’t stiffen up.',
          'When you return, start lighter than before, at around half your usual effort, and build up slowly. One NHS service suggests adding no more than about 10% a week.',
          'Mild discomfort that goes away after training is usually fine. If pain gets sharper or worse, stop and step back. Use your journal to note what you did and how it felt the next day.',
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
    title: 'Strength training for women: what the evidence says',
    summary: 'Women respond to lifting much like men do. It builds strength and supports your bones and long-term health.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Will lifting make me bulky?',
        paragraphs: [
          'A review of studies that gave men and women the same programme found similar relative gains in muscle size and leg strength. Women gained more upper-body strength relative to where they started.',
          'So women respond well to lifting. Muscle builds slowly for everyone, and you choose how you train, so you decide where it goes.',
        ],
      },
      {
        heading: 'Benefits beyond the mirror',
        paragraphs: [
          'The WHO recommends regular muscle-strengthening activity for adults of every age. In large population studies, people who did strength work had a 10 to 17% lower risk of early death, heart disease, cancer and type 2 diabetes.',
          'Those studies show a link, not proof of cause. The biggest benefit showed up at around 30 to 60 minutes a week. That’s two short sessions.',
          'Bone matters too. One trial looked at women past menopause with low bone density. Eight months of supervised heavy lifting and jumping, twice a week, improved bone density at the spine and hip compared with light home exercise.',
        ],
      },
      {
        heading: 'Your programme doesn’t need to be different',
        paragraphs: [
          'The basics are the same for everyone. Lift with good form, add weight or reps over time and train each muscle group regularly. A general strength template works fine.',
          'What about your cycle? A large review found performance may dip slightly in the first days of a period. The effect was trivial and the studies were mostly low quality. Another expert review found too little evidence that cycle phase changes strength or muscle gains in any meaningful way.',
          'The honest answer is that it varies from person to person. Train as normal, go lighter on days you feel rough, and use your journal to spot your own patterns.',
        ],
      },
      {
        heading: 'Pregnancy and after',
        paragraphs: [
          'Health services encourage staying active in pregnancy, and you can often keep doing the training you already do. Start any new exercise gently.',
          'Every pregnancy is different. Talk to your midwife or doctor about what’s right for you, especially if you have a health condition. The same goes for returning to lifting after giving birth.',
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
    title: 'Creatine: what it does and whether you need it',
    summary: 'The most studied supplement for lifting: what it does, how much to take and what the safety research says.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What creatine does',
        paragraphs: [
          'Creatine helps your muscles refill their fast energy supply during short, hard efforts like a heavy set. Your body makes some, and meat and fish add more. A normal diet still leaves your muscle stores only about 60 to 80% full.',
          'A 2022 review of 35 trials found that creatine plus strength training added about 1.1 kg more lean mass than training alone, at any age. Lean mass includes the extra water creatine pulls into muscle, so not all of it is new muscle.',
          'Strength gains are smaller but real. A review of 53 studies found a small gain in upper-body strength, such as the bench press.',
          'The results look weaker in women. In the 2022 review, men gained about 1.5 kg more lean mass with creatine. In women the gain was small and not statistically clear.',
        ],
      },
      {
        heading: 'How much to take',
        paragraphs: [
          'You don’t need to load. Take 3 to 5 g of creatine monohydrate a day and your muscles fill up in about four weeks.',
          'Loading means about 20 g a day, split into four 5 g doses, for 5 to 7 days. After that you take 3 to 5 g a day. It works faster, but it often adds 1 to 3 kg, mostly water. More than 10 g at once can upset your stomach.',
        ],
      },
      {
        heading: 'Is it safe?',
        paragraphs: [
          'In healthy people, studies using up to 30 g a day for as long as five years found creatine safe and well tolerated. The only side effect reported consistently is weight gain.',
          'At normal doses, research has not shown kidney damage in healthy people. Creatine can raise creatinine on a blood test, which doctors use to check kidney function. Tell your doctor you take it.',
          'The hair-loss worry comes from one small 2009 study of 20 rugby players, where the hormone DHT rose. That study never measured hair. A 2025 trial that did measure hair found no change in DHT or hair after 12 weeks. It was small and only tested young men.',
        ],
      },
      {
        heading: 'Should you take it?',
        paragraphs: [
          'Creatine is most useful if you lift or do short, hard efforts. Older adults may benefit too, but only alongside strength training. Creatine on its own does little.',
          'Take 3 to 5 g a day and skip loading unless you want faster results. Talk to your doctor first if you have kidney disease or another medical condition, are pregnant or take medication.',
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
    title: 'Caffeine before training: how much actually helps',
    summary: 'Caffeine gives a small lift to strength and endurance. Here’s a sensible dose and how to protect your sleep.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Does it help?',
        paragraphs: [
          'In many studies, though not all, caffeine improves performance. That includes muscular endurance, strength, sprinting and jumping. The clearest benefit is for endurance exercise, and it seems to work for trained and untrained people.',
          'For lifting, the effect is small. A review of 10 strength studies found caffeine slightly raised one-rep max strength. The effect was clear for the upper body but not for the legs.',
        ],
      },
      {
        heading: 'How much and when',
        paragraphs: [
          'Studies consistently show benefits at 3 to 6 mg per kg of bodyweight, usually taken about 60 minutes before exercise. Doses as low as 2 mg per kg may work. Very high doses, around 9 mg per kg, bring more side effects without a clear extra benefit.',
          'If you weigh 70 kg, 3 mg per kg is about 210 mg. European food safety experts say single doses up to about 200 mg, or roughly 3 mg per kg, are not a safety concern for healthy adults, even within two hours of hard exercise. So start at the low end.',
          'It is not settled whether regular coffee drinkers get less of an effect. One study found the effect faded after four weeks of daily caffeine. Other studies still saw benefits in habitual users.',
        ],
      },
      {
        heading: 'Side effects and sleep',
        paragraphs: [
          'Common side effects are a racing heart or palpitations, anxiety, headaches and poor sleep. How you react depends partly on your genes, so some people feel jittery on much less.',
          'Caffeine can hurt sleep long after you drink it. In one study, 400 mg taken six hours before bed still cut sleep noticeably. European food safety experts note that even 100 mg close to bedtime may affect sleep in some adults.',
          'The European Food Safety Authority and the US FDA both consider up to 400 mg a day fine for most healthy adults. The FDA says that is about two to three 12-ounce cups of coffee.',
          'If you’re pregnant, EFSA’s limit is 200 mg a day. Pure caffeine powders are risky: around 1,200 mg taken quickly can cause seizures.',
        ],
      },
      {
        heading: 'How to try it',
        paragraphs: [
          'Start with about 2 to 3 mg per kg roughly an hour before training, and see how you feel. Keep your total under 400 mg a day. Skip pre-workout caffeine if you train in the evening.',
          'Talk to your doctor before using caffeine for training if you have a heart condition or another medical condition, are pregnant or take medication.',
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
    title: 'Hydration: how much to drink when you train',
    summary: 'How much to drink each day and around workouts, signs you’re low, and when electrolytes matter.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'How much to drink each day',
        paragraphs: [
          'The NHS suggests about 6 to 8 cups or glasses of fluid a day, but calls this only a guide. Water, lower-fat milk, tea and coffee all count. Food gives you some fluid too.',
          'You need more in hot weather, during long periods of activity, when you’re ill, or if you’re pregnant or breastfeeding. A simple check is your pee: pale yellow usually means you’re drinking enough.',
        ],
      },
      {
        heading: 'Signs you’re low on fluid',
        paragraphs: [
          'Common signs are thirst, a dry mouth, headache, feeling dizzy or tired, and dark, strong-smelling pee or peeing less than usual.',
          'Sip fluids and you should feel better. Get medical help if you stay dizzy when you stand up, your heart is racing or you feel confused.',
        ],
      },
      {
        heading: 'Drinking around workouts',
        paragraphs: [
          'Start your workout well hydrated. During exercise, the usual goal is to lose no more than about 2% of your bodyweight in sweat. Bigger losses can hurt endurance, especially in the heat. If you weigh 70 kg, 2% is 1.4 kg.',
          'Sweat rates vary a lot, roughly 0.5 to 1.9 litres an hour, so there is no single right amount. Weigh yourself before and after a typical session and adjust for what you drank. The difference is roughly what you lost in sweat.',
          'Thirst is not a very precise guide during exercise, but don’t force down far more than you sweat out. Drinking too much can dilute the sodium in your blood. This is called hyponatremia. It is rare but serious.',
        ],
      },
      {
        heading: 'Electrolytes and what to do',
        paragraphs: [
          'Sports drinks with electrolytes and carbohydrate can beat plain water in some situations, such as long or very sweaty sessions. People lose different amounts of salt in sweat, so a personal plan works better than a fixed rule.',
          'Drink regularly through the day, keep your pee pale and bring water to the gym. If you lose a lot of weight in sweat during sessions, drink more and consider electrolytes.',
          'If you’ve been sick with vomiting or diarrhoea, ask a pharmacist about oral rehydration solutions.',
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
    title: 'Losing fat without losing muscle',
    summary: 'Keep lifting, eat plenty of protein and lose weight slowly to hold on to your muscle while you cut.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Keep the deficit modest',
        paragraphs: [
          'To lose fat you need to eat less than you burn, but a big gap makes muscle harder to keep. A 2022 review found that a deficit of around 500 kcal a day was enough to stop lean mass gains. It advised staying below that if you want to protect muscle.',
          'Aim to lose about 0.5 to 1% of your bodyweight a week. If you weigh 80 kg, that’s roughly 0.4 to 0.8 kg a week.',
          'Slower can be better. In a study of elite athletes, those losing about 0.7% a week gained lean mass while dieting. Those who lost weight faster did not.',
        ],
      },
      {
        heading: 'Keep lifting',
        paragraphs: [
          'Strength training gives your body a reason to keep its muscle while you diet. In older adults with obesity, adding strength training to a diet prevented about 93% of the muscle loss seen with dieting alone, with similar fat loss. That review included only six trials.',
          'Your strength can hold up too. The same 2022 review found similar strength gains with or without a calorie deficit, even when lean mass gains were smaller.',
        ],
      },
      {
        heading: 'Eat more protein',
        paragraphs: [
          'For building muscle, gains level off at about 1.6 g of protein per kg of bodyweight a day, but the upper range reaches about 2.2 g. You seem to need more protein when you eat less, so in a deficit aim toward the top end. If you weigh 75 kg, that’s about 165 g.',
          'One trial put young men on a steep 40% deficit with hard training. Those who ate 2.4 g per kg instead of 1.2 g gained about 1.2 kg more lean mass and lost more fat over four weeks.',
        ],
      },
      {
        heading: 'Putting it together',
        paragraphs: [
          'Eat about 500 kcal a day or less below your needs, and aim to lose 0.5 to 1% of your bodyweight a week. Keep your usual strength training and push protein toward 2.2 g per kg. If your lifts drop sharply, slow down.',
          'If you have a medical condition, are pregnant, or take medication that affects appetite or blood sugar, talk to your doctor before dieting.',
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
    title: 'Strength training as you get older',
    summary: 'It’s never too late to get stronger. Lifting helps older adults stay strong, steady and independent.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'What happens to muscle with age',
        paragraphs: [
          'Sarcopenia is the gradual loss of muscle strength and mass. It is common in older age, but it can start earlier. Experts now treat low strength as its main sign.',
          'Long-term studies of people around 75 show muscle mass falling by roughly 0.6 to 1% a year. Strength drops faster, by about 2.5 to 4% a year. Losing strength is more closely tied to disability and early death than losing muscle size.',
        ],
      },
      {
        heading: 'What strength training does',
        paragraphs: [
          'Lifting works at any age. A review of 49 studies in adults over 50 found an average gain of about 1.1 kg of lean mass. Higher training volumes gave bigger gains.',
          'In a classic small study, ten frail nursing-home residents around 90 years old did eight weeks of heavy strength training. The nine who finished more than doubled their leg strength on average, and they walked better.',
          'Exercise also helps prevent falls. A large Cochrane review found exercise programmes cut the rate of falls by about 23%. Programmes that mix balance and strength work probably cut them by about a third. The evidence for strength training alone is less certain.',
        ],
      },
      {
        heading: 'How much, and how to start safely',
        paragraphs: [
          'The WHO advises muscle-strengthening work on at least 2 days a week for adults. For older adults, it adds varied activity that mixes balance and strength on 3 or more days a week to help prevent falls.',
          'Start where you are and progress slowly. Any activity is better than none. In falls-prevention trials, side effects were mostly minor aches and strains.',
          'Talk to a doctor before you start if you haven’t exercised for a while or have a medical condition.',
        ],
      },
      {
        heading: 'Where to start',
        paragraphs: [
          'Train the major muscle groups at least twice a week, and add balance work like standing on one leg or tai chi. Squats to a chair, step-ups, rows and wall push-ups are easy places to start.',
          'If you’re helping a parent or older relative, start light, focus on good form and celebrate small gains. Getting stronger is possible even in your 90s.',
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
