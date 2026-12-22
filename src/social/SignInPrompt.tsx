import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { t } from '@/i18n/translate'
import { TextWithSlot } from './TextWithSlot'

interface SignInPromptProps {
  icon: LucideIcon
  /** A sentence with a `{link}` placeholder where "Sign in" goes. */
  text: string
}

/** What a signed-out person sees on a page that needs an account. */
export function SignInPrompt({ icon: Icon, text }: SignInPromptProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-card px-6 py-8 text-center">
      <Icon aria-hidden="true" className="size-8 text-primary" />
      <p className="text-muted-foreground">
        <TextWithSlot
          text={text}
          name="link"
          slot={<Link to="/settings" className="font-medium text-primary underline underline-offset-4">{t('social.common.signIn')}</Link>}
        />
      </p>
    </div>
  )
}
