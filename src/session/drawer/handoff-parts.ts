/**
 * The pieces of the minimised bar and of the workout's toolbar that the drawer moves or fades one by one while
 * the bar becomes the top of the open sheet. The drawer finds them by this attribute.
 */
export const HANDOFF_ATTRIBUTE = 'data-handoff'

/**
 * `clock` and `sets` exist in both the bar and the toolbar and travel between the two places. `arrow` turns,
 * `grabber` and `finish` belong to the toolbar, `surface` is the bar's tint, `fade` is everything else in the bar.
 */
export type HandoffPart = 'surface' | 'fade' | 'clock' | 'sets' | 'arrow' | 'grabber' | 'finish'

/** Props that mark an element as a hand-off part. */
export function handoffPart(part: HandoffPart): { [HANDOFF_ATTRIBUTE]: HandoffPart } {
  return { [HANDOFF_ATTRIBUTE]: part }
}
