import { Bug, CircleCheck, Lightbulb, MessageCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { BackButton } from '@/components/BackButton'
import { CONTACT_EMAIL } from '@/lib/contact'
import { cn } from '@/lib/utils'
import { useAuth } from '@/sync/use-auth'
import { t } from '@/i18n/translate'
import { sendFeedback, type FeedbackKind } from './send-feedback'

const KINDS: { kind: FeedbackKind; Icon: typeof Bug }[] = [
  { kind: 'feature', Icon: Lightbulb },
  { kind: 'bug', Icon: Bug },
  { kind: 'other', Icon: MessageCircle },
]

const MAX_MESSAGE = 4000
const fieldClass = 'rounded-lg border border-border bg-card px-3 py-2'

type SendState = { status: 'editing' } | { status: 'sending' } | { status: 'sent' } | { status: 'failed'; message: string }

function KindPicker({ value, onChange }: { value: FeedbackKind; onChange: (kind: FeedbackKind) => void }) {
  return (
    <div role="radiogroup" aria-label={t('feedback.kindPicker')} className="grid grid-cols-3 gap-2">
      {KINDS.map(({ kind, Icon }) => (
        <button
          key={kind}
          type="button"
          role="radio"
          aria-checked={value === kind}
          onClick={() => onChange(kind)}
          className={cn('flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center text-sm leading-tight font-medium', value === kind ? 'border-primary text-primary' : 'border-border')}
        >
          <Icon aria-hidden="true" className="size-5" />
          {t(`feedback.kinds.${kind}.label`)}
        </button>
      ))}
    </div>
  )
}

function SentMessage() {
  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl bg-card p-6 text-center">
      <CircleCheck aria-hidden="true" className="size-10 text-primary" />
      <h2 className="text-xl font-bold">{t('feedback.sent.title')}</h2>
      <p className="text-muted-foreground">{t('feedback.sent.body')}</p>
      <Link to="/profile" className="flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">
        {t('feedback.sent.back')}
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setState({ status: 'sending' })
    const from = (location.state as { from?: string } | null)?.from
    const outcome = await sendFeedback({ kind, message: message.trim(), contactEmail: isSignedIn ? undefined : contactEmail.trim() || undefined, page: from })
    setState(outcome.status === 'sent' ? { status: 'sent' } : outcome)
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4">
      <BackButton fallback="/settings" label={t('feedback.back')} />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">{t('feedback.title')}</h1>
        <p className="text-muted-foreground">
          {t('feedback.intro')}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-primary">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </header>
      {state.status === 'sent' ? (
        <SentMessage />
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
          <KindPicker value={kind} onChange={setKind} />
          <label className="flex flex-col gap-2">
            <span className="font-medium">{t(`feedback.kinds.${kind}.prompt`)}</span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={t(`feedback.kinds.${kind}.placeholder`)}
              maxLength={MAX_MESSAGE}
              rows={6}
              className={fieldClass}
            />
          </label>
          {isSignedIn ? (
            <p className="text-sm text-muted-foreground">{t('feedback.sentWithAccount', { email: auth.email })}</p>
          ) : (
            <label className="flex flex-col gap-2">
              <span className="font-medium">
                {t('feedback.yourEmail')} <span className="font-normal text-muted-foreground">{t('feedback.emailOptional')}</span>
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
            {state.status === 'sending' ? t('feedback.sending') : t('feedback.send')}
          </button>
        </form>
      )}
    </main>
  )
}
