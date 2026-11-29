# Munshi: Round 2 build plan

Deadline: **30 Nov, 11:59 pm**, one submission only. This file covers what we hand in and why. **How it is built, layer by layer, is in [DESIGN.md](DESIGN.md).**

---

## 1. What we must hand in, and how we meet it

| Requirement | How Munshi meets it | Status |
|---|---|---|
| Public GitHub repo | `munshi/` becomes the repo root, `karrtik159/munshi` | not created |
| `docker-compose.yml`, one command | `docker compose up --build` → one Node container | skeleton ✅ |
| Port opens the app, not a default page | `ports: - "3000:3000"`; Express serves `public/` at `/` | skeleton ✅ |
| Starts with **no secret keys** | Every key is optional. With no key: browser speech-to-text and text-to-speech, plus our own Hinglish parser | skeleton ✅ |
| `.env.example`, starts without `.env` | Compose uses `${KEY:-}` defaults, so a missing `.env` is fine | ✅ |
| ~300+ lines of our own code | ~800 so far (including tests), ~1,500 when done | ✅ |
| Demo video ≤ 3 min (YouTube) | Script in section 4 | — |
| Pitch deck PDF, **text not pictures** | Outline in section 5 | — |
| Live link (optional, small bonus) | Only if time is left (section 6) | — |

---

## 2. Scope

**Built for Round 2** (each one can be shown in the demo; the layer that builds it is in brackets):

1. **Say it → entries → read back → "haan"** (L1). One voice note can hold several events. Amounts are read back the Indian way ("dedh lakh"), then saved on "haan" or a tap on ✓.
2. **Ask** (L2). "SBI wali FD kab mature hogi?", "Is saal LIC kitna bhara?". Code computes every answer from the database.
3. **Reminders banner** (L2). Shows premium due dates, FD maturity, 15 March and 31 July, computed from the assets.
4. **Demo family** (L2). One tap loads Rameshbhai's FDs, LIC, PPF and a loan to Suresh, so judges see a full app immediately.
5. **Receipt** (L3). Take a photo and say or tap what it is ("mediclaim"). It is filed under that category. With an LLM key (L4) it also reads the amount from the photo.
6. **CA pack** (L3). Totals by plain category, receipts attached, and missing items flagged. It is a printable page; the browser's "Save as PDF" makes the PDF.

**Language: Hindi and Hinglish only.** He can speak Hindi, Hinglish or English bank names ("SBI", "FD"). Munshi always replies in Hindi, in Devanagari.

**Skipped for now, saved for the finale pitch:** Gujarati and English replies, phone OTP login (single household for now), Supabase, WhatsApp/Twilio reminders, family sharing link, local/cloud vault switch, vector search, offline audio queue, AIS reconciliation, "two SBI FDs, which one?" follow-up question, native Android app.

---

## 3. Vendor choices

Judges run with **no keys**, so the LLM and Sarvam only matter for the demo video and the deck.

### LLM (your pick)

A voice note is about 1,000 tokens in and 300 out.

| Option | Price per 1M tokens, in / out | Per voice note | Reads receipt photos | Notes |
|---|---|---|---|---|
| **Claude Haiku 5.5** (recommended) | $0.10 / $0.50 | ~$0.0003 | Yes | Strict JSON schema output |
| DeepSeek V4.1 Flash | $0.30 / $1.20 peak, half off-peak (third-party price lists, which conflict) | ~$0.0007 | Not confirmed | OpenAI-style API; receipts would fall back to the spoken label |
| No LLM | Free | 0 | No | The built-in parser, which is what judges run anyway |

### Speech (Hindi)

| Option | Cost | Use |
|---|---|---|
| Chrome Web Speech `hi-IN` | Free, no key | Default, what judges run (L1) |
| Sarvam `saaras:v4` + `bulbul:v4-flash` ✅ | About ₹30 per hour of speech-to-text. Signup gives free credits: ₹100 in Sarvam's docs, ₹1,000 on some listings | Demo video; handles Hinglish better (UI in L4) |
| Bhashini (Government of India, Dhruva API) | Listed as free for non-commercial use | Keys need manual approval, which is too slow for 30 Nov. Deck fallback |
| Vaani / SraVaani (IISc, ARTPARK, Google) | Free, open (~430M-parameter speech recognition model) | A dataset plus a model you host yourself, with no hosted API. Deck fallback |

---

## 4. Demo video (≤ 3 min)

1. **0:00 Hook.** "Every Indian family has a Papa who does the accounts in March."
2. **0:15 Say it.** "Aaj LIC ka premium bhara 24 hazaar, aur SBI mein dedh lakh ki FD karayi, 7 percent, teen saal." → 2 cards → spoken readback → "haan".
3. **0:50 Correct it.** "Nahi, premium 25 hazaar tha" → only that field changes and is read back. *(Needs L4; cut this beat if L4 slips.)*
4. **1:10 Receipt.** Photo + "ye mediclaim ki receipt hai" → filed under health insurance.
5. **1:35 Ask.** "SBI wali FD kab mature hogi?" · "Is saal LIC kitna bhara?"
6. **2:05 Year-end.** "Is saal tax ke liye kya kya hai?" → spoken summary → CA pack with "School fees receipt missing".
7. **2:35 Trust.** Works with no keys; amounts done in code, not AI; "sab data hata do".
8. **2:50 Close** with the one-liner.

---

## 5. Pitch deck (PDF, written as text)

1. **Problem.** One person, usually Papa, keeps the family's FDs, LIC, PPF, insurance, loans and tax in his head and a plastic folder. Nothing is written down during the year. In March and July he hunts for receipts, misses deductions and forgets FD interest. Often only he knows what the family owns.
2. **Solution.** Munshi: an accountant you talk to. Say it in Hindi or Hinglish (Gujarati next); it reads back and saves. Ask anything, get reminders, get a CA pack at year end. It talks back, so reading English is not needed.
3. **Who it is for and how many.** Household heads aged 45–65 who send WhatsApp voice notes. 8.67 crore people filed an ITR in FY 2025-26 (Ministry of Finance, Lok Sabha reply, 10 Aug 2026). 1% of them is about 8.6 lakh families. *(Re-check this figure before submitting.)*
4. **What it depends on and what if it gets costly or stops.**
   - Sarvam (speech in and out), about ₹30 per hour of speech-to-text. If it gets costly or stops: the browser's built-in speech (already in the prototype), Bhashini (Government of India's free APIs), or SraVaani, the open Hindi-capable model from IISc and ARTPARK's Project Vaani, hosted ourselves.
   - The LLM (extraction and receipts) costs well under ₹1 per voice note. If it stops: our own rule parser, already in the prototype. Several vendors can be swapped in (Claude Haiku, DeepSeek, open models).
   - Amounts, totals and tax years are our code, so no vendor can make a money error.
   - Hosting: one small container. *(Re-check Sarvam's pricing page before submitting.)*
5. **Launch plan.** Pilot with 100 families in the Hindi belt (Gujarat next, with Gujarati). Reach them through CAs (each CA serves many families and gains a tidy pack), LIC agents, housing-society WhatsApp groups, and children setting it up for parents. Grow through the CA pack, which the CA sees, and family sharing (finale).
6. **Trust.** No bank logins, only the last 4 digits of PAN and accounts stored, read-back before saving, delete by voice, "CA se confirm kar lijiye".
7. **Pilot targets** (from Round 1): 70% still logging 4+ entries a month after 3 months; 90% correct at first read-back; CA prep under 15 minutes.

---

## 6. Decisions

**Decided:** solo · GitHub `karrtik159`, repo `karrtik159/munshi` (the name is free, and `gh` is logged in) · Hindi only · build in layers, simple first (DESIGN.md) · audit fixes go into L4.

**Still open:**
1. **LLM.** Claude Haiku 5.5 (recommended), DeepSeek V4.1 Flash, or none (section 3). Not needed until L4.
2. **When to create the public repo and push:** after L1 works, or at L5.
3. **Live link.** Skip, or host on a free container host (Render, Railway or Fly) after L5? A live link needs HTTPS for the mic to work on phones, and should run **without** the Sarvam key so strangers can't spend your credits.
