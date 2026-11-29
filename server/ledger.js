// The khata: drafts and confirmed entries. Money is stored as integer paise.
import { db, getSetting, setSetting, todayIST } from './db.js';
import { toPaise, fromPaise } from './numbers.js';

const toRow = (r) => ({
  id: r.id, kind: r.kind, amount: fromPaise(r.amount_paise), institution: r.institution, person: r.person,
  tax_category: r.tax_category, entry_date: r.entry_date, ...JSON.parse(r.details ?? '{}'),
});

const insert = db.prepare(`INSERT INTO entries (kind, amount_paise, institution, person, tax_category, entry_date, details, transcript)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`);
const dropDrafts = db.prepare("DELETE FROM entries WHERE status = 'draft'");
const markConfirmed = db.prepare("UPDATE entries SET status = 'confirmed' WHERE id = ? AND status = 'draft'");
const dropOne = db.prepare("DELETE FROM entries WHERE id = ? AND status = 'draft'");
const confirmed = db.prepare("SELECT * FROM entries WHERE status = 'confirmed' ORDER BY entry_date DESC, id DESC");

function tx(fn) {
  db.exec('BEGIN');
  try { const out = fn(); db.exec('COMMIT'); return out; } catch (err) { db.exec('ROLLBACK'); throw err; }
}
const unpend = (ids) => setSetting('pending', getSetting('pending', []).filter((p) => !ids.includes(p)));

export const saveDrafts = (drafts, transcript) => tx(() => {
  dropDrafts.run();
  const rows = drafts.map((d) => toRow(insert.get(
    d.kind, toPaise(d.amount), d.institution ?? null, d.person ?? null, d.tax_category ?? 'none', todayIST(),
    JSON.stringify({ asset: d.asset ?? null, rate: d.rate ?? null, tenure_months: d.tenure_months ?? null }), transcript ?? null)));
  setSetting('pending', rows.map((r) => r.id));
  return rows;
});

// confirm and discard return how many drafts they changed, so routes can 404 on 0.
export const confirm = (ids) => tx(() => { unpend(ids); return ids.reduce((n, id) => n + Number(markConfirmed.run(id).changes), 0); });
export const discard = (ids) => tx(() => { unpend(ids); return ids.reduce((n, id) => n + Number(dropOne.run(id).changes), 0); });
export const list = () => confirmed.all().map(toRow);
