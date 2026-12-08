import { BookOpen, ChevronRight, CircleHelp, LayoutList, Settings, TrendingUp } from 'lucide-react'
import { Link } from 'react-router'

const LINKS = [
  { to: '/templates', label: 'Templates', description: 'Plan and edit your workouts', Icon: LayoutList },
  { to: '/progress', label: 'Progress', description: 'Muscles this week, records and trends', Icon: TrendingUp },
  { to: '/journal', label: 'Journal', description: 'Mood, energy, sleep and bodyweight', Icon: BookOpen },
  { to: '/settings', label: 'Settings', description: 'Theme, units, rest timer and backup', Icon: Settings },
  { to: '/help', label: 'Help', description: 'How GetStrong works', Icon: CircleHelp },
]

export default function ProfilePage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-2xl font-bold">Profile</h1>
      <ul className="flex flex-col">
        {LINKS.map(({ to, label, description, Icon }) => (
          <li key={to}>
            <Link to={to} className="flex min-h-16 items-center gap-3 border-b border-border py-2">
              <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <span className="flex flex-1 flex-col">
                <span className="font-medium">{label}</span>
                <span className="text-sm text-muted-foreground">{description}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
