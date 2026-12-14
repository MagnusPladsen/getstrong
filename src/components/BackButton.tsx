import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { hasInAppHistory } from '@/lib/in-app-history'
import { t } from '@/i18n/translate'

interface BackButtonProps {
  fallback: string
  label?: string
}

export function BackButton({ fallback, label = t('common.back') }: BackButtonProps) {
  const navigate = useNavigate()

  const isGoingBack = hasInAppHistory()

  function handleClick() {
    if (isGoingBack) void navigate(-1)
    else void navigate(fallback)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="-ml-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-3 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft aria-hidden="true" className="size-5" />
      {isGoingBack ? t('common.back') : label}
    </button>
  )
}
