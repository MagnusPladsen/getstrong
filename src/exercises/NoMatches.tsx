import { Link } from 'react-router'
import { t } from '@/i18n/translate'

interface NoMatchesProps {
  query: string
  onClear: () => void
  /** Give this while a muscle group narrows the search: it offers the same search over every group, which is what a typed name usually means. */
  onSearchAll?: () => void
  /** Where "Create" leads, for a page. Give `onCreate` instead when the list sits in a dialog that must stay open. */
  createTo?: (name: string) => string
  onCreate?: (name: string) => void
}

const BUTTON_CLASS = 'flex min-h-11 items-center justify-center rounded-full px-5 font-medium'
const CREATE_CLASS = `${BUTTON_CLASS} bg-primary text-primary-foreground`

/** Nothing matched: say what was searched, and offer to clear the filters or create the exercise. */
export function NoMatches({ query, onClear, onSearchAll, createTo, onCreate }: NoMatchesProps) {
  const name = query.trim()
  const createLabel = t('exercises.list.createNamed', { name })
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <p>{name ? t('exercises.list.emptyFor', { query: name }) : t('exercises.list.emptyFiltered')}</p>
      {name && onSearchAll ? (
        <button type="button" onClick={onSearchAll} className={`${BUTTON_CLASS} border border-border`}>
          {t('exercises.list.searchAllGroups')}
        </button>
      ) : (
        <button type="button" onClick={onClear} className={`${BUTTON_CLASS} border border-border`}>
          {t('exercises.list.clearFilters')}
        </button>
      )}
      {name && createTo && (
        <Link to={createTo(name)} className={CREATE_CLASS}>
          {createLabel}
        </Link>
      )}
      {name && onCreate && (
        <button type="button" onClick={() => onCreate(name)} className={`${CREATE_CLASS} [overflow-wrap:anywhere]`}>
          {createLabel}
        </button>
      )}
    </div>
  )
}
