import { localizeMessage } from './messages'

const message = { title: 'High-five!', body: '@anna high-fived your workout', url: '/notifications', tag: 'high-five-1' }

describe('localizeMessage', () => {
  it('should write a high-five in each device language', () => {
    const event = { kind: 'high-five', username: 'anna', target: 'workout' } as const
    expect(localizeMessage({ ...message, event }, 'nb')).toEqual({ ...message, title: '@anna ga deg high five', body: '' })
    expect(localizeMessage({ ...message, event }, 'pl').title).toBe('@anna przybija ci piątkę')
  })

  it('should write friend requests and accepts in Polish and Norwegian', () => {
    expect(localizeMessage({ ...message, event: { kind: 'friend-request', username: 'ola' } }, 'nb').title).toBe('@ola vil bli venn med deg')
    expect(localizeMessage({ ...message, event: { kind: 'friend-accepted', username: 'ola' } }, 'pl').title).toBe('@ola przyjmuje twoje zaproszenie')
  })

  it('should send the database text unchanged when the event is unknown', () => {
    expect(localizeMessage(message, 'pl')).toEqual(message)
  })
})
