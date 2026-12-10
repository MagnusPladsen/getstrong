import { Bug, CircleCheck, Lightbulb, MessageCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { CONTACT_EMAIL } from '@/lib/contact'
import { cn } from '@/lib/utils'
import { useAuth } from '@/sync/use-auth'
import { sendFeedback, type FeedbackKind } from './send-feedback'

const KINDS: { kind: FeedbackKind; label: string; prompt: string; placeholder: string; Icon: typeof Bug }[] = [
  { kind: 'feature', label: 'Missing feature', prompt: 'What’s missing?', placeholder: 'What would you like GetStrong to do?', Icon: Lightbulb },
  { kind: 'bug', label: 'Bug', prompt: 'What happened?', placeholder: 'What did you do, and what went wrong?', Icon: Bug },
  { kind: 'other', label: 'Other', prompt: 'Your message', placeholder: 'Anything on your mind', Icon: MessageCircle },
]

const MAX_MESSAGE = 4000
const fieldClass = 'rounded-lg border border-border bg-card px-3 py-2'

type SendState = { status: 'editing' } | { status: 'sending' } | { status: 'sent' } | { status: 'failed'; message: string }

function KindPicker({ value, onChange }: { value: FeedbackKind; onChange: (kind: FeedbackKind) => void }) {
  return (
    <div role="radiogroup" aria-label="Type of feedback" className="grid grid-cols-3 gap-2">
      {KINDS.map(({ kind, label, Icon }) => (
        <button
          key={kind}
          type="button"
          role="radio"
          aria-checked={value === kind}
          onClick={() => onChange(kind)}
          className={cn('flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-sm font-medium', value === kind ? 'border-primary text-primary' : 'border-border')}
        >
          <Icon aria-hidden="true" className="size-5" />
          {label}
        </button>
      ))}
    </div>
  )
}

function SentMessage() {
  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl bg-card p-6 text-center">
      <CircleCheck aria-hidden="true" className="size-10 text-primary" />
      <h2 className="text-xl font-bold">Thanks for helping!</h2>
      <p className="text-muted-foreground">Every message is read. If you left your email, you may get a reply.</p>
      <Link to="/profile" className="flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">
        Back to Profile
      </Link>
    </section>
  )
}

export default function FeedbackPage() {
  const auth = useAuth()
  const location = useLocation()
  const [kind, setKind] = useState<FeedbackKind>('feature')
  const [message, setMessage] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [state, setState] = useState<SendState>({ status: 'editing' })
  const isSignedIn = auth.status === 'signedIn'
  const current = KINDS.find((entry) => entry.kind === kind) ?? KINDS[0]

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setState({ status: 'sending' })
    const from = (location.state as { from?: string } | null)?.from
    const outcome = await sendFeedback({ kind, message: message.trim(), contactEmail: isSignedIn ? undefined : contactEmail.trim() || undefined, page: from })
    setState(outcome.status === 'sent' ? { status: 'sent' } : outcome)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/settings" label="Settings" />
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Send feedback</h1>
        <p className="text-muted-foreground">
          Found a bug or missing something? Tell us and we’ll look at it. You can also email{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-primary">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </header>
      {state.status === 'sent' ? (
        <SentMessage />
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
          <KindPicker value={kind} onChange={setKind} />
          <label className="flex flex-col gap-2">
            <span className="font-medium">{current.prompt}</span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={current.placeholder}
              maxLength={MAX_MESSAGE}
              rows={6}
              className={fieldClass}
            />
          </label>
          {isSignedIn ? (
            <p className="text-sm text-muted-foreground">Sent with your account email, {auth.email}, so we can reply.</p>
          ) : (
            <label className="flex flex-col gap-2">
              <span className="font-medium">
                Your email <span className="font-normal text-muted-foreground">(optional, so we can reply)</span>
              </span>
              <input type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} autoComplete="email" className={cn(fieldClass, 'min-h-11')} />
            </label>
          )}
          {state.status === 'failed' && (
            <p role="alert" className="text-sm text-destructive">
              {state.message}
            </p>
          )}
          <button
            type="submit"
            disabled={message.trim().length === 0 || state.status === 'sending'}
            className="min-h-11 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50"
          >
            {state.status === 'sending' ? 'Sending…' : 'Send'}
          </button>
        </form>
      )}
    </main>
  )
}
