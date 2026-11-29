import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpen, Landmark, Mic, Receipt, SendHorizontal, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LangContext, initialLang, useT, type Key, type Lang } from '@/i18n'
import { dictate, micSupported, useMunshi } from '@/useMunshi'
import { DraftCard, EntryRow, MonthChart } from '@/parts'

type Tab = 'home' | 'khata' | 'assets' | 'tax'
const TABS: { id: Tab; label: Key; Icon: typeof Mic }[] = [
  { id: 'home', label: 'tabHome', Icon: Mic },
  { id: 'khata', label: 'tabKhata', Icon: BookOpen },
  { id: 'assets', label: 'tabAssets', Icon: Landmark },
  { id: 'tax', label: 'tabTax', Icon: Receipt },
]

const EXAMPLES = [
  'Aaj LIC ka premium bhara 24 hazaar, aur SBI mein dedh lakh ki FD karayi, 7 percent, teen saal.',
  'Suresh bhai ko 50 hazaar udhaar diye',
  'बच्चों की स्कूल फीस भरी 35 हज़ार',
]

// The mark: a red cloth bahi-khata tied with its string.
const Mark = () => (
  <svg className="h-8 w-7 flex-none" viewBox="0 0 24 28" aria-hidden="true">
    <rect x="2" y="1" width="20" height="26" rx="2" fill="#b42318" />
    <rect x="2" y="1" width="4" height="26" fill="#8f1b12" />
    <rect x="2" y="17" width="20" height="2.5" fill="#f2f4f7" />
  </svg>
)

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
  const { t, lang, setLang } = useT()
  const m = useMunshi()
  const [tab, setTab] = useState<Tab>('home')
  const family = m.profile?.family?.replace(/\s*(परिवार|family)\s*$/i, '')

  const status = (
    <p className="text-[15px] leading-snug text-muted-foreground">
      {m.keys === 'down'
        ? t('statusDown')
        : m.keys && `${t(m.keys.sarvam ? 'statusVoiceOn' : 'statusVoiceOff')} · ${t(m.keys.claude ? 'statusBrainOn' : 'statusBrainOff')}`}
    </p>
  )

  return (
    <div className="min-h-screen pb-24 min-[1100px]:pb-0">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3 min-[1100px]:px-8">
        <Mark />
        <strong className="text-xl font-medium">{t('appName')}</strong>
        <p className="min-w-0 flex-1 text-[15px] leading-tight text-muted-foreground sm:text-lg">
          {m.profile?.name && family ? t('familyScope', { family }) : m.profile?.name ? t('familyFallback') : ''}
          {m.profile?.name && <span className="hidden sm:inline"> · {m.profile.name}</span>}
        </p>
        <div role="group" aria-label={t('langLabel')} className="flex rounded-[10px] bg-muted p-1">
          {(['hi', 'en'] as const).map((l) => (
            <button
              key={l}
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
              className={`min-h-11 min-w-11 rounded-lg px-3 font-medium ${lang === l ? 'bg-card text-foreground' : 'text-muted-foreground'}`}
            >
              {l === 'hi' ? 'हि' : 'EN'}
            </button>
          ))}
        </div>
      </header>

      <div className="min-[1100px]:grid min-[1100px]:grid-cols-[220px_minmax(0,1fr)]">
        <nav
          aria-label={t('nav')}
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-border bg-card min-[1100px]:static min-[1100px]:flex min-[1100px]:min-h-[calc(100vh-61px)] min-[1100px]:flex-col min-[1100px]:gap-1 min-[1100px]:border-0 min-[1100px]:bg-transparent min-[1100px]:p-3"
        >
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[15px] min-[1100px]:min-h-11 min-[1100px]:flex-row min-[1100px]:justify-start min-[1100px]:gap-3 min-[1100px]:rounded-[10px] min-[1100px]:px-3 ${tab === id ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground'}`}
            >
              <Icon className="size-5" aria-hidden="true" />
              {t(label)}
            </button>
          ))}
          <div className="mt-auto hidden px-3 pb-3 min-[1100px]:block">{status}</div>
        </nav>

        <main className="min-w-0 px-4 py-6 min-[1100px]:px-8 min-[1100px]:py-8">
          {tab === 'home' && <Home m={m} goKhata={() => setTab('khata')} />}
          {tab === 'khata' && (
            <section aria-labelledby="h-khata">
              <h1 id="h-khata" className="text-2xl font-medium">{t('khataTitle')}</h1>
              <p className="mb-6 text-muted-foreground">
                {m.entries?.length ? t(m.entries.length === 1 ? 'entryOne' : 'entryMany', { n: m.entries.length }) : ''}
              </p>
              <Ledger m={m} limit={Infinity} />
            </section>
          )}
          {tab === 'assets' && <Empty id="h-assets" title={t('assetsTitle')} text={t('assetsEmpty')} />}
          {tab === 'tax' && <Empty id="h-tax" title={t('taxTitle')} text={t('taxEmpty')} />}
          <div className="mt-8 min-[1100px]:hidden">{status}</div>
        </main>
      </div>

      <ProfileDialog m={m} />
    </div>
  )
}

const Empty = ({ id, title, text }: { id: string; title: string; text: string }) => (
  <section aria-labelledby={id}>
    <h1 id={id} className="mb-6 text-2xl font-medium">{title}</h1>
    <p className="max-w-xl text-muted-foreground">{text}</p>
  </section>
)

type M = ReturnType<typeof useMunshi>

function Ledger({ m, limit }: { m: M; limit: number }) {
  const { t } = useT()
  if (m.entriesError) return <p className="rounded-2xl border border-border bg-card p-5">{t('offline')}</p>
  if (m.entries && !m.entries.length) return <p className="rounded-2xl border border-border bg-card p-5">{t('emptyKhata')}</p>
  return (
    <ul className="overflow-hidden rounded-2xl border border-border bg-card">
      {m.entries?.slice(0, limit).map((e) => <EntryRow key={e.id} e={e} />)}
    </ul>
  )
}

function Home({ m, goKhata }: { m: M; goKhata: () => void }) {
  const { t, lang } = useT()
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
      <h1 id="h-home" className="text-2xl font-medium">{t('today')}</h1>
      <p className="mb-5 text-muted-foreground">{today}</p>

      <div className="grid items-start gap-8 min-[1100px]:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <form onSubmit={submit} role="search" aria-label={t('agentLabel')} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
            <button
              type="button"
              aria-label={t(m.listening ? 'micStop' : 'micStart')}
              aria-pressed={m.listening}
              onClick={() => { if (!m.toggleMic()) input.current?.focus() }}
              className={`grid size-16 flex-none place-items-center rounded-full text-white ${m.listening ? 'bg-ring outline-8 outline-ring/20' : 'bg-primary'}`}
            >
              {m.listening ? <Square className="size-6 fill-current" aria-hidden="true" /> : <Mic className="size-7" aria-hidden="true" />}
            </button>
            <Input
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label={t('agentLabel')}
              placeholder={m.listening ? t('listening') : t('placeholder')}
              autoComplete="off"
              className="h-14 min-w-0 flex-1 rounded-[10px] bg-card px-4 text-lg md:text-lg"
            />
            <Button type="submit" aria-label={t('send')} className="h-14 rounded-[10px] px-4 text-lg">
              <SendHorizontal className="size-5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('send')}</span>
            </Button>
          </form>

          <div className="mt-6 grid gap-3">
            {m.transcript && <p className="justify-self-end rounded-2xl bg-muted px-4 py-2 text-muted-foreground">{m.transcript}</p>}
            <p aria-live="polite" lang={m.reply ? 'hi' : undefined} className="max-w-[26em] text-[28px] font-medium leading-snug">{m.reply ?? t('greeting')}</p>
            {m.drafts.map((d) => <DraftCard key={d.id} d={d} onResolve={m.resolve} />)}
          </div>

          <div className="mt-8">
            <h2 className="mb-2 font-medium">{t('examples')}</h2>
            <div className="grid gap-2">
              {EXAMPLES.map((s) => (
                <button
                  key={s}
                  onClick={() => m.send(s)}
                  className="min-h-11 rounded-[10px] border border-border bg-card px-4 py-2 text-left hover:border-input"
                >
                  “{s}”
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside className="grid gap-5">
          <section aria-labelledby="h-recent">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 id="h-recent" className="text-xl font-medium">{t('recent')}</h2>
              <button onClick={goKhata} className="min-h-11 px-1 text-[15px] underline underline-offset-4">{t('fullKhata')}</button>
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
      <label htmlFor={`p-${f}`} className="font-medium">{t(label)}</label>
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
      <DialogContent showCloseButton={false} className="gap-5 rounded-2xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-medium">{t('profileTitle')}</DialogTitle>
          <DialogDescription className="text-base">{t('profileHint')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {field('name', 'profileName', name, setName)}
          {field('family', 'profileFamily', family, setFamily)}
          {err && <p role="alert" className="text-destructive">{t('profileError')}</p>}
          <Button type="submit" className="h-12 rounded-[10px] text-lg">{t('profileStart')}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
