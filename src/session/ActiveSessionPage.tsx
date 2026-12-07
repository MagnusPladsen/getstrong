import { Link } from 'react-router'

export default function ActiveSessionPage() {
  return (
    <main className="flex flex-col gap-3 p-4">
      <h1>Workout</h1>
      <Link to="/templates" className="underline">
        Templates
      </Link>
    </main>
  )
}
