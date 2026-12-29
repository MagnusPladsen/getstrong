import { Check, Search, UserPlus, X } from 'lucide-react'
import { useEffect, useId, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { haptic } from '@/lib/haptics'
import { showToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/translate'
import { rankForLevel } from '@/xp/levels'
import {
  isSearchable,
  MAX_SEARCH_LENGTH,
  normalizeSearchQuery,
  relationTo,
  SEARCH_DEBOUNCE_MS,
  type FoundProfile,
  type FriendRelation,
} from './friend-search'
import { SMALL_BUTTON_CLASS } from './RequestRow'
import {
  acceptFriendRequest,
  isProfileSearchUnsupported,
  searchProfiles,
  sendFriendRequest,
  SOCIAL_ERROR_CODES,
  SocialError,
  USERNAME_PATTERN,
  type Friend,
  type ProfileSearchOutcome,
} from './social-api'

/** What the last finished search for a query came back with. */
type Settled = { query: string; outcome: ProfileSearchOutcome | { status: 'failed' } }

const INPUT_CLASS = 'min-h-11 w-full rounded-xl border border-border bg-card pl-10 pr-11 text-base [&::-webkit-search-cancel-button]:hidden'
const STATE_LABEL_CLASS = 'flex min-h-11 shrink-0 items-center gap-1 px-2 text-sm font-medium text-muted-foreground'

function subscribeToOnline(onChange: () => void): () => void {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

function useIsOnline(): boolean {
  return useSyncExternalStore(subscribeToOnline, () => navigator.onLine, () => true)
}

/** The text someone typed, normalized, and the same value once typing has paused. */
function useDebouncedQuery(text: string): { query: string; debounced: string; flush: () => void } {
  const query = normalizeSearchQuery(text)
  const [debounced, setDebounced] = useState(query)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [query])
  return { query, debounced, flush: () => setDebounced(query) }
}

/**
 * Runs the search once typing has paused and keeps the newest answer, ignoring answers to older queries.
 * Answers are remembered while the page is open, so going back to an earlier spelling shows at once.
 */
function useProfileSearch(query: string, pausedQuery: string, isEnabled: boolean): { settled: Settled | undefined; retry: () => void } {
  const [latest, setLatest] = useState<Settled>()
  const [remembered, setRemembered] = useState<Readonly<Record<string, FoundProfile[]>>>({})
  const [attempt, setAttempt] = useState(0)
  const isRemembered = remembered[pausedQuery] !== undefined
  useEffect(() => {
    if (!isEnabled || isRemembered || !isSearchable(pausedQuery)) return
    const controller = new AbortController()
    let isCurrent = true
    searchProfiles(pausedQuery, controller.signal).then(
      (outcome) => {
        if (!isCurrent) return
        setLatest({ query: pausedQuery, outcome })
        if (outcome.status === 'found') setRemembered((current) => ({ ...current, [pausedQuery]: outcome.people }))
      },
      () => isCurrent && setLatest({ query: pausedQuery, outcome: { status: 'failed' } }),
    )
    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [pausedQuery, isEnabled, isRemembered, attempt])
  const retry = () => {
    setLatest(undefined)
    setAttempt((count) => count + 1)
  }
  const people = remembered[query]
  return { settled: people ? { query, outcome: { status: 'found', people } } : latest, retry }
}

/** Whether one query continues the other, so the old results are still a fair preview while the new ones load. */
function isSameSearch(first: string, second: string): boolean {
  return first.startsWith(second) || second.startsWith(first)
}

function describeSendError(error: unknown, username: string): string {
  if (error instanceof SocialError && error.code === SOCIAL_ERROR_CODES.notFound) return t('social.search.noSuchUsername', { username })
  return error instanceof Error ? error.message : t('social.common.sendFailed')
}

interface PersonActionProps {
  username: string
  relation: FriendRelation
  /** The Add button's text; defaults to "Add". */
  addText?: string
  onAdd: (username: string) => Promise<void>
  onAccept: (username: string, friendshipId: string) => Promise<void>
}

/** The button or label at the end of a person row: Add, Accept, Requested or Friends. */
function PersonAction({ username, relation, addText, onAdd, onAccept }: PersonActionProps) {
  const [isBusy, setIsBusy] = useState(false)
  const run = (action: Promise<void>) => {
    setIsBusy(true)
    void action.finally(() => setIsBusy(false))
  }
  if (relation.kind === 'friends' || relation.kind === 'requested') {
    return (
      <span className={STATE_LABEL_CLASS}>
        <Check aria-hidden="true" className="size-4" />
        {relation.kind === 'friends' ? t('social.search.friends') : t('social.search.requested')}
      </span>
    )
  }
  if (relation.kind === 'incoming') {
    return (
      <button
        type="button"
        disabled={isBusy}
        aria-label={t('social.search.acceptLabel', { username })}
        onClick={() => run(onAccept(username, relation.friendshipId))}
        className={`${SMALL_BUTTON_CLASS} shrink-0 border-primary text-primary disabled:opacity-50`}
      >
        {t('social.requests.accept')}
      </button>
    )
  }
  return (
    <button
      type="button"
      disabled={isBusy}
      aria-label={addText ? undefined : t('social.search.addLabel', { username })}
      onClick={() => run(onAdd(username))}
      className={`${SMALL_BUTTON_CLASS} shrink-0 gap-1 border-primary text-primary disabled:opacity-50`}
    >
      <UserPlus aria-hidden="true" className="size-4" />
      {addText ?? t('social.friends.add')}
    </button>
  )
}

function PersonRow({ person, action }: { person: FoundProfile; action: ReactNode }) {
  return (
    <li className="flex items-center gap-2 rounded-xl border border-border bg-card py-1 pl-3 pr-2">
      <Link
        to={`/u/${person.username}`}
        aria-label={t('social.search.viewProfile', { username: person.username })}
        className="flex min-h-12 min-w-0 flex-1 items-center gap-3"
      >
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-display text-lg font-bold uppercase text-primary">
          {person.username.replace(/^_+/, '').charAt(0) || '@'}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">@{person.username}</span>
          {person.level !== undefined && (
            <span className="truncate text-sm text-muted-foreground">
              {t('social.publicProfile.level', { level: person.level, rank: rankForLevel(person.level).name })}
            </span>
          )}
        </span>
      </Link>
      {action}
    </li>
  )
}

interface FriendSearchProps {
  /** The person's friends and requests, to show who is already added. */
  friends: Friend[]
  /** Called after a request is sent or accepted. */
  onChanged: () => void
}

/**
 * Find people by a close-enough username and add them. Falls back to adding by exact username
 * when the server can't search yet.
 */
export function FriendSearch({ friends, onChanged }: FriendSearchProps) {
  const inputId = useId()
  const isOnline = useIsOnline()
  const [text, setText] = useState('')
  /** Requests sent from here that the friends list doesn't show yet. */
  const [requested, setRequested] = useState<readonly string[]>([])
  /** People who became friends from here. */
  const [befriended, setBefriended] = useState<readonly string[]>([])
  const [notice, setNotice] = useState<{ text: string; isError: boolean }>()
  const { query, debounced, flush } = useDebouncedQuery(text)
  const [isUnsupported, setIsUnsupported] = useState(isProfileSearchUnsupported)
  const { settled, retry } = useProfileSearch(query, debounced, isOnline && !isUnsupported)

  if (settled?.outcome.status === 'unsupported' && !isUnsupported) setIsUnsupported(true)
  // Once the friends list shows a request, the list decides (so cancelling it brings "Add" back).
  if (requested.some((username) => relationTo(username, friends).kind !== 'none')) {
    setRequested(requested.filter((username) => relationTo(username, friends).kind === 'none'))
  }

  const canSearch = !isUnsupported && isSearchable(query)
  const shown = canSearch && settled && isSameSearch(settled.query, query) ? settled : undefined
  const isLoading = canSearch && isOnline && settled?.query !== query
  const people = shown?.outcome.status === 'found' ? shown.outcome.people : []

  function relationFor(username: string): FriendRelation {
    if (befriended.includes(username)) return { kind: 'friends' }
    const relation = relationTo(username, friends)
    return relation.kind === 'none' && requested.includes(username) ? { kind: 'requested' } : relation
  }

  /** Sends a request and says how it went; resolves to whether it worked. */
  async function addFriend(username: string, isQuiet = false): Promise<boolean> {
    setNotice(undefined)
    try {
      const status = await sendFriendRequest(username)
      if (status === 'accepted') setBefriended((current) => [...current, username])
      else setRequested((current) => [...current, username])
      const message = status === 'accepted' ? t('social.friends.nowFriends', { username }) : t('social.search.requestSentTo', { username })
      haptic('success')
      if (isQuiet) setNotice({ text: message, isError: false })
      else showToast(message)
      onChanged()
      return true
    } catch (error) {
      setNotice({ text: describeSendError(error, username), isError: true })
      return false
    }
  }

  async function handleAdd(username: string) {
    await addFriend(username)
  }

  async function handleAccept(username: string, friendshipId: string) {
    setNotice(undefined)
    try {
      await acceptFriendRequest(friendshipId)
      setBefriended((current) => [...current, username])
      haptic('success')
      showToast(t('social.friends.nowFriends', { username }))
      onChanged()
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : t('social.common.sendFailed'), isError: true })
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!isUnsupported) return flush()
    if (query !== '') void addFriend(query, true).then((isSent) => isSent && setText(''))
  }

  function handleChange(value: string) {
    setText(value)
    setNotice(undefined)
  }

  const actionFor = (username: string, addText?: string) => (
    <PersonAction username={username} relation={relationFor(username)} addText={addText} onAdd={handleAdd} onAccept={handleAccept} />
  )
  const exactUsername = shown && shown.outcome.status !== 'needsUsername' && USERNAME_PATTERN.test(shown.query) ? shown.query : undefined
  const isExactListed = people.some((person) => person.username === exactUsername)

  return (
    <section aria-labelledby={`${inputId}-label`} className="flex flex-col gap-2">
      <form role="search" onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label id={`${inputId}-label`} htmlFor={inputId} className="text-sm font-medium">
          {isUnsupported ? t('social.friends.addLabel') : t('social.search.label')}
        </label>
        <span className="flex gap-2">
          <span className="relative flex-1">
            {isUnsupported ? (
              <UserPlus aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            ) : (
              <Search aria-hidden="true" className={cn('pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground', isLoading && 'animate-pulse text-primary')} />
            )}
            <input
              id={inputId}
              type="search"
              value={text}
              onChange={(event) => handleChange(event.target.value)}
              placeholder={t('social.search.placeholder')}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint={isUnsupported ? 'send' : 'search'}
              maxLength={MAX_SEARCH_LENGTH}
              aria-describedby={isUnsupported ? undefined : `${inputId}-hint`}
              className={INPUT_CLASS}
            />
            {text !== '' && (
              <button
                type="button"
                aria-label={t('social.search.clear')}
                onClick={() => handleChange('')}
                className="absolute right-0 top-0 flex size-11 items-center justify-center text-muted-foreground"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            )}
          </span>
          {isUnsupported && (
            <button type="submit" disabled={query === ''} className={`${SMALL_BUTTON_CLASS} disabled:opacity-50`}>{t('social.friends.add')}</button>
          )}
        </span>
      </form>
      {!isUnsupported && (
        <p id={`${inputId}-hint`} className={cn('text-sm text-muted-foreground', (shown || isLoading) && 'sr-only')}>{t('social.search.hint')}</p>
      )}
      {notice && (
        <p role={notice.isError ? 'alert' : 'status'} className={cn('text-sm', notice.isError ? 'text-destructive' : 'text-muted-foreground')}>{notice.text}</p>
      )}
      {canSearch && !isOnline && <p role="status" className="text-sm text-muted-foreground">{t('social.search.offline')}</p>}
      {isLoading && !shown && <p role="status" className="text-sm text-muted-foreground">{t('social.search.searching')}</p>}
      {shown && (
        <div className={cn('flex flex-col gap-2 transition-opacity', isLoading && 'opacity-60')} aria-busy={isLoading}>
          <p role="status" className="sr-only">
            {shown.outcome.status === 'found' && people.length > 0 && t('social.search.found', { count: people.length })}
          </p>
          {shown.outcome.status === 'found' && people.length === 0 && (
            <p role="status" className="text-sm text-muted-foreground">{t('social.search.none', { query: shown.query })}</p>
          )}
          {(shown.outcome.status === 'failed' || shown.outcome.status === 'rateLimited') && (
            <p role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              {shown.outcome.status === 'failed' ? t('social.search.failed') : t('social.search.rateLimited')}
              <button type="button" onClick={retry} className={SMALL_BUTTON_CLASS}>{t('social.search.retry')}</button>
            </p>
          )}
          {shown.outcome.status === 'needsUsername' && (
            <p role="alert" className="text-sm text-muted-foreground">
              {t('social.search.needsUsername')}{' '}
              <Link to="/settings" className="font-medium text-primary underline underline-offset-4">{t('social.friends.profileSettings')}</Link>
            </p>
          )}
          {people.length > 0 && (
            <ul aria-label={t('social.search.resultsLabel')} className="flex flex-col gap-2">
              {people.map((person) => <PersonRow key={person.username} person={person} action={actionFor(person.username)} />)}
            </ul>
          )}
          {exactUsername && !isExactListed && (
            <div className="flex flex-col gap-2 rounded-xl bg-secondary px-4 py-3">
              <p className="text-sm text-muted-foreground">{t('social.search.exactBody')}</p>
              <span className="flex">
                {actionFor(exactUsername, t('social.search.exactSend', { username: exactUsername }))}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
