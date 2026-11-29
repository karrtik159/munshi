import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sarvamEnabled, transcribe, speak } from './sarvam.js';
import { understand } from './understand.js';
import { saveDrafts, confirm, discard, list, drafts, assets, addAsset, removeAsset } from './ledger.js';
import { worksheet, backup, importBackup, assetError } from './export.js';
import { readback, saved, discarded, unclear, nothingPending, label, category } from './replies.js';
import { getSetting, setSetting, todayIST } from './db.js';
import { formatINR } from './numbers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({ limit: '15mb' })); // receipt photos arrive as base64
app.use(express.static(path.join(here, '..', 'public')));
// The landing page runs the real parser in the browser. Only these pure modules are exposed, never db or keys.
app.use('/landing', express.static(path.join(here, '..', 'landing')));
for (const f of ['understand.js', 'translit.js', 'numbers.js', 'replies.js']) {
  app.get(`/landing/parser/${f}`, (req, res) => res.type('text/javascript').sendFile(path.join(here, f)));
}

app.get('/api/config', (req, res) => {
  res.json({
    keys: { sarvam: sarvamEnabled, claude: !!process.env.ANTHROPIC_API_KEY },
  });
});

// Not built yet. Each stub names the DESIGN.md layer that fills it in.
const todo = (layer) => (req, res) => res.status(501).json({ error: `not built yet (DESIGN.md layer ${layer})` });
const card = (d) => ({
  id: d.id, label: label(d), amount: d.amount, amountText: formatINR(d.amount),
  tax_category: d.tax_category, categoryText: category(d.tax_category), kind: d.kind,
});

const profile = () => ({ name: getSetting('name'), family: getSetting('family') });
app.get('/api/profile', (req, res) => res.json(profile()));
app.post('/api/profile', (req, res) => {
  const { name, family } = req.body ?? {};
  if (typeof name !== 'string' || typeof family !== 'string') return res.status(400).json({ error: 'name and family must be strings' });
  const n = name.trim(), f = family.trim();
  if (n.length < 1 || n.length > 40 || f.length > 40) return res.status(400).json({ error: 'name must be 1-40 characters, family up to 40' });
  setSetting('name', n);
  setSetting('family', f);
  res.json(profile());
});

app.post('/api/understand', (req, res) => {
  const { text } = req.body ?? {};
  if (typeof text !== 'string' || text.length > 1000) return res.status(400).json({ error: 'text (up to 1000 characters) required' });
  const { intent, entries, amounts = [] } = understand(text);
  if (intent === 'log') {
    const drafts = saveDrafts(entries, text);
    return res.json({ intent, say: readback(drafts), drafts: drafts.map(card) });
  }
  if (intent === 'unclear') return res.json({ intent, say: unclear() });
  const pending = getSetting('pending', []);
  if (!pending.length) return res.json({ intent, say: nothingPending() });
  if (intent === 'yes') return res.json({ intent, say: saved(confirm(pending)) });
  // A named amount drops only the matching draft(s); otherwise (or no match) drop them all.
  const named = drafts().filter((d) => pending.includes(d.id) && amounts.includes(d.amount)).map((d) => d.id);
  const removed = named.length ? named : pending;
  discard(removed);
  res.json({ intent, say: discarded(), removed });
});

app.post('/api/entries/:id/confirm', (req, res) =>
  confirm([Number(req.params.id)]) ? res.json({ ok: true, say: saved(1) }) : res.status(404).json({ error: 'no such draft' }));
app.post('/api/entries/:id/discard', (req, res) =>
  discard([Number(req.params.id)]) ? res.json({ ok: true }) : res.status(404).json({ error: 'no such draft' }));
// The page calls this on load: drafts from a previous visit are no longer on screen, so a stray "haan" must not save them.
app.delete('/api/drafts', (req, res) => { discard(getSetting('pending', [])); res.json({ ok: true }); });
app.get('/api/entries', (req, res) => res.json(list().map((e) => ({ ...card(e), entry_date: e.entry_date }))));
app.get('/api/assets', (req, res) => res.json(assets()));
app.post('/api/assets', (req, res) => {
  const err = assetError(req.body);
  if (err) return res.status(400).json({ error: err });
  res.status(201).json(addAsset(req.body));
});
app.delete('/api/assets/:id', (req, res) =>
  removeAsset(Number(req.params.id)) ? res.json({ ok: true }) : res.status(404).json({ error: 'no such asset' }));
app.get('/api/worksheet', (req, res) => {
  const ws = worksheet(req.query.fy ?? '2025-26', req.query.drafts === '1');
  ws ? res.json(ws) : res.status(400).json({ error: 'fy must look like 2025-26' });
});
app.get('/api/backup', (req, res) => {
  res.set('Content-Disposition', `attachment; filename="munshi-backup-${todayIST()}.json"`);
  res.json(backup());
});
app.post('/api/import', (req, res) => {
  const out = importBackup(req.body?.backup, req.body?.commit === true);
  out.error ? res.status(400).json(out) : res.json(out);
});
app.get('/api/reminders', todo('L2'));
app.post('/api/demo', todo('L2'));
app.get('/api/summary', todo('L3'));
app.post('/api/receipts', todo('L3'));
app.get('/pack', todo('L3'));
// Sarvam proxy, so the key never reaches the browser. Without a key the UI uses browser speech.
const needSarvam = (req, res, next) =>
  sarvamEnabled ? next() : res.status(503).json({ error: 'Sarvam key not set' });

app.post('/api/stt', needSarvam, async (req, res) => {
  const { audio, mime } = req.body ?? {};
  if (typeof audio !== 'string' || !audio) return res.status(400).json({ error: 'audio (base64) required' });
  try {
    res.json(await transcribe(Buffer.from(audio, 'base64'), typeof mime === 'string' ? mime : 'audio/webm'));
  } catch (err) {
    res.status(502).json({ error: `Sarvam speech-to-text failed: ${err.message}` });
  }
});

app.post('/api/tts', needSarvam, async (req, res) => {
  const { text } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > 2500) {
    return res.status(400).json({ error: 'text (1-2500 characters) required' });
  }
  try {
    res.json({ audio: await speak(text) });
  } catch (err) {
    res.status(502).json({ error: `Sarvam text-to-speech failed: ${err.message}` });
  }
});
app.post('/api/wipe', todo('L3'));

// Only listen when run directly, so tests can import the app.
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => console.log(`Munshi is running on http://localhost:${PORT}`));
}

export default app;
