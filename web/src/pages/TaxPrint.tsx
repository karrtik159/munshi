import { Fragment, useContext } from 'react'
import { Bi } from '@/bi'
import { LangContext } from '@/i18n'
import { dmy, inr } from '@/api'
import { S, Tx, type Pair } from './taxStrings'
import { allowed, find, notePair, rowPair, secPair, sectionNo, type Row, type Section, type Sheet } from './Tax'

// Official Schedule AL row order. Hidden on screen; shown by the print rules in index.css.
const AL: { head: Pair; items: { label: Pair; key: string }[] }[] = [
  { head: S.alA, items: [{ label: S.alA, key: 'property' }] },
  { head: S.alB, items: [
    { label: S.alDeposits, key: 'deposits' }, { label: S.alShares, key: 'shares' }, { label: S.alInsurance, key: 'insurance_policies' },
    { label: S.alLoans, key: 'loans_given' }, { label: S.alCash, key: 'cash' }, { label: S.alJewel, key: 'jewellery' },
    { label: S.alArt, key: 'art' }, { label: S.alVehicle, key: 'vehicles' },
  ] },
  { head: S.alC, items: [{ label: S.alC, key: 'liabilities' }] },
]
const ASSET_KEYS = ['property', 'deposits', 'shares', 'insurance_policies', 'loans_given', 'cash', 'jewellery', 'art', 'vehicles']
const DED = ['80C', '80D', '24b', '80G']

const N = ({ v }: { v: number }) => <td className="num">{inr(v)}</td>
const Foot = () => <p className="pfoot"><Tx s={S.pdfNotAdvice} inline /></p>
const Th = ({ s, num }: { s: Pair; num?: boolean }) => <th className={num ? 'num' : ''}><Tx s={s} className={num ? 'items-end' : ''} /></th>
const who = (r: Row) => [r.who, dmy(r.date)].filter(Boolean).join(' · ')

export function TaxPrint({ ws, family }: { ws: Sheet; family?: string }) {
  const sum = (keys: string[]) => keys.reduce((n, k) => n + (find(ws, k)?.total ?? 0), 0)
  const assets = sum(ASSET_KEYS), liab = sum(['liabilities'])
  const newAct = ws.act === '2025'
  const today = new Date().toISOString().slice(0, 10)
  const all: Section[] = ws.sections.filter((s) => s.rows.length > 0)

  const ctx = useContext(LangContext)
  return (
    // The CA worksheet always prints in English, whatever language the screen is in.
    <LangContext.Provider value={{ ...ctx, lang: 'en' }}>
    <div className="pdoc hidden print:block">
      <header className="phead">
        <h1><Bi k="wsTitle" inline /></h1>
        <dl>
          {family && <><dt><Tx s={S.pdfFamily} inline /></dt><dd>{family}</dd></>}
          <dt><Tx s={newAct ? S.pdfTaxYear : S.pdfFy} inline /></dt>
          <dd>{newAct ? ws.fy : `FY ${ws.fy}`}{!newAct && <> · <Tx s={S.pdfAy} inline /> {ws.ay}</>}{newAct && <> · <Tx s={S.pdfAct} inline /></>}</dd>
          <dt><Bi k="valDate" inline /></dt><dd>{dmy(ws.valuation_date)}</dd>
          <dt><Tx s={S.pdfGen} inline /></dt><dd>{dmy(today)}</dd>
        </dl>
        <p className="pnote"><Tx s={S.pdfNeed} inline /></p>
      </header>

      <section>
        <h2><Tx s={S.partA} /></h2>
        <table>
          <thead><tr><Th s={S.colDesc} /><Th s={S.colWho} /><Th s={S.colRowAmt} num /><Th s={S.colRowTotal} num /></tr></thead>
          <tbody>
            {AL.map((g) => (
              <Fragment key={g.head.en}>
                {g.head === S.alC && <tr className="tot"><td colSpan={3}><Tx s={S.totalAssets} /></td><N v={assets} /></tr>}
                {g.items.length > 1 && <tr className="grp"><td colSpan={4}><Tx s={g.head} /></td></tr>}
                {g.items.map(({ label, key }) => {
                  const s = find(ws, key)
                  if (!s) return null
                  return (
                    <Fragment key={key}>
                      <tr className="sec"><td colSpan={3}><Tx s={label} /></td>{s.rows.length ? <N v={s.total} /> : <td className="num">—</td>}</tr>
                      {s.rows.map((r) => (
                        <tr key={`${r.source}${r.id}`} className="sub"><td><Tx s={rowPair(r)} /></td><td>{who(r)}</td><N v={r.amount} /><td /></tr>
                      ))}
                    </Fragment>
                  )
                })}
              </Fragment>
            ))}
            <tr className="tot"><td colSpan={3}><Tx s={S.totalLiab} /></td><N v={liab} /></tr>
            <tr className="tot"><td colSpan={3}><Tx s={S.alNet} /></td><N v={assets - liab} /></tr>
          </tbody>
        </table>
        <Foot />
      </section>

      <section>
        <h2><Tx s={S.partB} /></h2>
        <table>
          <thead><tr><Th s={S.colSection} /><Th s={S.colParticulars} /><Th s={S.claimed} num /><Th s={S.limit} num /><Th s={S.allowed} num /></tr></thead>
          <tbody>
            {DED.map((k) => {
              const s = find(ws, k)
              if (!s) return null
              return (
                <Fragment key={k}>
                  <tr className="sec">
                    <td className="nw">{sectionNo(s)}</td><td><Tx s={secPair(s)} /></td><N v={s.total} />
                    <td className="num">{s.cap != null ? inr(s.cap) : '—'}</td><N v={allowed(s)} />
                  </tr>
                  {s.rows.map((r) => <tr key={`${r.source}${r.id}`} className="sub"><td /><td><Tx s={rowPair(r)} /> <span className="mut">{who(r)}</span></td><N v={r.amount} /><td /><td /></tr>)}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        <ul className="pnotes">{ws.notes.map((n, i) => <li key={i}><Tx s={notePair(n)} inline /></li>)}</ul>
        <Foot />
      </section>

      <section>
        <h2><Tx s={S.partC} /></h2>
        <table>
          <thead><tr><Th s={S.colParticulars} /><Th s={S.colWho} /><Th s={S.colAmt} num /></tr></thead>
          <tbody>
            {['other_income', 'rent'].map((k) => {
              const s = find(ws, k)
              if (!s) return null
              return (
                <Fragment key={k}>
                  <tr className="sec"><td colSpan={2}><Tx s={secPair(s)} /></td>{s.rows.length ? <N v={s.total} /> : <td className="num">—</td>}</tr>
                  {s.rows.map((r) => <tr key={`${r.source}${r.id}`} className="sub"><td><Tx s={rowPair(r)} /></td><td>{who(r)}</td><N v={r.amount} /></tr>)}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        <Foot />
      </section>

      <section className="pbreak">
        <h2><Tx s={S.partD} /></h2>
        <table>
          <thead><tr><Th s={S.colDate} /><Th s={S.colItem} /><Th s={S.colWho} /><Th s={S.colSec} /><Th s={S.colAmt} num /><th className="rc"><Tx s={S.colReceipt} /></th></tr></thead>
          <tbody>
            {all.flatMap((s) => s.rows.map((r) => (
              <tr key={`${s.key}${r.source}${r.id}`}>
                <td className="nw">{dmy(r.date)}</td><td><Tx s={rowPair(r)} /></td><td>{r.who}</td>
                <td><Tx s={secPair(s)} />{sectionNo(s) && <span className="mut"> {sectionNo(s)}</span>}</td><N v={r.amount} /><td className="rc"><span className="box" /></td>
              </tr>
            )))}
          </tbody>
        </table>
        <Foot />
      </section>
    </div>
    </LangContext.Provider>
  )
}
