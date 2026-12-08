import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

const LINKS = [
  { to: '/progress', label: 'Progress' },
  { to: '/journal', label: 'Journal' },
  { to: '/help', label: 'Help' },
  { to: '/settings', label: 'Settings' },
  { to: '/templates', label: 'Templates' },
]

export default function ProfilePage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Profile</h1>
      <ul className="flex flex-col">
        {LINKS.map(({ to, label }) => (
          <li key={to}>
            <Link to={to} className="flex min-h-14 items-center justify-between border-b border-border py-2 font-medium">
              {label}
              <ChevronRight aria-hidden="true" className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
