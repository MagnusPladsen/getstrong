import type { HelpArticle } from '../../help-content'

export const MINDSET_ARTICLES: HelpArticle[] = [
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
    slug: 'gym-anxiety',
    category: 'mindset',
    title: 'Nervous at the gym? You’re not alone',
    summary: 'Gym nerves are common and understandable. A plan, the right timing and a bit of practice make it easier.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'A very normal feeling',
        paragraphs: [
          'If walking into a gym makes your stomach turn, you’re in good company. Feeling uneasy about joining a gym is common, especially among people who have never been a member.',
          'Researchers who study this describe gym anxiety as an understandable reaction to a busy, unfamiliar space. It isn’t a sign that something is wrong with you.',
        ],
      },
      {
        heading: 'Fewer eyes on you than you think',
        paragraphs: [
          'People tend to overestimate how much others notice their looks and actions. Psychologists call this the spotlight effect.',
          'Your own nerves make every mistake feel loud. To everyone else, you are most likely just another person doing a set while they focus on their own.',
        ],
      },
      {
        heading: 'Take the guesswork out',
        paragraphs: [
          'Much of the stress comes from not knowing what to do next. Pick a template before you leave home, so you walk in knowing your first exercise, your sets and your reps.',
          'Make the plan concrete: which days, what time, and what you’ll do if your machine is taken. Studies show that if-then plans like this help people follow through on exercise, though the effect is modest.',
        ],
      },
      {
        heading: 'Make it easier on yourself',
        paragraphs: [
          'Going at a quieter time, wearing headphones or bringing a friend are all reasonable ways to ease in. Researchers suggest these as practical options for people who feel intimidated.',
          'Treat them as a starting point, not a hiding place. The goal is for the gym to feel more like your space each time you go.',
          'Takeaway: plan the session, pick a calm time, start with exercises you know, and count showing up as the win.',
        ],
      },
    ],
    sources: [
      { label: 'Quinn (2026) Understanding social gym intimidation and anxiety using the power-threat-meaning framework. Frontiers in Sports and Active Living', url: 'https://doi.org/10.3389/fspor.2026.1712367' },
      { label: 'Gilovich, Medvec & Savitsky (2000) The spotlight effect in social judgment. Journal of Personality and Social Psychology', url: 'https://doi.org/10.1037/0022-3514.78.2.211' },
      { label: 'Bélanger-Gravel, Godin & Amireault (2013) A meta-analytic review of the effect of implementation intentions on physical activity. Health Psychology Review', url: 'https://doi.org/10.1080/17437199.2011.560095' },
    ],
  },
  {
    slug: 'building-a-training-habit',
    category: 'mindset',
    title: 'Building a training habit that lasts',
    summary: 'Habits form through steady repetition in the same context. Here’s how to make training automatic.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Habits take longer than 21 days',
        paragraphs: [
          'In a well-known study, people repeated a simple daily behaviour in the same setting for 12 weeks. On average it took about 66 days for the behaviour to feel close to automatic.',
          'The spread was huge, from 18 to 254 days. If training still feels like effort after a month, nothing is wrong. You are simply still in the middle of the process.',
        ],
      },
      {
        heading: 'Consistency beats intensity',
        paragraphs: [
          'A study of new gym members found that consistency, keeping the routine simple, and enjoying it all predicted a stronger exercise habit. In that group, a habit tended to form after about six weeks of training at least four times a week.',
          'That is one study, so treat the numbers as a rough guide. The lesson is clearer than the exact figure: a workout you can repeat beats a heroic one you dread.',
        ],
      },
      {
        heading: 'Link training to a cue',
        paragraphs: [
          'Habits grow when the same action follows the same cue. Tie your session to something already in your day, like straight after work or after dropping the kids off.',
          'Spell the plan out as "If it is Monday at 17:30, then I go to the gym." Research across many kinds of goals shows that if-then plans like this help people act on what they intend to do.',
        ],
      },
      {
        heading: 'Missing once is fine',
        paragraphs: [
          'In the habit study, missing a single day did not seriously set people back. What matters is getting back on track at the next opportunity.',
          'Takeaway: set a weekly goal you can hit on a busy week, attach it to a fixed time, keep sessions simple with a template, and never miss twice in a row if you can help it.',
        ],
      },
    ],
    sources: [
      { label: 'Lally et al. (2010) How are habits formed: Modelling habit formation in the real world. European Journal of Social Psychology', url: 'https://doi.org/10.1002/ejsp.674' },
      { label: 'Gardner, Lally & Wardle (2012) Making health habitual. British Journal of General Practice', url: 'https://doi.org/10.3399/bjgp12X659466' },
      { label: 'Kaushal & Rhodes (2015) Exercise habit formation in new gym members: a longitudinal study. Journal of Behavioral Medicine', url: 'https://doi.org/10.1007/s10865-015-9640-7' },
      { label: 'Gollwitzer & Sheeran (2006) Implementation intentions and goal achievement: a meta-analysis. Advances in Experimental Social Psychology', url: 'https://doi.org/10.1016/S0065-2601(06)38002-1' },
    ],
  },
  {
    slug: 'comparing-yourself-on-social-media',
    category: 'mindset',
    title: 'Comparing yourself to others online',
    summary: 'Fitness feeds can leave you feeling worse about your body. Your own progress is the comparison that counts.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Why scrolling can sting',
        paragraphs: [
          'In one experiment, women who looked at fitness-inspiration images on Instagram felt worse about their bodies and their mood than women who looked at travel photos. The effect ran through comparing their appearance with the people in the pictures.',
          'Another study found that athletic-ideal images also raised body dissatisfaction, and they did not make people exercise any harder afterwards. Content meant to motivate can quietly do the opposite.',
        ],
      },
      {
        heading: 'What you see is often edited',
        paragraphs: [
          'In a study of teenage girls, retouched Instagram selfies lowered body image more than the original photos. The girls spotted filters, but body reshaping mostly went unnoticed.',
          'Lighting, angles, posing, pumps and editing all shape a photo. You are comparing your everyday self with someone’s best frame.',
        ],
      },
      {
        heading: 'How strong is the link?',
        paragraphs: [
          'Reviews of many studies find a small but real link between social media use and body image concerns. It looks stronger when people use social media in an appearance-focused way, such as viewing and posting photos of bodies.',
          'Most of this research is correlational, so it can’t prove cause and effect. Still, it is reasonable to notice how certain accounts make you feel and act on it.',
        ],
      },
      {
        heading: 'Compare with the old you',
        paragraphs: [
          'The only fair comparison is with yourself a few months ago. Your progress graphs and journal show what your body can now do, which says more than how it looks in a photo.',
          'Mute or unfollow accounts that leave you feeling worse, and follow ones that teach or make you laugh. Notice when you scroll before training and whether it helps.',
          'If thoughts about your body or comparing yourself are affecting your eating, sleep, mood or daily life, please talk to a doctor or a mental health professional.',
        ],
      },
    ],
    sources: [
      { label: 'Tiggemann & Zaccardo (2015) "Exercise to be fit, not skinny": The effect of fitspiration imagery on women’s body image. Body Image', url: 'https://doi.org/10.1016/j.bodyim.2015.06.003' },
      { label: 'Robinson et al. (2017) Idealised media images: The effect of fitspiration imagery on body satisfaction and exercise behaviour. Body Image', url: 'https://doi.org/10.1016/j.bodyim.2017.06.001' },
      { label: 'Kleemans et al. (2018) Picture perfect: The direct effect of manipulated Instagram photos on body image in adolescent girls. Media Psychology', url: 'https://doi.org/10.1080/15213269.2016.1257392' },
      { label: 'Saiphoo & Vahedi (2019) A meta-analytic review of the relationship between social media use and body image disturbance. Computers in Human Behavior', url: 'https://doi.org/10.1016/j.chb.2019.07.028' },
      { label: 'Holland & Tiggemann (2016) A systematic review of the impact of social networking sites on body image and disordered eating outcomes. Body Image', url: 'https://doi.org/10.1016/j.bodyim.2016.02.008' },
    ],
  },
  {
    slug: 'setting-goals-that-keep-you-going',
    category: 'mindset',
    title: 'Setting goals that keep you going',
    summary: 'Goals help you train more, but the type matters. Focus on what you do, not only on the result.',
    isMentalHealth: false,
    sections: [
      {
        heading: 'Goals do help',
        paragraphs: [
          'A review of 45 studies found that people who set physical activity goals became clearly more active than people who didn’t. A broader review across many health behaviours found a smaller but reliable benefit.',
          'So a goal is worth having. The question is what kind.',
        ],
      },
      {
        heading: 'Focus on the process',
        paragraphs: [
          'An outcome goal is about the result, like hitting a certain number on the scale. A process goal is about what you do, like three sessions this week or keeping your back straight on every squat.',
          'In a review of sport studies, process goals had by far the biggest effect on performance and also boosted confidence, while outcome goals did little. That research is from sport, not gym beginners, but the idea carries over: control what you can control.',
        ],
      },
      {
        heading: 'SMART isn’t the only way',
        paragraphs: [
          'SMART goals (specific, measurable, achievable, realistic, time-bound) are everywhere, but researchers point out the acronym wasn’t built on solid evidence. Very rigid targets can add pressure, especially when you are new.',
          'In a small walking study, people with SMART goals felt more pressure. Those with open goals, like "see how far I can walk", felt they did better and were keener to do it again.',
          'Both can work. If you’re starting out, an open goal can take the pressure off. Once training feels routine, a specific target can give you something to chase.',
        ],
      },
      {
        heading: 'Make goals work for you',
        paragraphs: [
          'In the broader review, goals worked better when they were challenging and when people shared them with others. Telling a friend or training together can help.',
          'Takeaway: set a weekly session goal you can hit on a normal week, add one small process goal per session, and keep a longer-term target in the background. Let your progress graphs show you the results.',
        ],
      },
    ],
    sources: [
      { label: 'McEwan et al. (2016) The effectiveness of multi-component goal setting interventions for changing physical activity behaviour: a systematic review and meta-analysis. Health Psychology Review', url: 'https://doi.org/10.1080/17437199.2015.1104258' },
      { label: 'Epton et al. (2017) Unique effects of setting goals on behavior change: systematic review and meta-analysis. Journal of Consulting and Clinical Psychology', url: 'https://doi.org/10.1037/ccp0000260' },
      { label: 'Williamson et al. (2022) The performance and psychological effects of goal setting in sport: a systematic review and meta-analysis. International Review of Sport and Exercise Psychology', url: 'https://doi.org/10.1080/1750984X.2022.2116723' },
      { label: 'Swann et al. (2023) The (over)use of SMART goals for physical activity promotion: a narrative review and critique. Health Psychology Review', url: 'https://doi.org/10.1080/17437199.2021.2023608' },
      { label: 'Swann et al. (2020) Comparing the effects of goal types in a walking session with healthy adults: preliminary evidence for open goals in physical activity. Psychology of Sport and Exercise', url: 'https://doi.org/10.1016/j.psychsport.2019.01.003' },
    ],
  },
]
