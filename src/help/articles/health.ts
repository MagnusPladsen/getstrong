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
  {
    slug: 'stretching-and-mobility',
    category: 'health',
    title: 'Stretching and mobility: what it does and what it doesn’t',
    summary: 'Stretching improves flexibility, but it does not prevent injuries much. Lifting through full range helps too.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Static vs dynamic stretching',
        paragraphs: [
          'Static stretching means holding a stretch still, usually for 15 to 60 seconds. Dynamic stretching means moving through a range again and again, like leg swings or arm circles.',
          'Both make you more flexible right away. But that short-term gain usually fades within about half an hour.',
        ],
      },
      {
        heading: 'Does stretching before lifting hurt performance?',
        paragraphs: [
          'Long static holds right before you train can make you slightly weaker or less powerful for a short time. The effect was bigger with 60 seconds or more per muscle than with shorter holds.',
          'When people did some dynamic movement after stretching, the drop mostly disappeared. Dynamic stretching on its own gave a small boost when done just before activity.',
        ],
      },
      {
        heading: 'Does stretching prevent injuries?',
        paragraphs: [
          'Not much, based on current evidence. A large meta-analysis found that stretching programs did not reduce sports injuries.',
          'In the same review, strength training cut injuries to less than a third. Building strength looks like a far better investment than stretching for injury prevention.',
        ],
      },
      {
        heading: 'Lifting can make you more flexible',
        paragraphs: [
          'Strength training through a full range of motion improves flexibility about as well as stretching. Two meta-analyses found no real difference between the two.',
          'The biggest gains were in people who were untrained or inactive. Training with only body weight did not clearly improve range of motion in one review.',
          'Practical takeaway: warm up with light sets and dynamic movement, and use the full range you can control in each lift. Stretch if you enjoy it or need more range for a sport, but you do not have to.',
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
          'Muscle soreness a day or two later is also normal, especially after new exercises. It should feel dull and spread across the muscle, and fade within a few days.',
        ],
      },
      {
        heading: 'Warning signs to stop',
        paragraphs: [
          'Stop the exercise if a movement causes pain, rather than trying to push through it. Continuing can make an injury worse.',
          'Pain that is sharp, sudden, or sits in a joint rather than the muscle is a red flag. So is pain that keeps getting worse during or after training, or new swelling.',
          'Get urgent help if you heard a crack, the area looks misshapen, it feels numb or tingly, or the skin turns blue, grey or cold.',
        ],
      },
      {
        heading: 'When to see a doctor or physio',
        paragraphs: [
          'See a health professional if you have severe pain, swelling or bruising, cannot put any weight on the area, or the pain has not settled after a few days.',
          'Also check in if a minor strain is getting worse or not improving with self-care. Most mild sprains and strains improve within about two weeks, but severe ones can take months.',
          'Soreness lasting more than a week, or dark urine after a hard session, is not normal training soreness and needs checking.',
        ],
      },
      {
        heading: 'Coming back after a niggle',
        paragraphs: [
          'In the first couple of days, protect the area, rest it, and use ice and gentle compression if it is swollen. Once the pain allows, start moving it gently so it does not stiffen up.',
          'When you return, start lighter than before, around half your usual effort, and build up slowly. One NHS service suggests adding no more than about 10 percent a week.',
          'Mild discomfort that goes away after training is usually fine. If pain gets sharper or worse, stop and step back. Your journal is a good place to note what you did and how it felt the next day.',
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
    summary: 'Lifting builds strength, supports bone and long-term health, and women respond to it much like men do.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'The "bulky" worry',
        paragraphs: [
          'A review of studies that gave men and women the same programme found similar relative gains in muscle size and leg strength. Women actually gained more upper-body strength relative to where they started.',
          'So women respond well to lifting. Muscle builds slowly for everyone, and you choose how you train, so you decide where it goes.',
        ],
      },
      {
        heading: 'Benefits beyond the mirror',
        paragraphs: [
          'The WHO recommends regular muscle-strengthening activity for adults of every age. Across large population studies, people who did strength work had a 10 to 17 percent lower risk of early death, heart disease, cancer and type 2 diabetes.',
          'Those studies show a link, not proof of cause, and the biggest benefit showed up at around 30 to 60 minutes a week. That’s two short sessions.',
          'Bone matters too. In a trial of women past menopause with low bone density, eight months of supervised heavy lifting and jumping work twice a week improved bone density at the spine and hip compared with light home exercise.',
        ],
      },
      {
        heading: 'Your programme doesn’t need to be different',
        paragraphs: [
          'The basics are the same for everyone: lift with good form, add weight or reps over time, and train each muscle group regularly. A general strength template works fine.',
          'What about your cycle? A large review found performance may dip slightly in the first days of a period, but the effect was trivial and the studies were mostly low quality. Another expert review concluded there isn’t enough evidence that cycle phase meaningfully changes strength or muscle gains.',
          'The honest answer is that it varies from person to person. Train as normal, go lighter on days you feel rough, and use your journal to spot your own patterns.',
        ],
      },
      {
        heading: 'Pregnancy and after',
        paragraphs: [
          'Health services encourage staying active in pregnancy, and you can often keep doing training you already do. New exercise should start gently.',
          'Every pregnancy is different, so talk to your midwife or doctor about what’s right for you, especially if you have a health condition. The same goes for returning to lifting after giving birth.',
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
]
