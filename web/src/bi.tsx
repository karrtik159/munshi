import { useT, type Key } from '@/i18n'
import { cn } from '@/lib/utils'

/** A dict string in the reader's language; inside BilingualContext (the print) Hindi carries its English under it, smaller. */
export function Bi({ k, vars, className, subClassName, inline }: {
  k: Key; vars?: Record<string, string | number>; className?: string; subClassName?: string; inline?: boolean
}) {
  const { both } = useT()
  const { main, sub } = both(k, vars)
  return <BiText hi={main} en={sub} className={className} subClassName={subClassName} inline={inline} />
}

/** Same, for text that is not in the dict (server labels, FAQ bodies). Pass en=null to show one line. */
export function BiText({ hi, en, className, subClassName, inline }: {
  hi: string; en: string | null; className?: string; subClassName?: string; inline?: boolean
}) {
  if (!en || en === hi) return <span className={className}>{hi}</span>
  return (
    <span className={cn(inline ? 'inline' : 'flex flex-col', className)}>
      <span>{hi}</span>
      <span lang="en" className={cn('text-[0.8em] font-normal text-muted-foreground', inline && 'ms-1.5', subClassName)}>{en}</span>
    </span>
  )
}
