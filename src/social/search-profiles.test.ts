import { isProfileSearchUnsupported, resetProfileSearchSupport, searchProfiles, sendFriendRequest, SocialError } from './social-api'

type RpcAnswer = { data: unknown; error: { message: string; code: string } | null; status: number }

const server = vi.hoisted(() => ({
  rpc: vi.fn(),
  abortSignal: vi.fn(),
}))

vi.mock('@/sync/supabase-client', () => ({ getSupabase: async () => ({ rpc: server.rpc }) }))

/** Makes the next rpc call answer like Supabase does: a promise that also has `abortSignal`. */
function answerWith(answer: RpcAnswer) {
  server.rpc.mockImplementation(() => {
    const call = Promise.resolve(answer) as Promise<RpcAnswer> & { abortSignal: (signal: AbortSignal) => Promise<RpcAnswer> }
    call.abortSignal = (signal) => {
      server.abortSignal(signal)
      return call
    }
    return call
  })
}

function failWith(code: string, status = 400): RpcAnswer {
  return { data: null, error: { message: `server said ${code}`, code }, status }
}

beforeEach(() => {
  server.rpc.mockReset()
  server.abortSignal.mockReset()
  resetProfileSearchSupport()
})

describe('searchProfiles', () => {
  it('should send the normalized query and read the people found', async () => {
    answerWith({ data: [{ username: 'anna', level: 5 }], error: null, status: 200 })
    const outcome = await searchProfiles('  @Anna ')
    expect(server.rpc).toHaveBeenCalledWith('search_profiles', { p_query: 'anna' })
    expect(outcome).toEqual({ status: 'found', people: [{ username: 'anna', level: 5 }] })
  })

  it('should not ask the server about a query shorter than 2 characters', async () => {
    expect(await searchProfiles(' @a ')).toEqual({ status: 'found', people: [] })
    expect(server.rpc).not.toHaveBeenCalled()
  })

  it('should pass on the signal that cancels the request', async () => {
    answerWith({ data: [], error: null, status: 200 })
    const controller = new AbortController()
    await searchProfiles('anna', controller.signal)
    expect(server.abortSignal).toHaveBeenCalledWith(controller.signal)
  })

  it('should report a server without search as unsupported and stop asking', async () => {
    answerWith(failWith('PGRST202', 404))
    expect(await searchProfiles('anna')).toEqual({ status: 'unsupported' })
    expect(await searchProfiles('bodil')).toEqual({ status: 'unsupported' })
    expect(server.rpc).toHaveBeenCalledTimes(1)
    expect(isProfileSearchUnsupported()).toBe(true)
  })

  it('should say when you need a username or searched too much', async () => {
    answerWith(failWith('22023'))
    const needsUsername = await searchProfiles('anna')
    answerWith(failWith('54000', 500))
    const rateLimited = await searchProfiles('anna')
    expect([needsUsername, rateLimited]).toEqual([{ status: 'needsUsername' }, { status: 'rateLimited' }])
  })

  it('should throw when the search fails for another reason', async () => {
    answerWith(failWith('XX000', 500))
    await expect(searchProfiles('anna')).rejects.toThrow('server said XX000')
    expect(isProfileSearchUnsupported()).toBe(false)
  })
})

describe('sendFriendRequest', () => {
  it('should keep the server error code when a request fails', async () => {
    answerWith(failWith('P0002'))
    const error: unknown = await sendFriendRequest('nobody').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(SocialError)
    expect((error as SocialError).code).toBe('P0002')
  })
})
