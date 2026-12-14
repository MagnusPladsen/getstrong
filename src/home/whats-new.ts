export interface WhatsNewItem {
  id: string
  text: string
  to: string
}

/**
 * Newest first. Add one line here whenever a feature ships; the Start banner
 * rotates through the newest WHATS_NEW_COUNT, one per visit.
 */
export const WHATS_NEW: WhatsNewItem[] = [
  { id: 'tidier-tabs', text: 'A calmer layout: your totals and weekly chart now live on Progress, journal and protein under Progress › Body & food.', to: '/progress' },
  { id: 'templates-tab', text: 'Templates now have their own tab under Workout, next to Start and History.', to: '/templates' },
  { id: 'popular-on-exercises', text: 'Popular exercises moved to the top of the Exercises tab.', to: '/exercises' },
  { id: 'bar-rest', text: 'Rest now has its own colour, and the workout bar counts it down, then pulses like a radar when it’s time for your next set.', to: '/workout' },
  { id: 'workout-bar', text: 'Minimize your workout with the arrow at the top. A bar keeps it one tap away while you look around the app.', to: '/workout' },
  { id: 'progression-rpe', text: 'Weight suggestions now listen to RPE: hit your reps at 9.5 or 10 and it says hold, not add.', to: '/workout' },
  { id: 'share-image', text: 'Share your workout as an image: tap Share image when you finish, ready for a story.', to: '/workout' },
  { id: 'week-board', text: 'See how your week stacks up: friends ranked by workouts this week.', to: '/friends' },
  { id: 'blocking', text: 'Block someone from their friend request or page; they can’t ask again or notify you. Unblock in Friends.', to: '/friends' },
  { id: 'friend-push',text: 'Turn on Friend notifications in Settings to hear about friend requests and high-fives on your lock screen.', to: '/settings' },
  { id: 'last-week-recap',text: 'Monday to Wednesday, Home replays last week: workouts, XP and the high-fives you got.', to: '/' },
  { id: 'row-high-fives', text: 'High-five a friend’s latest workout right from their row on Home.', to: '/friends' },
  { id: 'notifications',text: 'New bell on Home: friend requests and high-fives in one place, with counts on every friend workout.', to: '/notifications' },
  { id: 'high-fives', text: 'High-five a friend’s workout or level-up from their page in Friends.', to: '/friends' },
  { id: 'friend-milestones', text: 'Friend activity now shows level-ups, achievements and personal records.', to: '/friends' },
  { id: 'articles', text: 'New Articles: lift with control, warm up, progressive overload, sleep, protein and more.', to: '/articles' },
  { id: 'share-profile', text: 'Share your profile link from the top of Profile, and see new friend requests right away.', to: '/profile' },
  { id: 'protein-history', text: 'See protein left for the day and step through your protein and journal history week by week.', to: '/protein/history' },
  { id: 'friends', text: 'Make a public profile, add friends and see what they train.', to: '/friends' },
  { id: 'home-tab', text: 'A new Home tab for your day, with Start and History together under Workout.', to: '/workout' },
  { id: 'pinned-lifts', text: 'Pin the lifts you care about to the top of Progress.', to: '/progress?tab=exercises' },
  { id: 'community', text: 'Popular exercises and templates from other GetStrong users now show up as more people sync.', to: '/templates' },
  { id: 'protein', text: 'Work out your daily protein and log food and supplements in the journal.', to: '/protein' },
  { id: 'advice', text: 'Exercise tips are now checked against trusted sources, with spotter advice.', to: '/exercises' },
  { id: 'figures', text: 'See the start and end position for almost every exercise.', to: '/exercises' },
  { id: 'custom-badge', text: 'Your own exercises are marked Custom in every list.', to: '/exercises' },
  { id: 'sync', text: 'Sign in to back up your training and sync it across devices.', to: '/settings' },
]

export const WHATS_NEW_COUNT = 5

export function pickWhatsNew(visit: number, items: WhatsNewItem[] = WHATS_NEW): WhatsNewItem | undefined {
  const recent = items.slice(0, WHATS_NEW_COUNT)
  return recent.length === 0 ? undefined : recent[visit % recent.length]
}
