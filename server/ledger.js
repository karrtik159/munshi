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
const draftRows = db.prepare("SELECT * FROM entries WHERE status = 'draft'");
export const drafts = () => draftRows.all().map(toRow);

// Raw rows (paise, details as stored) for the worksheet and backup.
const rawWith = db.prepare("SELECT * FROM entries WHERE status IN ('confirmed', ?) ORDER BY entry_date, id");
export const rawEntries = (withDrafts = false) => rawWith.all(withDrafts ? 'draft' : 'confirmed');

const toAsset = (r) => {
  const d = JSON.parse(r.details ?? '{}');
  return {
    id: r.id, kind: r.kind, description: d.description ?? '', cost: Math.round(Number(r.principal_paise || 0) / 100), date: r.start_date,
    address: d.address ?? null, pincode: d.pincode ?? null, institution: r.institution, person: r.person, status: r.status,
  };
};
const insertAsset = db.prepare(`INSERT INTO assets (kind, institution, person, principal_paise, start_date, details)
  VALUES (?, ?, ?, ?, ?, ?) RETURNING *`);
const addAssetRow = (a) => insertAsset.get(a.kind, a.institution ?? null, a.person ?? null, a.cost * 100, a.date,
  JSON.stringify({ description: a.description, address: a.address ?? null, pincode: a.pincode ?? null }));
export const addAsset = (a) => toAsset(addAssetRow(a));
export const assets = () => db.prepare('SELECT * FROM assets ORDER BY id').all().map(toAsset);
export const removeAsset = (id) => Number(db.prepare('DELETE FROM assets WHERE id = ?').run(id).changes);

const insertConfirmed = db.prepare(`INSERT INTO entries (kind, amount_paise, institution, person, tax_category, entry_date, details, transcript, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')`);
/** Already-validated backup rows, all or nothing. */
export const insertImported = (entries, newAssets) => tx(() => {
  for (const e of entries) insertConfirmed.run(e.kind, e.amount_paise, e.institution ?? null, e.person ?? null, e.tax_category ?? 'none',
    e.entry_date, e.details ?? null, e.transcript ?? null);
  for (const a of newAssets) addAssetRow(a);
});
