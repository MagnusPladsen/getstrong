import { localizeMessage } from './messages'

const message = { title: 'High-five!', body: '@anna high-fived your workout', url: '/notifications', tag: 'high-five-1' }

describe('localizeMessage', () => {
  it('should write a high-five in each device language', () => {
    const event = { kind: 'high-five', username: 'anna', target: 'workout' } as const
    expect(localizeMessage({ ...message, event }, 'nb')).toEqual({ ...message, title: 'High five!', body: '@anna ga deg high five for økta di' })
    expect(localizeMessage({ ...message, event }, 'pl').body).toBe('Piątka od @anna za trening')
  })

  it('should write friend requests and accepts in Polish and Norwegian', () => {
    expect(localizeMessage({ ...message, event: { kind: 'friend-request', username: 'ola' } }, 'nb').body).toBe('@ola vil bli venn med deg')
    expect(localizeMessage({ ...message, event: { kind: 'friend-accepted', username: 'ola' } }, 'pl').title).toBe('Zaproszenie przyjęte')
  })

  it('should send the database text unchanged when the event is unknown', () => {
    expect(localizeMessage(message, 'pl')).toEqual(message)
  })
})
