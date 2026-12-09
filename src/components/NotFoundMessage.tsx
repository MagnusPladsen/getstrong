import type { ReactNode } from 'react'
import { Link } from 'react-router'

interface NotFoundMessageProps {
  title: string
  backTo: string
  backLabel: string
  children?: ReactNode
}

/** Page-level "not found" state with a heading and a link back to where the item lives. */
export function NotFoundMessage({ title, backTo, backLabel, children }: NotFoundMessageProps) {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
      <Link to={backTo} className="flex min-h-11 items-center underline">
        {backLabel}
      </Link>
    </main>
  )
}
