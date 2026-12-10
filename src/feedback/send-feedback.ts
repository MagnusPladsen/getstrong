import { getSupabase } from '@/sync/supabase-client'

export type FeedbackKind = 'bug' | 'feature' | 'other'

export interface FeedbackInput {
  kind: FeedbackKind
  message: string
  contactEmail?: string
  page?: string
}

export type SendOutcome = { status: 'sent' } | { status: 'failed'; message: string }

const OFFLINE_MESSAGE = 'You’re offline. Send it again when you’re connected.'

/** Sends feedback to the send-feedback edge function, which saves it and emails the owner. */
export async function sendFeedback(input: FeedbackInput): Promise<SendOutcome> {
  const supabase = await getSupabase()
  if (!supabase) return { status: 'failed', message: 'Feedback isn’t available in this build.' }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { status: 'failed', message: OFFLINE_MESSAGE }
  const { error } = await supabase.functions.invoke('send-feedback', { body: input })
  if (!error) return { status: 'sent' }
  const body = await readErrorBody(error)
  return { status: 'failed', message: body ?? 'Couldn’t send. Try again later.' }
}

async function readErrorBody(error: unknown): Promise<string | undefined> {
  const context = (error as { context?: unknown }).context
  if (!(context instanceof Response)) return undefined
  const body = (await context.json().catch(() => undefined)) as { error?: unknown } | undefined
  return typeof body?.error === 'string' ? body.error : undefined
}
