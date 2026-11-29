import { useCallback, useEffect, useRef, useState } from 'react'

export type Entry = {
  id: number
  label: string
  amount: number
  amountText: string
  tax_category: string
  categoryText: string
  kind?: string
  entry_date?: string
}
type Reply = { intent: 'log' | 'yes' | 'no' | 'unclear'; say: string; drafts?: Entry[]; removed?: number[] }
export type Profile = { name: string | null; family: string | null }

// Munshi's own spoken lines stay Hindi whatever the screen language.
const OFFLINE = 'सर्वर से जुड़ नहीं पाए, फिर कोशिश कीजिए।'
const NO_MIC = 'इस ब्राउज़र में माइक नहीं चलेगा, लिखिए।'
const MIC_FAIL = 'माइक नहीं चला, लिखकर बताइए।'

const post = async (url: string, body?: unknown) => {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(j.error)
  return j
}

function speak(text: string) {
  const ss = window.speechSynthesis
  if (!ss) return
  ss.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'hi-IN'
  u.voice = ss.getVoices().find((v) => v.lang.startsWith('hi')) || null
  ss.speak(u)
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
export const micSupported = !!SR

// One round of hi-IN recognition. Returns a stopper.
function recognise(o: {
  onStart?: () => void
  onLive: (text: string) => void
  onError: (code: string) => void
  onEnd: (finalText: string) => void
}) {
  const r = new SR()
  let finalText = ''
  r.lang = 'hi-IN'
  r.interimResults = true
  r.continuous = false
  r.onstart = () => o.onStart?.()
  r.onresult = (e: any) => {
    let live = ''
    finalText = ''
    for (const res of e.results) {
      live += res[0].transcript
      if (res.isFinal) finalText += res[0].transcript
    }
    o.onLive(live)
  }
  r.onerror = (e: any) => o.onError(e.error)
  r.onend = () => o.onEnd(finalText)
  r.start()
  return () => r.stop()
}

// For the profile dialog: fill one field by speech.
export function dictate(onText: (s: string) => void, onDone: () => void) {
  if (!SR) return onDone(), () => {}
  const cut = (s: string) => onText(s.slice(0, 40)) // profile fields hold 40 characters
  return recognise({ onLive: cut, onError: () => {}, onEnd: (t) => (t && cut(t), onDone()) })
}

export function useMunshi() {
  const [transcript, setTranscript] = useState('')
  const [reply, setReply] = useState<string | null>(null) // null = show the greeting
  const [drafts, setDrafts] = useState<Entry[]>([])
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [entriesError, setEntriesError] = useState(false)
  const [keys, setKeys] = useState<{ sarvam: boolean; claude: boolean } | null | 'down'>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [listening, setListening] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const seq = useRef(0)

  const say = useCallback((text: string) => {
    setReply(text)
    speak(text)
  }, [])

  const loadEntries = useCallback(async () => {
    try {
      const rows = await fetch('/api/entries').then((r) => r.json())
      if (!Array.isArray(rows)) throw new Error()
      setEntries(rows)
      setEntriesError(false)
    } catch {
      setEntriesError(true)
    }
  }, [])

  useEffect(() => {
    fetch('/api/config').then((r) => r.json()).then((c) => setKeys(c.keys)).catch(() => setKeys('down'))
    // Profile stays null (unknown) if this fails: no name shown, no dialog.
    fetch('/api/profile').then((r) => r.json()).then(setProfile).catch(() => {})
    fetch('/api/drafts', { method: 'DELETE' }).catch(() => {}) // drafts from a past visit are gone from screen; a "haan" must not save them
    loadEntries()
  }, [loadEntries])

  const send = useCallback(async (raw: string) => {
    const text = raw.trim()
    if (!text) return
    setTranscript(`“${text}”`)
    const mine = ++seq.current
    try {
      const r: Reply = await post('/api/understand', { text })
      if (mine !== seq.current) return // a newer note is in flight
      setReply(r.say)
      if (r.intent === 'log') setDrafts(r.drafts || [])
      else if (r.intent === 'yes') setDrafts([])
      else if (r.intent === 'no') setDrafts((d) => (r.removed ? d.filter((x) => !r.removed!.includes(x.id)) : []))
      if (r.intent === 'yes') loadEntries()
      speak(r.say)
    } catch {
      if (mine === seq.current) say(OFFLINE)
    }
  }, [loadEntries, say])

  // true when the browser has no speech recognition (caller opens the text box)
  const toggleMic = useCallback(() => {
    if (!SR) {
      setReply(NO_MIC)
      return false
    }
    if (stop.current) {
      stop.current()
      return true
    }
    window.speechSynthesis?.cancel() // don't let Munshi's own voice leak into the mic
    stop.current = recognise({
      onStart: () => setListening(true),
      onLive: setTranscript,
      onError: (code) => {
        if (code === 'not-allowed') say('माइक की अनुमति दीजिए।')
        else if (code === 'no-speech') say('आवाज़ नहीं आई, फिर बोलिए।')
        else say(MIC_FAIL)
      },
      onEnd: (finalText) => {
        stop.current = null
        setListening(false)
        setTranscript('')
        send(finalText)
      },
    })
    return true
  }, [say, send])

  const resolve = useCallback(async (id: number, action: 'confirm' | 'discard') => {
    try {
      const r = await post(`/api/entries/${id}/${action}`)
      setDrafts((d) => d.filter((x) => x.id !== id))
      if (action === 'confirm') {
        say(r.say)
        loadEntries()
      }
      return true
    } catch {
      say(OFFLINE)
      return false
    }
  }, [loadEntries, say])

  const saveProfile = useCallback(async (name: string, family: string) => {
    setProfile(await post('/api/profile', { name, family }))
  }, [])

  return { transcript, reply, drafts, entries, entriesError, keys, profile, listening, send, toggleMic, resolve, saveProfile, reload: loadEntries }
}
