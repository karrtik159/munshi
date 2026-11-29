import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Bi } from '@/bi'
import { useT, type Key } from '@/i18n'
import { api, dmy, inr } from '@/api'
import { Amount } from '@/parts'

const KINDS = ['property', 'jewellery', 'vehicle', 'cash', 'shares', 'deposit', 'insurance', 'art', 'loan_given', 'liability'] as const
type Asset = { id: number; kind: string; description: string; cost: number; date: string }

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const field = 'h-12 rounded-[10px] px-3 text-lg md:text-lg'

export function Assets() {
  const [list, setList] = useState<Asset[] | null>(null)
  const [loadErr, setLoadErr] = useState('')
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const load = useCallback(() => {
    api<Asset[]>('/api/assets').then((r) => { setList(r); setLoadErr('') }).catch((e) => setLoadErr(e.message))
  }, [])
  useEffect(load, [load])

  const remove = async (id: number) => {
    try { await api(`/api/assets/${id}`, 'DELETE'); setConfirmId(null); load() } catch (e) { setLoadErr((e as Error).message) }
  }

  return (
    <section aria-labelledby="h-assets" className="grid gap-6">
      <h1 id="h-assets" className="text-[1.556rem] font-semibold"><Bi k="assetsTitle" /></h1>
      {loadErr && <p role="alert" className="rounded-[20px] bg-card p-6 text-destructive">{loadErr}</p>}
      {list && !list.length && <p className="rounded-[20px] bg-card p-6"><Bi k="noAssets" /></p>}
      {!!list?.length && (
        <ul className="overflow-hidden rounded-[20px] bg-card">
          {list.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 last:border-b-0">
              <div className="grid min-w-0 gap-1">
                <span className="text-xl font-medium leading-snug">{a.description}</span>
                <span className="text-[0.833rem] text-muted-foreground"><Bi k={`kind_${a.kind}` as Key} inline /> · {dmy(a.date)}</span>
                {confirmId === a.id ? (
                  <span className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-medium"><Bi k="sure" inline /></span>
                    <Button onClick={() => remove(a.id)} className="h-auto min-h-11 rounded-[10px] bg-destructive px-4 text-white hover:bg-destructive/85"><Bi k="yesDel" className="items-center text-center" subClassName="text-current opacity-85" /></Button>
                    <Button variant="secondary" onClick={() => setConfirmId(null)} className="h-auto min-h-11 rounded-[10px] px-4"><Bi k="no" className="items-center text-center" subClassName="text-current opacity-85" /></Button>
                  </span>
                ) : (
                  <button onClick={() => setConfirmId(a.id)} className="min-h-11 w-fit text-left text-[0.889rem] text-destructive underline underline-offset-4"><Bi k="del" inline /></button>
                )}
              </div>
              <Amount className="pt-0.5 text-[1.222rem]">{inr(a.cost)}</Amount>
            </li>
          ))}
        </ul>
      )}
      <AssetForm onSaved={load} />
    </section>
  )
}

const BLANK = { kind: 'property', description: '', cost: '', date: '', address: '', pincode: '', institution: '', person: '' }

function AssetForm({ onSaved }: { onSaved: () => void }) {
  const { flat } = useT()
  const [f, setF] = useState(BLANK)
  const [err, setErr] = useState<{ key?: Key; text?: string } | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const prop = f.kind === 'property'
    const bad: Key | '' =
      !f.description.trim() ? 'errDesc'
      : !/^\d+$/.test(f.cost) ? 'errCost'
      : !f.date || f.date > today() ? 'errDate'
      : prop && f.pincode && !/^[1-9]\d{5}$/.test(f.pincode) ? 'errPin'
      : ''
    if (bad) return setErr({ key: bad })
    setErr(null)
    const body: Record<string, unknown> = { kind: f.kind, description: f.description.trim(), cost: Number(f.cost), date: f.date }
    if (prop) { body.address = f.address.trim(); body.pincode = f.pincode }
    if (f.institution.trim()) body.institution = f.institution.trim()
    if (f.person.trim()) body.person = f.person.trim()
    try {
      await api('/api/assets', 'POST', body)
      setF({ ...BLANK, kind: f.kind })
      onSaved()
    } catch (x) { setErr({ text: (x as Error).message }) }
  }

  const row = (k: keyof typeof f, label: Key, extra: Record<string, unknown> = {}) => (
    <div className="grid gap-1.5">
      <label htmlFor={`a-${k}`} className="font-medium"><Bi k={label} inline /></label>
      <Input id={`a-${k}`} value={f[k]} onChange={set(k)} autoComplete="off" className={field} {...extra} />
    </div>
  )
  return (
    <form onSubmit={submit} aria-labelledby="h-add" className="grid gap-4 rounded-[20px] bg-card p-5 sm:p-6">
      <h2 id="h-add" className="text-xl font-semibold"><Bi k="addAsset" /></h2>
      <p className="text-muted-foreground"><Bi k="assetHint" /></p>
      <div className="grid gap-1.5">
        <label htmlFor="a-kind" className="font-medium"><Bi k="fKind" inline /></label>
        <select id="a-kind" value={f.kind} onChange={set('kind')} className={`${field} border border-input bg-background`}>
          {KINDS.map((k) => <option key={k} value={k}>{flat(`kind_${k}` as Key)}</option>)}
        </select>
      </div>
      {row('description', 'fDesc')}
      {row('cost', 'fCost', { inputMode: 'numeric' })}
      {row('date', 'fDate', { type: 'date', max: today() })}
      {f.kind === 'property' && <>{row('address', 'fAddress')}{row('pincode', 'fPin', { inputMode: 'numeric', maxLength: 6 })}</>}
      {row('institution', 'fInst')}
      {row('person', 'fPerson')}
      {err && <p role="alert" className="text-destructive">{err.key ? <Bi k={err.key} /> : err.text}</p>}
      <Button type="submit" className="h-auto min-h-12 rounded-[10px] text-lg"><Bi k="saveAsset" className="items-center text-center" subClassName="text-current opacity-85" /></Button>
    </form>
  )
}
