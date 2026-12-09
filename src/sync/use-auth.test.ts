import { db } from '@/db/db'
import { deleteAccountData, signOut } from './use-auth'

const supabase = vi.hoisted(() => ({
  rpc: vi.fn(async () => ({ error: null })),
  auth: { signOut: vi.fn(async () => ({ error: null })) },
}))

vi.mock('./supabase-client', () => ({ getSupabase: () => supabase }))

beforeEach(async () => {
  await db.syncState.bulkPut([
    { key: 'uploadedUserId', value: 'u1' },
    { key: 'pullCursor', value: '2026-12-09T10:00:00.000Z' },
  ])
})

afterEach(async () => {
  await db.syncState.clear()
})

describe('account sync state', () => {
  it('should forget the uploaded account after deleting account data so the next sign-in uploads everything', async () => {
    await deleteAccountData()
    expect(await db.syncState.bulkGet(['uploadedUserId', 'pullCursor'])).toEqual([undefined, undefined])
  })

  it('should forget the uploaded account after signing out', async () => {
    await signOut()
    expect(await db.syncState.bulkGet(['uploadedUserId', 'pullCursor'])).toEqual([undefined, undefined])
  })
})
