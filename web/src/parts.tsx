import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Bi } from '@/bi'
import { catKey, tone } from '@/categories'
import { useT, type Key } from '@/i18n'
import type { Entry } from '@/useMunshi'

// tax_category values the server names (replies.js CATEGORY); each is also an i18n key.
const TAX_CATS = ['life_insurance', 'health_insurance', 'tax_saving_investment', 'tuition_fees', 'donation', 'home_loan_interest', 'rent', 'interest_income', 'unsure']

export const catLabelKey = (e: Entry): Key | '' =>
  catKey(e) === 'loans' ? 'catLoans' : TAX_CATS.includes(e.tax_category) ? (e.tax_category as Key) : ''

export function CatBadge({ e }: { e: Entry }) {
  const label = catLabelKey(e)
  if (!label) return null
  const c = tone(e)
  return (
    <Badge className="h-auto px-2.5 py-0.5 text-[0.833rem] font-medium" style={{ background: c.bg, color: c.ink }}>
      <Bi k={label} inline />
    </Badge>
  )
}

export const Amount = ({ children, className = '' }: { children: string; className?: string }) => (
  <span className={`figures whitespace-nowrap text-right font-semibold ${className}`}>{children}</span>
)

export function EntryRow({ e }: { e: Entry }) {
  const { lang } = useT()
  const date = e.entry_date
    ? new Date(`${e.entry_date}T00:00:00`)
        .toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        .replaceAll(' ', ' ') // a date never breaks across lines
    : ''
  return (
    <li className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 last:border-b-0">
      <div className="grid min-w-0 gap-1">
        <span className="text-xl font-medium leading-snug" lang="hi">{e.label}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.833rem] text-muted-foreground">
          <CatBadge e={e} />
          {date}
        </span>
      </div>
      <Amount className="pt-0.5 text-[1.222rem]">{e.amountText}</Amount>
    </li>
  )
}

export function DraftCard({ d, onResolve }: { d: Entry; onResolve: (id: number, a: 'confirm' | 'discard') => Promise<boolean> }) {
  const [busy, setBusy] = useState(false)
  const go = (a: 'confirm' | 'discard') => async () => {
    setBusy(true)
    if (!(await onResolve(d.id, a))) setBusy(false)
  }
  return (
    <div className="paper relative mt-3 grid gap-x-4 gap-y-4 p-5 pt-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-6 sm:pt-8">
      {/* status in words on a sticker flag, not only by colour (WCAG 1.4.1) */}
      <Badge className="absolute -top-3.5 left-4 h-auto rounded-md border border-dashed border-warn/50 bg-warn-wash px-2.5 py-0.5 text-[0.833rem] font-semibold text-warn">
        <Bi k="pending" inline subClassName="text-warn/80" />
      </Badge>
      <div className="grid min-w-0 content-start gap-2">
        <span className="text-xl font-semibold leading-snug" lang="hi">{d.label}</span>
        <span className="flex flex-wrap gap-2"><CatBadge e={d} /></span>
      </div>
      <Amount className="text-[2rem] leading-tight sm:self-center">{d.amountText}</Amount>
      <div className="flex flex-wrap gap-2.5 sm:col-span-2">
        <Button disabled={busy} onClick={go('confirm')} className="h-auto min-h-14 flex-1 gap-2 rounded-[10px] bg-brand px-6 text-lg font-semibold text-brand-ink hover:bg-brand-deep">
          <Check className="size-6" strokeWidth={3} aria-hidden="true" /><Bi k="save" className="items-start" subClassName="text-current opacity-75" />
        </Button>
        <Button disabled={busy} variant="outline" onClick={go('discard')} className="h-auto min-h-14 flex-1 gap-2 rounded-[10px] border-foreground/25 bg-card px-5 text-lg font-semibold">
          <X className="size-5" aria-hidden="true" /><Bi k="discard" className="items-start" subClassName="text-current opacity-75" />
        </Button>
      </div>
    </div>
  )
}

const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }) // as server formatINR
const money = (paise: number) => INR.format(Math.round(paise / 100))

// This month's totals by category, one horizontal bar each. Month is the IST calendar month.
export function MonthChart({ entries }: { entries: Entry[] }) {
  const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7)
  const sums = new Map<string, { key: Key; mid: string; total: number }>()
  for (const e of entries) {
    if (!e.entry_date?.startsWith(month)) continue
    const k = catKey(e)
    const s = sums.get(k) ?? { key: catLabelKey(e) || 'catOther', mid: tone(e).mid, total: 0 }
    s.total += Math.round(e.amount * 100)
    sums.set(k, s)
  }
  const rows = [...sums.values()].sort((a, b) => b.total - a.total)
  const max = rows[0]?.total || 1
  return (
    <section aria-labelledby="h-month" className="paper p-6">
      <h2 id="h-month" className="mb-4 text-xl font-bold"><Bi k="thisMonth" /></h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground"><Bi k="thisMonthEmpty" /></p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="flex justify-between gap-3 text-[0.833rem]">
                <Bi k={r.key} inline />
                <span className="figures font-semibold">{money(r.total)}</span>
              </div>
              <div className="mt-1 h-2.5 rounded-full bg-muted" aria-hidden="true">
                <div className="h-full rounded-full" style={{ width: `${Math.max(3, (r.total / max) * 100)}%`, background: r.mid }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
