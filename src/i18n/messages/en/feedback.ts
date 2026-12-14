export const feedback = {
  title: 'Send feedback',
  back: 'Settings',
  intro: 'Found a bug or missing something? Tell us and we’ll look at it. You can also email',
  kindPicker: 'Type of feedback',
  kinds: {
    feature: { label: 'Missing feature', prompt: 'What’s missing?', placeholder: 'What would you like GetStrong to do?' },
    bug: { label: 'Bug', prompt: 'What happened?', placeholder: 'What did you do, and what went wrong?' },
    other: { label: 'Other', prompt: 'Your message', placeholder: 'Anything on your mind' },
  },
  sentWithAccount: 'Sent with your account email, {email}, so we can reply.',
  yourEmail: 'Your email',
  emailOptional: '(optional, so we can reply)',
  send: 'Send',
  sending: 'Sending…',
  sent: {
    title: 'Thanks for the feedback',
    body: 'We read every message. If you left your email, you may get a reply.',
    back: 'Back to Profile',
  },
  errors: {
    offline: 'You’re offline. Send it again when you’re connected.',
    unavailable: 'Feedback isn’t available in this build.',
    failed: 'Couldn’t send. Try again later.',
  },
} as const
