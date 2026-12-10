import type { HelpArticle } from '../help-content'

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
]
