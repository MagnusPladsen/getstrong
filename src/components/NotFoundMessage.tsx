import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'
import { Link } from 'react-router'

interface NotFoundMessageProps {
  title: string
  backTo: string
  backLabel: string
  children?: ReactNode
}

/** Page-level "not found" state: what is missing, and one button back to where the item lives. */
export function NotFoundMessage({ title, backTo, backLabel, children }: NotFoundMessageProps) {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-3 px-4 pt-16 pb-4 text-center">
      <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        <SearchX className="size-7" />
      </span>
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
      <Link to={backTo} className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-secondary px-5 font-semibold active:bg-muted">
        {backLabel}
      </Link>
    </main>
  )
}
