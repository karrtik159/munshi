import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, Printer, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useT } from '@/i18n'
import { Bi } from '@/bi'
import { OFFLINE_MSG, api, dmy, inr } from '@/api'
import { S, Tx, type Pair } from './taxStrings'
import { TaxPrint } from './TaxPrint'

export type Row = { id: number; source: string; item: string; item_hi?: string; item_en?: string; who: string; date: string; amount: number; receipt: string }
export type Section = { key: string; title_hi: string; title_en: string; itr: string; old_section: string | null; new_section: string | null; cap: number | null; rows: Row[]; total: number }
export type Sheet = { fy: string; ay: string; act: string; valuation_date: string; sections: Section[]; notes: (string | Pair)[] }
type Preview = { entries: number; assets: number; duplicates: number; added: number }

const AL_ASSETS = ['property', 'deposits', 'shares', 'insurance_policies', 'loans_given', 'cash', 'jewellery', 'art', 'vehicles']
const DED = ['80C', '80D', '24b', '80G']
const GROUPS: { s: Pair; keys: string[] }[] = [
  { s: S.grpA, keys: ['property'] },
  { s: S.grpB, keys: ['deposits', 'shares', 'insurance_policies', 'loans_given', 'cash'] },
  { s: S.grpC, keys: ['jewellery', 'art', 'vehicles'] },
]
export const allowed = (s: Section) => (s.cap != null ? Math.min(s.total, s.cap) : s.total)
export const secPair = (s: Section): Pair => ({ hi: s.title_hi, en: s.title_en })
export const sectionNo = (s: Section) => [s.old_section, s.new_section && `§${s.new_section.replace(/^§/, '')}`].filter(Boolean).join(' · ')
export const rowPair = (r: Row): Pair => ({ hi: r.item_hi ?? r.item, en: r.item_en ?? r.item })
export const notePair = (n: string | Pair): Pair => (typeof n === 'string' ? { hi: n, en: n } : n)
export const find = (ws: Sheet, k: string) => ws.sections.find((x) => x.key === k)

export function Tax({ family, reload }: { family?: string; reload: () => void }) {
  const { t } = useT()
  const [fy, setFy] = useState('2025-26')
  const [drafts, setDrafts] = useState(false)
  const [ws, setWs] = useState<Sheet | null>(null)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [pending, setPending] = useState<{ backup: unknown; p: Preview } | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const load = useCallback(() => {
    setWs(null)
    api<Sheet>(`/api/worksheet?fy=${fy}&drafts=${drafts ? 1 : 0}`).then((r) => { setWs(r); setErr('') }).catch((e) => setErr(e.message))
  }, [fy, drafts])
  useEffect(load, [load])

  const backup = async () => {
    try {
      const r = await fetch('/api/backup')
      if (!r.ok) throw new Error()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(await r.blob())
      a.download = 'munshi-backup.json'
      a.click()
      URL.revokeObjectURL(a.href)
    } catch { setErr(OFFLINE_MSG) }
  }

  const pick = async (f?: File) => {
    if (file.current) file.current.value = ''
    if (!f) return
    setMsg('')
    if (f.size > 5 * 1024 * 1024) return setErr(t('importBig'))
    let parsed: unknown
    try { parsed = JSON.parse(await f.text()) } catch { return setErr(t('importBad')) }
    try {
      setPending({ backup: parsed, p: await api<Preview>('/api/import', 'POST', { backup: parsed, commit: false }) })
      setErr('')
    } catch (e) { setErr((e as Error).message) }
  }

  const commit = async () => {
    if (!pending) return
    try {
      const r = await api<Preview>('/api/import', 'POST', { backup: pending.backup, commit: true })
      setMsg(t('importDone', { n: r.added }))
      setErr('')
      load()
      reload()
    } catch (e) { setErr((e as Error).message) }
    setPending(null)
  }

  const btn = 'h-12 gap-2 rounded-[10px] px-4 text-base'
  const sum = (keys: string[]) => (ws ? keys.reduce((n, k) => n + (find(ws, k)?.total ?? 0), 0) : 0)
  const assetsTotal = sum(AL_ASSETS)
  const liab = sum(['liabilities'])
  const deductions = ws ? DED.reduce((n, k) => { const x = find(ws, k); return n + (x ? allowed(x) : 0) }, 0) : 0

  return (
    <section aria-labelledby="h-tax" className="grid gap-5">
      <div className="grid gap-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h1 id="h-tax" className="text-[1.778rem] font-extrabold tracking-tight"><Bi k="taxTitle" inline /></h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="flex items-center gap-2 font-medium">
              <Bi k="fyLabel" />
              <select value={fy} onChange={(e) => setFy(e.target.value)} className="h-12 rounded-[10px] border border-input bg-background px-3 text-lg">
                <option value="2025-26">{t('fy2526')}</option>
                <option value="2026-27">{t('fy2627')}</option>
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-2 font-medium">
              <input type="checkbox" checked={drafts} onChange={(e) => setDrafts(e.target.checked)} className="size-6 accent-brand" />
              <Bi k="withDrafts" />
            </label>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => window.print()} className={btn}><Printer className="size-5" aria-hidden="true" /><Bi k="printPdf" subClassName="text-primary-foreground/80" /></Button>
          <Button variant="secondary" onClick={backup} className={btn}><Download className="size-5" aria-hidden="true" /><Bi k="backupDl" subClassName="text-secondary-foreground/70" /></Button>
          <Button variant="secondary" onClick={() => file.current?.click()} className={btn}><Upload className="size-5" aria-hidden="true" /><Bi k="importBtn" subClassName="text-secondary-foreground/70" /></Button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        {msg && <p role="status" className="font-medium text-positive">{msg}</p>}
        {err && <p role="alert" className="text-destructive">{err}</p>}
        {!ws && !err && <p className="text-muted-foreground"><Bi k="loading" /></p>}

        {ws && (
          <>
            <dl className="grid grid-cols-2 divide-x divide-border rounded-[16px] border border-border bg-card min-[900px]:grid-cols-4">
              <Kpi label={S.kpiAssets} v={assetsTotal} />
              <Kpi label={S.kpiLiab} v={liab} />
              <Kpi label={S.kpiNet} v={assetsTotal - liab} lead />
              <Kpi label={S.kpiDed} v={deductions} />
            </dl>

            <Panel title={S.balTitle} sub={<Tx s={S.asOn} vars={{ d: dmy(ws.valuation_date) }} inline />}>
              <div className="grid items-start gap-x-10 gap-y-6 min-[900px]:grid-cols-2">
                <div className="grid gap-4">
                  <h3 className="font-semibold"><Tx s={S.assets} /></h3>
                  {GROUPS.map((g) => (
                    <div key={g.s.en} className="grid gap-1">
                      <p className="text-[0.833rem] font-medium text-muted-foreground"><Tx s={g.s} /></p>
                      {g.keys.map((k) => { const s = find(ws, k); return s && <SecLine key={k} s={s} /> })}
                    </div>
                  ))}
                  <Line label={S.totalAssets} v={assetsTotal} strong />
                </div>
                <div className="grid gap-4">
                  <h3 className="font-semibold"><Tx s={S.liabilities} /></h3>
                  <SecLine s={find(ws, 'liabilities')!} />
                  <Line label={S.totalLiab} v={liab} strong />
                </div>
              </div>
              <div className="mt-6 border-t border-foreground pt-3">
                <Line label={S.net} v={assetsTotal - liab} strong big />
              </div>
            </Panel>

            <Panel title={S.dedTitle} sub={ws.act === '2025' ? <Tx s={S.pdfAct} inline /> : undefined}>
              <div className="hidden grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_1rem] gap-3 border-b border-border pb-2 text-[0.833rem] text-muted-foreground md:grid">
                <span><Tx s={S.colSection} /></span>
                {[S.claimed, S.limit, S.allowed].map((c) => <span key={c.en} className="text-right"><Tx s={c} className="items-end" /></span>)}
                <span />
              </div>
              {DED.map((k) => { const x = find(ws, k); return x && <DedRow key={k} s={x} /> })}
            </Panel>

            <div className="grid items-start gap-5 min-[900px]:grid-cols-2">
              <Panel title={S.otherInc}><SecBody s={find(ws, 'other_income')!} /></Panel>
              <Panel title={S.rentT}><SecBody s={find(ws, 'rent')!} /></Panel>
            </div>

            <div className="grid gap-2 text-[0.833rem] text-muted-foreground">
              <h2 className="font-semibold text-foreground"><Tx s={S.notesT} /></h2>
              <ul className="list-disc space-y-1.5 pl-5">
                {ws.notes.map((n, i) => <li key={i}><Tx s={notePair(n)} inline /></li>)}
              </ul>
              <p className="mt-1"><Bi k="disclaimer" inline /></p>
            </div>
          </>
        )}
      </div>

      {ws && <TaxPrint ws={ws} family={family} />}

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent className="gap-5 rounded-[14px] p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold">{t('importTitle')}</DialogTitle>
            <DialogDescription className="text-base">
              {pending && t('importPreview', { e: pending.p.entries, a: pending.p.assets, d: pending.p.duplicates })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            <Button onClick={commit} className="h-12 rounded-[10px] px-5 text-lg">{t('importGo')}</Button>
            <Button variant="secondary" onClick={() => setPending(null)} className="h-12 rounded-[10px] px-5 text-lg">{t('cancel')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}

const Amt = ({ v, className = '' }: { v: number; className?: string }) => <span className={`whitespace-nowrap text-right tabular-nums ${className}`}>{inr(v)}</span>

function Kpi({ label, v, lead }: { label: Pair; v: number; lead?: boolean }) {
  return (
    <div className="grid content-start gap-1 border-border px-4 py-4 max-[899px]:[&:nth-child(n+3)]:border-t">
      <dt className="text-[0.833rem] text-muted-foreground"><Tx s={label} /></dt>
      <dd className={`tabular-nums ${lead ? 'text-[1.6rem] font-semibold leading-tight min-[900px]:text-[2rem]' : 'text-[1.5rem] leading-tight'}`}>{inr(v)}</dd>
    </div>
  )
}

function Panel({ title, sub, children }: { title: Pair; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-[16px] border border-border bg-card p-4 min-[900px]:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-xl font-semibold"><Tx s={title} /></h2>
        {sub && <span className="text-[0.833rem] text-muted-foreground">{sub}</span>}
      </div>
      {children}
    </section>
  )
}

function Line({ label, v, strong, big }: { label: Pair; v: number; strong?: boolean; big?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? 'font-semibold' : ''} ${big ? 'text-xl' : ''}`}>
      <Tx s={label} /><Amt v={v} />
    </div>
  )
}

const summaryCls = 'flex min-h-11 cursor-pointer list-none items-center gap-2 py-1 [&::-webkit-details-marker]:hidden'
const chev = <ChevronDown className="size-4 flex-none text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />

/** One balance-sheet line: label + total, opening to its rows. Empty = one quiet dash line. */
function SecLine({ s }: { s: Section }) {
  if (s.rows.length === 0) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-border text-muted-foreground">
        <Tx s={secPair(s)} /><span>—</span>
      </div>
    )
  }
  return (
    <details className="group border-b border-border">
      <summary className={summaryCls}>
        {chev}
        <span className="min-w-0 flex-1"><Tx s={secPair(s)} /></span>
        <Amt v={s.total} className="font-semibold" />
      </summary>
      <Rows rows={s.rows} />
    </details>
  )
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="mb-2 ml-6 grid gap-2 text-[0.9rem]">
      {rows.map((r) => (
        <li key={`${r.source}${r.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3">
          <span className="min-w-0"><Tx s={rowPair(r)} /></span>
          <Amt v={r.amount} />
          <span className="text-[0.833rem] text-muted-foreground">{[r.who, dmy(r.date)].filter(Boolean).join(' · ')}</span>
        </li>
      ))}
    </ul>
  )
}

function SecBody({ s }: { s: Section }) {
  if (s.rows.length === 0) return <div className="flex min-h-11 items-center justify-between gap-3 text-muted-foreground"><Tx s={secPair(s)} /><span>—</span></div>
  return (
    <details open className="group">
      <summary className={summaryCls}>
        {chev}
        <span className="min-w-0 flex-1"><Tx s={secPair(s)} /></span>
        <Amt v={s.total} className="font-semibold" />
      </summary>
      <Rows rows={s.rows} />
    </details>
  )
}

function DedRow({ s }: { s: Section }) {
  const over = s.cap != null && s.total > s.cap
  const pct = s.cap ? Math.min(100, (s.total / s.cap) * 100) : 0
  const fig = (label: Pair, v: React.ReactNode) => (
    <span className="grid text-right tabular-nums"><span className="text-[0.75rem] text-muted-foreground md:hidden"><Tx s={label} className="items-end" /></span>{v}</span>
  )
  return (
    <details className="group border-b border-border last:border-b-0">
      <summary className="grid min-h-11 cursor-pointer list-none grid-cols-3 items-start gap-x-3 gap-y-2 py-3 md:grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_1rem] [&::-webkit-details-marker]:hidden">
        <span className="col-span-3 min-w-0 md:col-span-1">
          <Tx s={secPair(s)} />
          {sectionNo(s) && <span className="block text-[0.833rem] text-muted-foreground">{sectionNo(s)}</span>}
        </span>
        {fig(S.claimed, inr(s.total))}
        {fig(S.limit, s.cap != null ? inr(s.cap) : <span className="text-muted-foreground">—</span>)}
        {fig(S.allowed, <span className="font-semibold">{inr(allowed(s))}</span>)}
        <ChevronDown className="mt-1 hidden size-4 text-muted-foreground transition-transform group-open:rotate-180 md:block" aria-hidden="true" />
        {s.cap != null && (
          <span className="col-span-3 h-2 overflow-hidden rounded-full bg-muted md:col-span-5" role="presentation">
            <span className="block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
          </span>
        )}
        {over && <span role="note" className="col-span-3 text-[0.833rem] font-medium text-destructive md:col-span-5">↑ <Tx s={S.overBy} vars={{ x: inr(s.total - s.cap!) }} inline /></span>}
      </summary>
      {s.rows.length > 0 ? <Rows rows={s.rows} /> : <p className="mb-2 ml-6 text-muted-foreground">—</p>}
    </details>
  )
}
