import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = process.env.DATA_DIR || path.resolve('data');
fs.mkdirSync(path.join(DATA_DIR, 'receipts'), { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'munshi.db'));

// Money is always whole paise. Dates are 'YYYY-MM-DD' strings in IST.
db.exec(`
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,  -- never reuse ids: a stale draft card must not hit a newer draft
  kind TEXT NOT NULL,              -- expense|income|investment|insurance_premium|loan_given|loan_repaid|new_asset
  amount_paise INTEGER,
  institution TEXT, person TEXT,
  tax_category TEXT DEFAULT 'none',
  entry_date TEXT NOT NULL,
  details TEXT,                    -- JSON: rate, tenure_months, asset_kind, note
  transcript TEXT,
  status TEXT NOT NULL DEFAULT 'draft',  -- draft|confirmed|reversed
  doc_id INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,              -- FD|PPF|LIC|health|MF|gold|loan_given
  institution TEXT, person TEXT,
  principal_paise INTEGER,
  rate REAL,
  start_date TEXT, maturity_date TEXT,
  premium_paise INTEGER, next_due TEXT,
  nominee TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  entry_id INTEGER
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY,
  file TEXT NOT NULL, mime TEXT,
  category TEXT, amount_paise INTEGER,
  ocr_text_masked TEXT,
  entry_id INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

// Older databases lack assets.details (JSON: description, address, pincode).
try { db.exec('ALTER TABLE assets ADD COLUMN details TEXT'); } catch (err) { if (!/duplicate column/i.test(err.message)) throw err; }

const getStmt = db.prepare('SELECT value FROM settings WHERE key = ?');
const setStmt = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');

export function getSetting(key, fallback = null) {
  const row = getStmt.get(key);
  return row ? JSON.parse(row.value) : fallback;
}

export function setSetting(key, value) {
  setStmt.run(key, JSON.stringify(value));
}

/** Today's date in India, as 'YYYY-MM-DD'. */
export const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
