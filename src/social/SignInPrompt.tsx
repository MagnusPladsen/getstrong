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
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-8 text-center">
      <Icon aria-hidden="true" className="size-8 text-primary" />
      <p className="text-muted-foreground text-balance">
        <TextWithSlot text={text} name="link" slot={<span className="font-medium text-foreground">{t('social.common.signIn')}</span>} />
      </p>
      {/* A real button under the sentence: easier to see and to hit than a word in the text. */}
      <Link to="/settings" className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-6 font-bold text-primary-foreground">
        {t('social.common.signIn')}
      </Link>
    </div>
  )
}
