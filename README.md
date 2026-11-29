# Munshi · मुंशी

Your family's accountant that you just talk to. Say money events in Hindi, Gujarati or Hinglish ("LIC ka premium bhara 24 hazaar"). Munshi reads them back, saves them, answers questions, reminds you of due dates and builds a year-end pack for your CA.

## Run it

```bash
docker compose up --build
```

Open http://localhost:3000. No keys and no `.env` are needed.

Without keys, Munshi uses the browser's own speech recognition and voice (best in Chrome) and its built-in Hinglish parser. With keys (copy `.env.example` to `.env`), it uses:

| Key | Used for |
|---|---|
| `SARVAM_API_KEY` | Speech-to-text (`saaras:v4`, code-mixed) and spoken replies (`bulbul:v3`) |
| `ANTHROPIC_API_KEY` | Turning transcripts into entries, reading receipt photos |

Amounts, totals, tax years and dates are always calculated in code, never by the AI.

## Develop

```bash
npm install
npm start      # http://localhost:3000
npm test
```

Needs Node 22.13+ (uses the built-in `node:sqlite`). Design, layer by layer: [DESIGN.md](DESIGN.md). Submission plan: [PLAN.md](PLAN.md).
