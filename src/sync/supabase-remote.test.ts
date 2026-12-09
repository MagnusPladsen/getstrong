import type { SupabaseClient } from '@supabase/supabase-js'
import { createSupabaseRemote } from './supabase-remote'

function stubClient(rows: unknown[] = []) {
  const calls: Record<string, unknown[]> = {}
  const query = {
    select: (...args: unknown[]) => ((calls.select = args), query),
    gt: (...args: unknown[]) => ((calls.gt = args), query),
    order: (...args: unknown[]) => ((calls.order = args), query),
    limit: (...args: unknown[]) => ((calls.limit = args), Promise.resolve({ data: rows, error: null })),
  }
  const client = {
    rpc: (...args: unknown[]) => ((calls.rpc = args), Promise.resolve({ error: null })),
    from: (...args: unknown[]) => ((calls.from = args), query),
  }
  return { client: client as unknown as SupabaseClient, calls }
}

describe('createSupabaseRemote', () => {
  it('should push rows to push_records in snake_case', async () => {
    const { client, calls } = stubClient()
    await createSupabaseRemote(client).push([{ tableName: 'sessions', recordKey: 's1', data: { name: 'Push' }, clientUpdatedAt: 5, isDeleted: false }])
    expect(calls.rpc).toEqual(['push_records', { rows: [{ table_name: 'sessions', record_key: 's1', data: { name: 'Push' }, client_updated_at: 5, deleted: false }] }])
  })

  it('should pull rows after the cursor, oldest first, and map them back', async () => {
    const { client, calls } = stubClient([
      { table_name: 'sets', record_key: 'a', data: null, client_updated_at: 9, deleted: true, updated_at: '2026-12-09T10:00:00Z' },
    ])
    const rows = await createSupabaseRemote(client).pull('2026-12-09T09:00:00Z', 500)
    expect(calls.from).toEqual(['records'])
    expect(calls.gt).toEqual(['updated_at', '2026-12-09T09:00:00Z'])
    expect(calls.order).toEqual(['updated_at', { ascending: true }])
    expect(calls.limit).toEqual([500])
    expect(rows).toEqual([{ tableName: 'sets', recordKey: 'a', data: null, clientUpdatedAt: 9, isDeleted: true, updatedAt: '2026-12-09T10:00:00Z' }])
  })

  it('should pull from the start when there is no cursor', async () => {
    const { client, calls } = stubClient()
    await createSupabaseRemote(client).pull(undefined, 500)
    expect(calls.gt).toBeUndefined()
  })

  it('should throw the server error when push fails', async () => {
    const { client } = stubClient()
    ;(client as unknown as { rpc: () => Promise<unknown> }).rpc = () => Promise.resolve({ error: { message: 'JWT expired' } })
    await expect(createSupabaseRemote(client).push([])).rejects.toThrow('JWT expired')
  })
})
