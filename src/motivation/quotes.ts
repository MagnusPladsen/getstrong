export const QUOTES: readonly string[] = [
  'You showed up. That is the hardest rep of the day.',
  'Strong is built one ordinary workout at a time.',
  'Your future self is grateful for this set.',
  'Progress is quiet. Keep going anyway.',
  'Small plates add up to big lifts.',
  'A bad workout still beats the one you skipped.',
  'Consistency beats intensity you can’t repeat.',
  'Rest is part of the plan, not a break from it.',
  'Be proud of the weight you lift today, not the weight you wish you lifted.',
  'Every rep is a vote for the person you are becoming.',
  'Move today. Thank yourself in ten years.',
  'Training is a gift to your body, not a punishment for it.',
  'You don’t have to feel motivated. You just have to start.',
  'Getting back after a break is a win, not a restart.',
  'Strength is patient. So are you.',
  'One more set. Then decide.',
  'The bar doesn’t care how your day went. That is the point.',
  'Good form today, heavier weight tomorrow.',
  'You are allowed to be a beginner. Everyone was.',
  'Showing up tired still counts.',
  'Celebrate the boring workouts. They do the most work.',
  'Your body keeps the receipts of every session.',
  'Breathe, brace, lift.',
  'Compare yourself to last month, not to someone else.',
  'Ten minutes of moving beats zero minutes of perfect.',
  'Sleep, eat, train, repeat. The basics are the secret.',
  'Strong legs, steady mind.',
  'Finish the set you started.',
  'Today’s effort is tomorrow’s warm-up.',
  'Well done. Your future self says thanks.',
]

export function hashString(value: string): number {
  let hash = 0
  for (const character of value) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return hash
}

export function pickQuote(seed: string): string {
  return QUOTES[hashString(seed) % QUOTES.length]
}
