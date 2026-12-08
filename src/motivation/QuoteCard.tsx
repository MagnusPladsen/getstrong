import { Quote } from 'lucide-react'
import { pickQuote } from './quotes'

export function QuoteCard({ seed }: { seed: string }) {
  return (
    <figure className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
      <Quote aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <blockquote className="text-sm font-medium">{pickQuote(seed)}</blockquote>
    </figure>
  )
}
