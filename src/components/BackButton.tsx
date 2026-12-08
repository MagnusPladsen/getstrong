import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'

interface BackButtonProps {
  fallback: string
  label?: string
}

function hasInAppHistory(): boolean {
  const state = window.history.state as { idx?: number } | null
  return (state?.idx ?? 0) > 0
}

export function BackButton({ fallback, label = 'Back' }: BackButtonProps) {
  const navigate = useNavigate()

  function handleClick() {
    if (hasInAppHistory()) void navigate(-1)
    else void navigate(fallback)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="-ml-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-3 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft aria-hidden="true" className="size-5" />
      {label}
    </button>
  )
}
