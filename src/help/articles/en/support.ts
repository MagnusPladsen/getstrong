import type { HelpArticle } from '../../help-content'

export const SUPPORT_ARTICLES: HelpArticle[] = [
  {
    slug: 'body-image',
    category: 'support',
    title: 'Body image and body dysmorphia',
    summary: 'When thoughts about how you look start to take over.',
    isMentalHealth: true,
    sections: [
      {
        heading: 'Train for how you feel too',
        paragraphs: [
          'Many people start training to change how they look, and that is fine. It also helps to set goals about what your body can do, like lifting more, running further or feeling better.',
          'Those goals keep improving even when the mirror seems not to.',
        ],
      },
      {
        heading: 'What body dysmorphia is',
        paragraphs: [
          'Body dysmorphic disorder (BDD) is a mental health condition. People with it spend a lot of time worrying about flaws in their appearance that others often can’t see.',
          'Muscle dysmorphia is one form of it. It is the belief that your body is too small or not muscular enough, even when it is not. It was first described in weightlifters and bodybuilders.',
        ],
      },
      {
        heading: 'Signs to take seriously',
        paragraphs: [
          'You check mirrors all the time, or avoid them completely. You compare yourself to others constantly. You train through injury, or feel panic when you miss a session.',
          'Your eating is so rigid that it controls your life. You use steroids or other substances to change your body.',
          'If this sounds like you, you are not alone, and it can be treated. Talk to your doctor, or contact one of the helplines below.',
        ],
      },
    ],
    sources: [
      { label: 'NHS — Body dysmorphic disorder (BDD)', url: 'https://www.nhs.uk/mental-health/conditions/body-dysmorphia/' },
      { label: 'Pope et al. (1997) Muscle dysmorphia: an underrecognized form of body dysmorphic disorder. Psychosomatics', url: 'https://doi.org/10.1016/S0033-3182(97)71400-2' },
    ],
  },
]
