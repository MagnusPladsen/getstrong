import { pickWhatsNew, WHATS_NEW_COUNT, type WhatsNewItem } from './whats-new'

const items: WhatsNewItem[] = Array.from({ length: WHATS_NEW_COUNT + 2 }, (_, index) => ({ id: `n${index}`, textKey: 'home.whatsNew.items.sync', to: '/' }))

describe('pickWhatsNew', () => {
  it('should show the newest item on the first visit', () => {
    expect(pickWhatsNew(0, items)?.id).toBe('n0')
  })

  it('should rotate to the next item on each visit', () => {
    expect(pickWhatsNew(1, items)?.id).toBe('n1')
  })

  it('should wrap around within the newest items only', () => {
    expect(pickWhatsNew(WHATS_NEW_COUNT, items)?.id).toBe('n0')
  })
})
