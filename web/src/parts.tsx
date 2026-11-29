import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { catKey, tone } from '@/categories'
import { useT, type Key } from '@/i18n'
import type { Entry } from '@/useMunshi'

// tax_category values the server names (replies.js CATEGORY); each is also an i18n key.
const TAX_CATS = ['life_insurance', 'health_insurance', 'tax_saving_investment', 'tuition_fees', 'donation', 'home_loan_interest', 'rent', 'interest_income', 'unsure']

export function useCatLabel() {
  const { t } = useT()
  return (e: Entry) => (catKey(e) === 'loans' ? t('catLoans') : TAX_CATS.includes(e.tax_category) ? t(e.tax_category as Key) : '')
}

export function CatBadge({ e }: { e: Entry }) {
  const label = useCatLabel()(e)
  if (!label) return null
  const c = tone(e)
  return (
    <Badge className="h-auto px-2.5 py-0.5 text-[15px] font-medium" style={{ background: c.bg, color: c.ink }}>
      {label}
    </Badge>
  )
}

export const Amount = ({ children, className = '' }: { children: string; className?: string }) => (
  <span className={`whitespace-nowrap text-right font-bold tabular-nums ${className}`}>{children}</span>
)

export function EntryRow({ e }: { e: Entry }) {
  const { lang } = useT()
  const date = e.entry_date
    ? new Date(`${e.entry_date}T00:00:00`)
        .toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        .replaceAll(' ', ' ') // a date never breaks across lines
    : ''
  return (
    <li className="flex items-start justify-between gap-4 border-b border-border px-5 py-3 last:border-b-0">
      <div className="grid min-w-0 gap-1">
        <span className="text-xl font-medium leading-snug" lang="hi">{e.label}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted-foreground">
          <CatBadge e={e} />
          {date}
        </span>
      </div>
      <Amount className="pt-0.5 text-xl">{e.amountText}</Amount>
    </li>
  )
}

export function DraftCard({ d, onResolve }: { d: Entry; onResolve: (id: number, a: 'confirm' | 'discard') => Promise<boolean> }) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  const go = (a: 'confirm' | 'discard') => async () => {
    setBusy(true)
    if (!(await onResolve(d.id, a))) setBusy(false)
  }
  return (
    <div className="grid gap-x-4 gap-y-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="grid min-w-0 content-start gap-2">
        <span className="text-xl font-medium leading-snug" lang="hi">{d.label}</span>
        <span><CatBadge e={d} /></span>
      </div>
      <Amount className="text-[32px] leading-tight sm:self-center">{d.amountText}</Amount>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button disabled={busy} onClick={go('confirm')} className="h-12 rounded-[10px] px-5 text-lg">{t('save')}</Button>
        <Button disabled={busy} variant="secondary" onClick={go('discard')} className="h-12 rounded-[10px] px-5 text-lg">{t('discard')}</Button>
      </div>
    </div>
  )
}

const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }) // as server formatINR
const money = (paise: number) => INR.format(Math.round(paise / 100))

// This month's totals by category, one horizontal bar each. Month is the IST calendar month.
export function MonthChart({ entries }: { entries: Entry[] }) {
  const { t } = useT()
  const label = useCatLabel()
  const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7)
  const sums = new Map<string, { name: string; mid: string; total: number }>()
  for (const e of entries) {
    if (!e.entry_date?.startsWith(month)) continue
    const k = catKey(e)
    const s = sums.get(k) ?? { name: label(e) || t('catOther'), mid: tone(e).mid, total: 0 }
    s.total += Math.round(e.amount * 100)
    sums.set(k, s)
  }
  const rows = [...sums.values()].sort((a, b) => b.total - a.total)
  const max = rows[0]?.total || 1
  return (
    <section aria-labelledby="h-month" className="rounded-2xl border border-border bg-card p-5">
      <h2 id="h-month" className="mb-3 text-xl font-medium">{t('thisMonth')}</h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t('thisMonthEmpty')}</p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="flex justify-between gap-3 text-[15px]">
                <span>{r.name}</span>
                <span className="font-medium tabular-nums">{money(r.total)}</span>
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
