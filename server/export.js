// CA worksheet (JSON for the web to print), backup, and import validation. Amounts: rupees in the worksheet, paise in the backup.
import { rawEntries, assets as listAssets, insertImported } from './ledger.js';
import { todayIST } from './db.js';

export const ASSET_KINDS = ['property', 'jewellery', 'vehicle', 'cash', 'shares', 'deposit', 'insurance', 'art', 'loan_given', 'liability'];
const ENTRY_KINDS = ['expense', 'income', 'investment', 'insurance_premium', 'loan_given', 'loan_repaid', 'new_asset'];
export const MAX_ROWS = 5000;

const validDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
const optStr = (v, max) => v == null || (typeof v === 'string' && v.length <= max);

/** Error text for a bad asset (trust boundary for POST /api/assets and import), or null. */
export function assetError(a) {
  if (!a || typeof a !== 'object') return 'asset must be an object';
  if (!ASSET_KINDS.includes(a.kind)) return `kind must be one of ${ASSET_KINDS.join(', ')}`;
  if (typeof a.description !== 'string' || a.description.length < 1 || a.description.length > 80) return 'description must be 1-80 characters';
  if (!Number.isInteger(a.cost) || a.cost < 0 || a.cost > 1e12) return 'cost must be a whole number of rupees, 0 to 1e12';
  if (!validDate(a.date)) return 'date must be a valid YYYY-MM-DD';
  if (a.date > todayIST()) return 'date cannot be in the future';
  if (a.pincode != null && !/^[1-9]\d{5}$/.test(a.pincode)) return 'pincode must be 6 digits';
  if (!optStr(a.address, 200)) return 'address must be up to 200 characters';
  if (!optStr(a.institution, 80) || !optStr(a.person, 80)) return 'institution and person must be up to 80 characters';
  return null;
}

// ---- worksheet ---------------------------------------------------------------

const ASSET_SECTION = { deposit: 'deposits', insurance: 'insurance_policies', loan_given: 'loans_given', shares: 'shares', cash: 'cash',
  jewellery: 'jewellery', vehicle: 'vehicles', art: 'art', property: 'property', liability: 'liabilities' };
const ITEM = { life_insurance: ['जीवन बीमा प्रीमियम', 'Life insurance premium'], tax_saving_investment: ['PPF / कर-बचत निवेश', 'PPF / tax-saving investment'],
  tuition_fees: ['ट्यूशन फ़ीस', 'Tuition fees'], health_insurance: ['स्वास्थ्य बीमा प्रीमियम', 'Health insurance premium'],
  home_loan_interest: ['होम लोन ब्याज', 'Home loan interest'], donation: ['दान', 'Donation'], interest_income: ['ब्याज मिला', 'Interest received'], rent: ['किराया दिया', 'Rent paid'] };
const cat = (...cs) => (e) => cs.includes(e.tax_category);
const AL = 'Schedule AL', VIA = 'Chapter VI-A';
// [key, hi, en, itr, old_section, new_section, cap, entry matcher or null]
const SECTIONS = [
  ['deposits', 'बैंक जमा', 'Bank deposits', AL, null, null, null, (e) => (e.kind === 'new_asset' && e.d.asset === 'FD') || (e.kind === 'investment' && e.d.asset === 'PPF')],
  ['insurance_policies', 'बीमा पॉलिसी', 'Insurance policies', AL, null, null, null, (e) => e.kind === 'insurance_premium' && e.tax_category === 'life_insurance'],
  ['loans_given', 'दिए हुए उधार', 'Loans and advances given', AL, null, null, null, null],
  ['shares', 'शेयर / MF', 'Shares and securities', AL, null, null, null, null],
  ['cash', 'हाथ में नकद', 'Cash in hand', AL, null, null, null, null],
  ['jewellery', 'गहने / सोना', 'Jewellery and bullion', AL, null, null, null, null],
  ['vehicles', 'गाड़ी', 'Vehicles', AL, null, null, null, null],
  ['art', 'कला / कलेक्शन', 'Art and collectables', AL, null, null, null, null],
  ['property', 'ज़मीन / मकान', 'Land and buildings', AL, null, null, null, null],
  ['liabilities', 'देनदारी', 'Liabilities', AL, null, null, null, null],
  ['80C', '80C कटौती', 'Section 80C deductions', VIA, '80C', '123', 150000, cat('life_insurance', 'tax_saving_investment', 'tuition_fees')],
  ['80D', '80D स्वास्थ्य बीमा', 'Section 80D health insurance', VIA, '80D', '126', 25000, cat('health_insurance')],
  ['24b', 'होम लोन ब्याज 24(b)', 'Home loan interest 24(b)', 'House property', '24(b)', null, 200000, cat('home_loan_interest')],
  ['80G', 'दान 80G', 'Donations 80G', VIA, '80G', null, null, cat('donation')],
  ['other_income', 'अन्य आय (ब्याज)', 'Income from other sources', 'Other sources', null, null, null, (e) => e.kind === 'income' && e.tax_category === 'interest_income'],
  ['rent', 'किराया', 'Rent paid (HRA / 80GG, CA to confirm)', 'Other sources', '80GG', null, null, cat('rent')],
];

const rupees = (paise) => Math.round(Number(paise || 0) / 100);
const fyBounds = (fy) => {
  const m = /^(\d{4})-(\d{2})$/.exec(fy);
  if (!m) return null;
  const y = Number(m[1]);
  if (y < 2000 || y > 2099 || Number(m[2]) !== (y + 1) % 100) return null;
  return { y, from: `${y}-04-01`, to: `${y + 1}-03-31` };
};

/** Worksheet object, or null for a bad fy. */
export function worksheet(fy = '2025-26', withDrafts = false) {
  const b = fyBounds(fy);
  if (!b) return null;
  const all = rawEntries(withDrafts).map((r) => ({ ...r, d: JSON.parse(r.details ?? '{}') }));
  const inFy = all.filter((e) => e.entry_date >= b.from && e.entry_date <= b.to);
  const rowsBy = Object.fromEntries(SECTIONS.map((s) => [s[0], []]));
  // item = item_en, kept for older callers
  const add = (key, source, id, item_hi, item_en, who, date, amount) => rowsBy[key].push({ id, source, item: item_en, item_hi, item_en, who: who ?? '', date, amount, receipt: false });

  // Schedule AL lists deposits still held on 31 March, whenever bought; an FD that matured before then is gone.
  const matures = (e) => { const d = new Date(`${e.entry_date}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + e.d.tenure_months); return d.toISOString().slice(0, 10); };
  const held = all.filter((e) => e.entry_date <= b.to && (!e.d.tenure_months || matures(e) > b.to));
  SECTIONS.forEach(([key, , , , , , , match]) => {
    if (match) for (const e of (key === 'deposits' ? held : inFy).filter(match)) add(key, 'entry', e.id, e.d.asset ?? ITEM[e.tax_category]?.[0] ?? e.kind, e.d.asset ?? ITEM[e.tax_category]?.[1] ?? e.kind, e.person ?? e.institution, e.entry_date, rupees(e.amount_paise));
  });
  // Loans: balance per person, all time up to the valuation date, positive only.
  const bal = new Map();
  for (const e of all.filter((x) => x.entry_date <= b.to && (x.kind === 'loan_given' || x.kind === 'loan_repaid'))) {
    const p = e.person ?? '(unnamed)';
    const cur = bal.get(p) ?? { paise: 0, id: e.id, date: e.entry_date };
    cur.paise += (e.kind === 'loan_given' ? 1 : -1) * e.amount_paise;
    cur.date = e.entry_date;
    bal.set(p, cur);
  }
  for (const [p, v] of bal) if (v.paise > 0) add('loans_given', 'entry', v.id, 'दिया हुआ उधार (वापसी घटाकर)', 'Loan given (net of repayments)', p, v.date, rupees(v.paise));
  for (const a of listAssets().filter((x) => x.status === 'active' && x.date <= b.to)) {
    const item = a.kind === 'property' ? [a.description, a.address, a.pincode].filter(Boolean).join(', ') : a.description;
    add(ASSET_SECTION[a.kind], 'asset', a.id, item, item, a.person ?? a.institution, a.date, a.cost);
  }
  const act = b.y >= 2026 ? '2025' : '1961';
  return {
    fy, ay: `${b.y + 1}-${String(b.y + 2).slice(2)}`, act, period: { from: b.from, to: b.to }, valuation_date: b.to,
    sections: SECTIONS.map(([key, hi, en, itr, old, nw, cap]) => {
      const rows = rowsBy[key];
      return { key, title_hi: hi, title_en: en, itr, old_section: old, new_section: nw, cap, rows, total: rows.reduce((n, r) => n + r.amount, 0) };
    }),
    notes: [
      { hi: 'शेड्यूल AL केवल तब चाहिए जब कुल आय ₹1 करोड़ से ज़्यादा हो।', en: 'Schedule AL is needed only if total income is over ₹1 crore.' },
      { hi: `संपत्ति लागत मूल्य पर, ${b.to} तक।`, en: `Assets are shown at cost as on ${b.to}.` },
      { hi: 'नई कर प्रणाली में ये कटौतियाँ ज़्यादातर नहीं मिलतीं, CA से पूछें।', en: 'New tax regime mostly disallows these deductions - confirm with your CA.' },
      { hi: 'मुंशी रिकॉर्ड रखता है, यह टैक्स सलाह नहीं है।', en: 'Munshi keeps records; this is not tax advice.' },
      ...(act === '2025' ? [{ hi: 'नए आयकर अधिनियम 2025 में धारा संख्याएँ बदलीं (80C→123, 80D→126)।', en: 'Income-tax Act 2025 applies: section numbers changed (80C is 123, 80D is 126).' }] : []),
    ],
  };
}

// ---- backup / import ---------------------------------------------------------

export const backup = () => ({
  app: 'munshi', version: 1, exported_at: new Date().toISOString(),
  entries: rawEntries().map(({ status, ...rest }) => rest),
  assets: listAssets(),
});

function entryError(e) {
  if (!e || typeof e !== 'object') return 'must be an object';
  if (!ENTRY_KINDS.includes(e.kind)) return 'unknown kind';
  if (!Number.isInteger(e.amount_paise) || e.amount_paise < 0 || e.amount_paise > 1e14) return 'amount_paise must be an integer >= 0';
  if (!validDate(e.entry_date)) return 'entry_date must be a valid YYYY-MM-DD';
  if (!optStr(e.institution, 80) || !optStr(e.person, 80) || !optStr(e.tax_category, 40) || !optStr(e.transcript, 1000)) return 'text field too long or not a string';
  if (e.details != null) {
    try { if (typeof e.details !== 'string' || e.details.length > 2000 || typeof JSON.parse(e.details) !== 'object') return 'details must be a JSON object string'; } catch { return 'details is not valid JSON'; }
  }
  return null;
}

/** Validate a whole backup, then (if commit) write the non-duplicates. Returns counts, or { error }. */
export function importBackup(b, commit) {
  if (!b || b.app !== 'munshi' || b.version !== 1) return { error: 'not a Munshi backup (app/version)' };
  if (!Array.isArray(b.entries) || !Array.isArray(b.assets)) return { error: 'entries and assets must be arrays' };
  if (b.entries.length + b.assets.length > MAX_ROWS) return { error: `too many rows (max ${MAX_ROWS})` };
  for (const [i, e] of b.entries.entries()) { const err = entryError(e); if (err) return { error: `entries[${i}]: ${err}` }; }
  for (const [i, a] of b.assets.entries()) { const err = assetError(a); if (err) return { error: `assets[${i}]: ${err}` }; }

  const ek = (e) => `${e.entry_date}|${e.kind}|${e.amount_paise}|${e.person ?? ''}`;
  const ak = (a) => `${a.kind}|${a.description}|${a.cost}|${a.date}`;
  const haveE = new Set(rawEntries().map(ek)), haveA = new Set(listAssets().map(ak));
  const newE = b.entries.filter((e) => !haveE.has(ek(e))), newA = b.assets.filter((a) => !haveA.has(ak(a)));
  if (commit) insertImported(newE, newA);
  return {
    entries: b.entries.length, assets: b.assets.length,
    duplicates: b.entries.length - newE.length + b.assets.length - newA.length, added: commit ? newE.length + newA.length : 0,
  };
}
