# Munshi: design

- **Part 1, HLD (high-level design):** the whole app, split into layers. Each layer adds one thing and ends in something that works.
- **Part 2, LLD (low-level design):** exact functions, rules and tests, **for the next layer only**. A layer's LLD is written when we reach it.

Project plan, deadline, demo script and deck: [PLAN.md](PLAN.md).

---

# Part 1: High-level design

## 1.1 What it does

One household. Papa speaks Hindi or Hinglish. Munshi turns what he says into ledger entries, reads them back in Hindi, and saves them when he says "haan". Later layers add questions, reminders, receipts and a year-end pack for his CA.

## 1.2 Components

```
 Browser (public/)                    Server: one Node container (server/)          Optional cloud
┌─────────────────────────┐  JSON   ┌─────────────────────────────────────────┐
│ app.js: mic, text box,  │ ──────▶ │ index.js       routes                   │
│ reply, draft cards, tabs│ ◀────── │ understand.js  text → intent + drafts   │
│                         │         │ numbers.js ✅  "dedh lakh" → 150000      │
│ Browser speech, hi-IN:  │         │ ledger.js      save / confirm / list    │
│  speech-to-text (Chrome)│         │ replies.js     Hindi reply text         │
│  text-to-speech         │         │ db.js ✅       SQLite file              │
└─────────────────────────┘         │ sarvam.js ✅   speech, when key set     │ ──▶ Sarvam (L4)
                                    │ llm.js         extraction, optional     │ ──▶ LLM (L4, optional)
                                    └─────────────────────────────────────────┘
```

| Component | Job | Layer |
|---|---|---|
| `public/app.js` | Mic and text box in, big reply text and voice out, draft cards with ✓ / ✗, Khata tab | L1, grows each layer |
| `server/understand.js` | Decides what the note is (log, yes, no, question, unclear) and pulls out the entries | L1 (rules), L4 (LLM) |
| `server/numbers.js` ✅ | Amounts, rates and tenures from Hindi words, and rupees back to spoken Hindi | done |
| `server/ledger.js` | Writes drafts, confirms or discards them, lists entries; later creates assets | L1, L2 |
| `server/replies.js` | Every sentence Munshi says, in Hindi | L1, grows each layer |
| `server/answers.js` | Answers questions from the database | L2 |
| `server/tax.js` | Tax-year totals, missing items, reminders, CA pack page | L2, L3 |
| `server/sarvam.js` ✅ | Sarvam speech-to-text and text-to-speech | done, used by UI in L4 |

## 1.3 Rules that hold in every layer

1. **Every key is optional.** With no key: browser speech plus our own rule parser. Judges run it this way.
2. **Money is whole paise.** Amounts, dates and totals are calculated in code, never by an LLM.
3. **Read back before saving.** Nothing becomes `confirmed` without "haan" or a tap on ✓.
4. **Hindi replies in Devanagari.** Every reply has `say`, the words spoken ("डेढ़ लाख"), and cards that show figures ("₹1,50,000").

## 1.4 Data

Tables already exist in `server/db.js`.

| Table | Holds | Used from |
|---|---|---|
| `settings` | `pending` (draft ids waiting for "haan"), name | L1 |
| `entries` | Each money event: kind, amount_paise, institution, person, tax_category, entry_date, details (rate, tenure), status `draft`/`confirmed` | L1 |
| `assets` | FDs, LIC, PPF, loans given, with maturity and next due dates | L2 |
| `documents` | Receipt photos and their category | L3 |

## 1.5 Layers

| Layer | Adds | Done when |
|---|---|---|
| **L1 Say → confirm → see** ✅ | Text box + browser mic, rule parser (several events in one note), Hindi readback, "haan"/"nahi" or ✓/✗, Khata list | The Round 1 sentence works end to end in Chrome |
| **L2 Ask + assets + demo family** | Confirmed FD/LIC/PPF/loan entries create assets (maturity computed); questions: "SBI wali FD kab mature hogi?", "Is saal LIC kitna bhara?", "Hamare paas kya kya hai?"; demo-data button; reminders banner | The demo questions answer correctly on demo data |
| **L3 Receipt + CA pack** | Photo + spoken label → document + draft entry; tax-year summary with missing items; printable CA pack; "Is saal tax ke liye kya kya hai?"; "sab data hata do" wipe | The pack prints with "receipt missing" flags |
| **L4 Better voice + hardening** | Sarvam voice in the UI when the key is set; corrections ("nahi, 25 hazaar tha"); a second "haan" above ₹10 lakh; text box and buttons after 2 failed tries; dates like "kal"; audit fixes (wrong number picked as amount, small trailing numbers, "24k", data folder, "सवा 1 लाख"); optional LLM | Same flows work with and without keys |
| **L5 Ship** | README, fresh-clone Docker test, push repo, video, deck | Submitted before 30 Nov, 11:59 pm |

If time runs short, cut from L4, never from L1 to L3.

---

# Part 2: Low-level design, Layer 1 ("Say it, confirm it, see it")

## 2.1 Scope

**In:** type or say one note → one or more draft cards plus a spoken Hindi readback → "haan" / ✓ saves, "nahi" / ✗ drops → the Khata tab lists saved entries.

**Out (later layers):** questions and assets (L2), receipts (L3), corrections, Sarvam in the UI, dates other than today, hold-to-talk and level bar (L4).

## 2.2 Flow

```
user types or speaks
  └─▶ app.js  POST /api/understand { text }
        server: understand(text)
          log     → ledger.saveDrafts(entries, text) → pending = ids → replies.readback(drafts)
          yes     → ledger.confirm(pending)          → pending = []  → replies.saved(n)
          no      → ledger.discard(pending)          → pending = []  → replies.discarded()
          yes/no with an empty pending list                          → replies.nothingPending()
          unclear →                                                    replies.unclear()
  ◀─ { intent, say, drafts? }
app.js: big text = say, speak(say), one card per draft
card ✓ / ✗ → POST /api/entries/:id/confirm | /discard
Khata tab  → GET /api/entries
```

## 2.3 `server/understand.js` (~130 lines)

```js
export function understand(text)
// → { intent: 'log' | 'yes' | 'no' | 'unclear', entries: Draft[] }
// Draft = { kind, amount /* rupees */, institution, person, tax_category, asset /* 'FD' | 'PPF' | null */, rate, tenure_months }
// asset comes from the KINDS row (FD row → 'FD', PPF row → 'PPF', otherwise null).
// The route, not understand, decides what yes / no means when nothing is pending.
```

Rules, in order:

1. No words → `unclear`.
2. If the note has no amount, the first YES or NO word in it decides: `yes` or `no`.
3. Split into clauses at punctuation and at `aur / और / and / phir / फिर`.
4. For each clause:
   - `kind` and `tax_category`: the first KINDS row whose word appears.
   - `institution`: the first INSTITUTIONS alias.
   - `amount`: the first `findAmounts` value.
   - `rate`: `parseRate`.
   - `tenure_months`: `parseTenureMonths`.
   - `person`: for `loan_given` and `loan_repaid`, the word before `ko / को / ne / ने`; if that word is an honorific (bhai, भाई, ji, जी, saab), take the two words before it, e.g. "Suresh bhai".
5. A clause with no kind, no institution and no amount (like "7 percent, teen saal") merges into the clause before it. A clause with an amount but no kind and no institution also merges into the clause before it, if that clause has a kind or institution but no amount.
6. If no kind matched but the institution is LIC or Star Health, the clause is a life or health premium. If still nothing matched, it is `expense` / `unsure`.
7. Keep clauses that have an amount. If any are left → `log`; none → `unclear`.

Words are matched with the existing `phoneticKey` helpers, so Latin and Devanagari spellings both work.

**KINDS (first match wins, top to bottom):**

| Words (Latin + Devanagari) | kind | tax_category |
|---|---|---|
| wapas, vapas, वापस, lautaye, लौटाए | loan_repaid | none |
| home loan, होम लोन, emi, ईएमआई | expense | home_loan_interest |
| udhaar, udhar, उधार | loan_given | none |
| fd, एफडी, fixed deposit | new_asset (FD) | interest_income |
| ppf, पीपीएफ | investment (PPF) | tax_saving_investment |
| mediclaim, मेडिक्लेम, health insurance, हेल्थ इंश्योरेंस, health policy | insurance_premium | health_insurance |
| lic, एलआईसी, jeevan bima, जीवन बीमा | insurance_premium | life_insurance |
| premium, प्रीमियम, bima, बीमा, policy, पॉलिसी | insurance_premium | unsure |
| fees, fee, फीस, tuition | expense | tuition_fees |
| daan, दान, donation | expense | donation |
| kiraya, किराया, rent | expense | rent |
| salary, सैलरी, tankhwah, तनख्वाह | income | none |
| byaaj, ब्याज, interest | income | interest_income |

**INSTITUTIONS:** SBI, HDFC Bank, ICICI Bank, Bank of Baroda, PNB, Post Office, LIC and Star Health, each with Latin and Devanagari aliases (एसबीआई, स्टेट बैंक, एलआईसी, …).

**YES:** haan, हाँ, हां, ha, ji, जी, sahi, सही, theek, ठीक, ok, yes, bilkul, बिल्कुल
**NO:** nahi, nahin, नहीं, na, ना, no, galat, गलत, cancel

## 2.4 `server/replies.js` (~50 lines, Hindi only)

| Function | Says |
|---|---|
| `readback(drafts)` | "दो चीज़ें मिलीं। LIC प्रीमियम 24 हज़ार, SBI FD डेढ़ लाख, 7 प्रतिशत, 3 साल। सही है?" |
| `saved(n)` | "सेव कर दिया।" |
| `discarded()` | "ठीक है, हटा दिया।" |
| `unclear()` | "आवाज़ साफ़ नहीं आई, एक बार फिर बोलिए।" |
| `nothingPending()` | "अभी सेव करने को कुछ नहीं है।" |
| `label(draft)` | Short card name: "LIC प्रीमियम", "SBI FD", "स्कूल फीस", "सुरेश को उधार". Uses `institution` + `asset` (e.g. "SBI FD") |

Amounts in `say` use `amountWords`; cards use `formatINR`.

## 2.5 `server/ledger.js` (~50 lines)

| Function | Does |
|---|---|
| `saveDrafts(drafts, transcript)` | Deletes older unconfirmed drafts, inserts the new ones (amount in paise, `entry_date` = `todayIST()`), sets `settings.pending` = new ids, returns the rows. Stores `{ asset, rate, tenure_months }` as JSON in `entries.details` |
| `confirm(ids)` | `status = 'confirmed'`, removes them from `pending` |
| `discard(ids)` | Deletes those drafts, removes them from `pending` |
| `list()` | Confirmed entries, newest first, amounts in rupees |

Each function runs in one transaction (`BEGIN … COMMIT`), so a crash never saves half a note.

## 2.6 Routes in `server/index.js`

| Route | Checks | Returns |
|---|---|---|
| `POST /api/understand {text}` | 400 if `text` is not a string or is over 1,000 characters. `yes`/`no` with nothing pending → `say` = `nothingPending()` | `{ intent, say, drafts?: [{ id, label, amount, amountText, tax_category, categoryText }] }` |
| `POST /api/entries/:id/confirm` | 404 if it is not a draft | `{ ok, say }` |
| `POST /api/entries/:id/discard` | 404 if it is not a draft | `{ ok }` |
| `GET /api/entries` | — | `[{ id, label, amount, amountText, entry_date, tax_category, categoryText }]` |

`categoryText` is the Hindi category name from `replies.category(tax_category)`: life_insurance जीवन बीमा · health_insurance हेल्थ इंश्योरेंस · tax_saving_investment टैक्स बचत निवेश · tuition_fees ट्यूशन फीस · donation दान · home_loan_interest होम लोन ब्याज · rent किराया · interest_income ब्याज की आमदनी · unsure कैटेगरी पक्की नहीं · none "" (empty). `amount` is rupees; `amountText` is `formatINR(amount)`.

## 2.7 `public/app.js` (+~80 lines)

- `send(text)`: POST `/api/understand`, then `render(reply)`. The text box submit calls it, with `preventDefault` so the page doesn't reload.
- `render(reply)`: puts `say` in `#reply`, draws one card per draft (label, ₹ amount, category, ✓, ✗), and calls `speak(say)`.
- `speak(text)`: `speechSynthesis` with `lang = 'hi-IN'`, skipped quietly if the browser has none.
- **Mic:** `webkitSpeechRecognition`, `lang = 'hi-IN'`, live words in `#transcript`, and the final text goes to `send()`. Tap to start; the browser stops by itself on silence. If the browser has no speech recognition (Firefox), the text box opens with "इस ब्राउज़र में माइक नहीं चलेगा, लिखिए।"
- **Khata tab:** loads `GET /api/entries` when opened.

## 2.8 Tests (`test/understand.test.js`)

| Input | Expected |
|---|---|
| Round 1 sentence ("Aaj LIC ka premium bhara 24 hazaar, aur SBI mein dedh lakh ki FD karayi, 7 percent, teen saal.") | `log`, 2 entries: LIC insurance_premium ₹24,000 life_insurance · SBI new_asset ₹1,50,000 interest_income, rate 7, tenure 36 |
| "आज एलआईसी का प्रीमियम भरा 24 हज़ार" | `log`, LIC ₹24,000 life_insurance |
| "Suresh ko 50 hazaar udhaar diye" | `log`, loan_given ₹50,000, person Suresh |
| "Suresh bhai ko 50 hazaar udhaar diye" | `log`, loan_given ₹50,000, person "Suresh bhai" |
| "Suresh ne 20 hazaar udhaar wapas kiye" | `log`, loan_repaid ₹20,000, person Suresh |
| "Aaj LIC ka premium bhara, 24 hazaar" | `log`, 1 entry: LIC insurance_premium ₹24,000 life_insurance |
| "home loan ka byaaj 1 lakh bhara" | `log`, expense ₹1,00,000 home_loan_interest |
| "health checkup ka bill 3 hazaar" | `log`, expense ₹3,000, tax_category unsure (not health_insurance) |
| "haan" | `yes` (understand level) |
| "हाँ, सही है ना" | `yes` |
| "हाँ जी, बिल्कुल सही है" | `yes` |
| "nahi" | `no` |
| "na, galat hai" | `no` |
| "", "hmm" | `unclear` |

Route check: "haan" with nothing pending replies `nothingPending()`.

Plus one ledger test on a temporary database: save 2 drafts, confirm them, and `list()` returns 2.

## 2.9 Done when

1. `npm test` passes.
2. In Chrome: type or say the Round 1 sentence → 2 cards and a spoken Hindi readback → "haan" → the Khata tab shows both.
3. `docker compose up --build` still starts with no keys. This also re-checks Docker now that `sarvamai` is installed.

About 350 new lines.
