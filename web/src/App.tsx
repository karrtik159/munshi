import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpen, CircleHelp, Landmark, Mic, ReceiptIndianRupee, SendHorizontal, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Bi } from '@/bi'
import { LangContext, initialLang, useT, type Key, type Lang } from '@/i18n'
import { dictate, micSupported, useMunshi } from '@/useMunshi'
import { DraftCard, EntryRow, MonthChart } from '@/parts'
import { Logo, OpenLedger } from '@/brand'
import { Assets } from '@/pages/Assets'
import { Tax } from '@/pages/Tax'
import { Help } from '@/pages/Help'

type Tab = 'home' | 'khata' | 'assets' | 'tax' | 'help'
const TABS: { id: Tab; label: Key; Icon: typeof Mic }[] = [
  { id: 'home', label: 'tabHome', Icon: Mic },
  { id: 'khata', label: 'tabKhata', Icon: BookOpen },
  { id: 'assets', label: 'tabAssets', Icon: Landmark },
  { id: 'tax', label: 'tabTax', Icon: ReceiptIndianRupee },
]

const EXAMPLES: Record<Lang, string[]> = {
  hi: [
    'Aaj LIC ka premium bhara 24 hazaar, aur SBI mein dedh lakh ki FD karayi, 7 percent, teen saal.',
    'Suresh bhai ko 50 hazaar udhaar diye',
    'बच्चों की स्कूल फीस भरी 35 हज़ार',
  ],
  en: [
    'Paid LIC premium of 24 thousand today, and made a 1.5 lakh FD at SBI, 7 percent, three years.',
    'Lent Suresh bhai 50 thousand',
    "Paid the kids' school fees, 35 thousand",
  ],
}

export default function App() {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const setLang = (l: Lang) => {
    localStorage.setItem('munshi.lang', l)
    setLangState(l)
  }
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  return (
    <LangContext.Provider value={{ lang, setLang }}>
      <Shell />
    </LangContext.Provider>
  )
}

function Shell() {
  const { t, flat, lang, setLang } = useT()
  const m = useMunshi()
  const [tab, setTab] = useState<Tab>('home')
  const family = m.profile?.family?.replace(/\s*(परिवार|family)\s*$/i, '')

  const status = (
    // the English sub-line takes the parent's colour, so this reads on the dark rail and on paper alike
    <div className="grid gap-1 text-[0.833rem] leading-snug [&_[lang=en]]:text-current [&_[lang=en]]:opacity-75">
      {m.keys === 'down'
        ? <Bi k="statusDown" />
        : m.keys && <><Bi k={m.keys.sarvam ? 'statusVoiceOn' : 'statusVoiceOff'} /><Bi k={m.keys.claude ? 'statusBrainOn' : 'statusBrainOff'} /></>}
    </div>
  )

  // Shell: warm black around the paper. Desk = a dark rail on the left; phone = a dark top bar and a floating dock.
  return (
    <div className="min-h-screen pb-28 min-[1100px]:grid min-[1100px]:grid-cols-[240px_minmax(0,1fr)] min-[1100px]:pb-0">
      <nav
        aria-label={t('nav')}
        className="fixed inset-x-2 bottom-2 z-10 grid grid-cols-4 gap-1 rounded-[22px] bg-shell p-1.5 shadow-[0_10px_28px_-8px_rgb(27_22_17/0.5)] print:hidden min-[1100px]:sticky min-[1100px]:inset-auto min-[1100px]:top-0 min-[1100px]:flex min-[1100px]:h-screen min-[1100px]:flex-col min-[1100px]:rounded-none min-[1100px]:p-4 min-[1100px]:shadow-none"
      >
        <div className="mb-6 hidden items-center gap-3 px-2 pt-1 min-[1100px]:flex">
          <Logo className="size-10" />
          <strong className="text-[1.444rem] font-bold leading-none text-shell-text">{t('appName')}</strong>
        </div>
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[16px] text-[0.833rem] min-[1100px]:min-h-11 min-[1100px]:flex-row min-[1100px]:justify-start min-[1100px]:gap-3 min-[1100px]:rounded-[10px] min-[1100px]:px-3 ${tab === id ? 'bg-shell-surface font-semibold text-brand min-[1100px]:text-shell-text min-[1100px]:shadow-[inset_3px_0_0_var(--brand)]' : 'text-shell-muted hover:text-shell-text'}`}
          >
            <Icon className="size-5" aria-hidden="true" />
            <Bi k={label} className="items-center text-center leading-tight min-[1100px]:items-start min-[1100px]:text-left" subClassName="text-[0.7rem] text-current opacity-75" />
          </button>
        ))}
        <div className="mt-auto hidden px-2 pb-2 text-shell-muted min-[1100px]:block">{status}</div>
      </nav>

      <div className="min-w-0">
        <header className="flex items-center gap-3 bg-shell px-4 py-3 text-shell-text print:hidden min-[1100px]:border-b min-[1100px]:border-border min-[1100px]:bg-transparent min-[1100px]:px-8 min-[1100px]:text-foreground">
          <Logo className="size-10 min-[1100px]:hidden" />
          <strong className="text-[1.444rem] font-bold leading-none min-[1100px]:hidden">{t('appName')}</strong>
          {/* Phones have no room beside the toggles for the family line; the app name stands alone there. */}
          <div className="min-w-0 flex-1 leading-tight text-shell-muted max-sm:invisible sm:text-lg min-[1100px]:text-muted-foreground">
            {m.profile?.name && (family ? <Bi k="familyScope" vars={{ family }} subClassName="hidden sm:block text-current opacity-80" /> : <Bi k="familyFallback" subClassName="hidden sm:block text-current opacity-80" />)}
            {m.profile?.name && <span className="hidden sm:block">{m.profile.name}</span>}
          </div>
          <button
            aria-label={flat('help')}
            title={flat('help')}
            aria-pressed={tab === 'help'}
            onClick={() => setTab(tab === 'help' ? 'home' : 'help')}
            className={`grid size-11 place-items-center rounded-full ${tab === 'help' ? 'bg-brand text-brand-ink' : 'bg-shell-surface text-shell-text min-[1100px]:bg-secondary min-[1100px]:text-foreground'}`}
          >
            <CircleHelp className="size-6" aria-hidden="true" />
          </button>
          <div role="group" aria-label={t('langLabel')} className="flex rounded-full bg-shell-surface p-1 min-[1100px]:bg-secondary">
            {(['hi', 'en'] as const).map((l) => (
              <button
                key={l}
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`min-h-11 min-w-11 rounded-full px-3 font-semibold ${lang === l ? 'bg-card text-foreground shadow-sm' : 'text-shell-muted min-[1100px]:text-muted-foreground'}`}
              >
                {l === 'hi' ? 'हि' : 'EN'}
              </button>
            ))}
          </div>
        </header>

        <main className="min-w-0 px-4 py-5 min-[1100px]:px-8 min-[1100px]:py-8">
          {tab === 'home' && <Home m={m} goKhata={() => setTab('khata')} />}
          {tab === 'khata' && (
            <section aria-labelledby="h-khata">
              <h1 id="h-khata" className="text-[1.778rem] font-extrabold tracking-tight"><Bi k="khataTitle" /></h1>
              <p className="mb-6 text-muted-foreground">
                {!!m.entries?.length && <Bi k={m.entries.length === 1 ? 'entryOne' : 'entryMany'} vars={{ n: m.entries.length }} />}
              </p>
              <Ledger m={m} limit={Infinity} />
            </section>
          )}
          {tab === 'assets' && <Assets />}
          {tab === 'tax' && <Tax family={m.profile?.family ?? undefined} reload={m.reload} />}
          {tab === 'help' && <Help />}
          <div className="mt-8 text-muted-foreground min-[1100px]:hidden print:hidden">{status}</div>
        </main>
      </div>

      <ProfileDialog m={m} />
    </div>
  )
}

type M = ReturnType<typeof useMunshi>

function Ledger({ m, limit }: { m: M; limit: number }) {
  if (m.entriesError) return <p className="paper p-6"><Bi k="offline" /></p>
  if (m.entries && !m.entries.length) return (
    <div className="grid justify-items-center gap-4 paper p-6 text-center">
      <OpenLedger lines={0} />
      <p><Bi k="emptyKhata" /></p>
    </div>
  )
  return (
    <ul className="overflow-hidden paper">
      {m.entries?.slice(0, limit).map((e) => <EntryRow key={e.id} e={e} />)}
    </ul>
  )
}

function Home({ m, goKhata }: { m: M; goKhata: () => void }) {
  const { t, flat, lang } = useT()
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    m.send(text)
    setText('')
  }
  const today = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
  })
  return (
    <section aria-labelledby="h-home">
      <h1 id="h-home" className="text-[1.778rem] font-extrabold tracking-tight leading-tight"><Bi k="today" /></h1>
      <p className="kicker mb-6 mt-1">{today}</p>

      <div className="grid items-start gap-6 min-[1100px]:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid min-w-0 gap-6">
          {/* The screen's one job: speak. The mic is the biggest thing on it. */}
          <div className="paper p-5 sm:p-8">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8">
              <button
                type="button"
                aria-label={t(m.listening ? 'micStop' : 'micStart')}
                aria-pressed={m.listening}
                onClick={() => { if (!m.toggleMic()) input.current?.focus() }}
                className="relative grid size-28 flex-none place-items-center rounded-full bg-brand text-brand-ink shadow-[0_10px_28px_-10px_var(--brand)] transition-transform hover:bg-brand-deep active:scale-95 sm:size-32"
              >
                {m.listening && <span className="mic-pulse absolute inset-0 rounded-full bg-brand" aria-hidden="true" />}
                {m.listening ? <Square className="relative size-10 fill-current" aria-hidden="true" /> : <Mic className="relative size-12" aria-hidden="true" />}
              </button>
              <div className="min-w-0">
                <p aria-live="polite" lang={m.reply ? 'hi' : undefined} className="max-w-[22em] text-[1.556rem] font-semibold leading-snug sm:text-[1.889rem]">
                  {m.reply ?? <Bi k="greeting" />}
                </p>
                <p className="mt-1 text-lg text-muted-foreground"><Bi k={m.listening ? 'listening' : 'micStart'} /></p>
              </div>
            </div>
            {m.transcript && <p className="mt-5 rounded-[10px] border-l-[3px] border-brand bg-muted px-4 py-3 text-lg">“{m.transcript}”</p>}
            <form onSubmit={submit} aria-label={t('agentLabel')} className="mt-6 flex items-center gap-3">
              <Input
                ref={input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label={t('agentLabel')}
                placeholder={flat('placeholder')}
                autoComplete="off"
                className="h-14 min-w-0 flex-1 rounded-[10px] border-border bg-background px-4 text-lg md:text-lg"
              />
              <Button type="submit" aria-label={t('send')} className="h-auto min-h-14 rounded-[10px] px-5 text-lg">
                <SendHorizontal className="size-5" aria-hidden="true" />
                <Bi k="send" className="hidden items-center text-center sm:flex" subClassName="text-current opacity-85" />
              </Button>
            </form>
          </div>

          {m.drafts.length > 0 && <div className="grid gap-3">{m.drafts.map((d) => <DraftCard key={d.id} d={d} onResolve={m.resolve} />)}</div>}

          <div>
            <h2 className="mb-3 text-xl font-bold"><Bi k="examples" /></h2>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES[lang].map((s) => (
                <button
                  key={s}
                  onClick={() => m.send(s)}
                  className="paper min-h-11 px-4 py-2 text-left text-lg hover:bg-brand-soft active:scale-[.98]"
                >
                  “{s}”
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside className="grid gap-6">
          <section aria-labelledby="h-recent">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="h-recent" className="text-xl font-bold"><Bi k="recent" /></h2>
              <button onClick={goKhata} className="min-h-11 px-1 text-[0.889rem] font-semibold text-signal underline underline-offset-4"><Bi k="fullKhata" inline /></button>
            </div>
            <Ledger m={m} limit={5} />
          </section>
          <MonthChart entries={m.entries ?? []} />
        </aside>
      </div>
    </section>
  )
}

function ProfileDialog({ m }: { m: M }) {
  const { t } = useT()
  const [name, setName] = useState('')
  const [family, setFamily] = useState('')
  const [err, setErr] = useState(false)
  const [mic, setMic] = useState<'name' | 'family' | null>(null)
  const open = !!m.profile && m.profile.name === null

  const stopDictate = useRef<(() => void) | null>(null)
  const fill = (f: 'name' | 'family') => {
    if (stopDictate.current) return stopDictate.current() // second tap stops
    setMic(f)
    stopDictate.current = dictate(f === 'name' ? setName : setFamily, () => { stopDictate.current = null; setMic(null) })
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setErr(true)
    try { await m.saveProfile(name.trim(), family.trim()) } catch { setErr(true) }
  }
  const field = (f: 'name' | 'family', label: Key, value: string, set: (s: string) => void) => (
    <div className="grid gap-1.5">
      <label htmlFor={`p-${f}`} className="font-medium"><Bi k={label} inline /></label>
      <div className="flex gap-2">
        <Input id={`p-${f}`} value={value} onChange={(e) => set(e.target.value)} maxLength={40} autoComplete="off"
          className="h-12 flex-1 rounded-[10px] px-3 text-lg md:text-lg" />
        {micSupported && (
          <Button type="button" variant="secondary" aria-label={t('profileMic')} aria-pressed={mic === f} onClick={() => fill(f)} className="size-12 rounded-[10px]">
            <Mic className="size-5" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  )
  return (
    // First-run only: no close button, no dismiss, no password.
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent showCloseButton={false} className="gap-5 rounded-[14px] p-6 sm:max-w-md">
        <Logo className="size-14" />
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold"><Bi k="profileTitle" /></DialogTitle>
          <DialogDescription className="text-base"><Bi k="profileHint" /></DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {field('name', 'profileName', name, setName)}
          {field('family', 'profileFamily', family, setFamily)}
          {err && <p role="alert" className="text-destructive"><Bi k="profileError" /></p>}
          <Button type="submit" className="h-auto min-h-12 rounded-[10px] text-lg"><Bi k="profileStart" className="items-center text-center" subClassName="text-current opacity-85" /></Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
