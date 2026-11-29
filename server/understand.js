// Layer 1 note parser: text -> intent + draft ledger entries, by plain rules (no LLM).

import { phoneticKey, keysMatch } from './translit.js';
import { tokenize, words, findAmounts, parseRate, parseTenureMonths } from './numbers.js';

const keyed = (list) => list.map(phoneticKey);
const same = (a, b) => (Math.min(a.length, b.length) <= 3 ? a === b : keysMatch(a, b));
const aliases = (s) => keyed(s.split('|'));

// KINDS, first match wins: [aliases, kind, tax_category, asset]
const KINDS = [
  ['wapas|vapas|वापस|lautaye|लौटाए|returned|repaid', 'loan_repaid', 'none'],
  ['home loan|होम लोन|emi|ईएमआई', 'expense', 'home_loan_interest'],
  ['udhaar|udhar|उधार|lent', 'loan_given', 'none'],
  ['fd|एफडी|fixed deposit', 'new_asset', 'interest_income', 'FD'],
  ['ppf|पीपीएफ', 'investment', 'tax_saving_investment', 'PPF'],
  ['mediclaim|मेडिक्लेम|health insurance|हेल्थ इंश्योरेंस|health policy', 'insurance_premium', 'health_insurance'],
  ['lic|एलआईसी|jeevan bima|जीवन बीमा', 'insurance_premium', 'life_insurance'],
  ['premium|प्रीमियम|bima|बीमा|policy|पॉलिसी', 'insurance_premium', 'unsure'],
  ['fees|fee|फीस|tuition', 'expense', 'tuition_fees'],
  ['daan|दान|donation', 'expense', 'donation'],
  ['kiraya|किराया|rent', 'expense', 'rent'],
  ['salary|सैलरी|tankhwah|तनख्वाह', 'income', 'none'],
  ['byaaj|ब्याज|interest', 'income', 'interest_income'],
].map(([a, ...rest]) => [aliases(a), ...rest]);

const INSTITUTIONS = [
  ['SBI', 'sbi|एसबीआई|state bank|स्टेट बैंक'],
  ['HDFC Bank', 'hdfc|एचडीएफसी'],
  ['ICICI Bank', 'icici|आईसीआईसीआई'],
  ['Bank of Baroda', 'bank of baroda|बैंक ऑफ बड़ौदा|baroda|बड़ौदा'],
  ['PNB', 'pnb|पीएनबी|punjab national bank|पंजाब नेशनल बैंक'],
  ['Post Office', 'post office|पोस्ट ऑफिस'],
  ['LIC', 'lic|एलआईसी'],
  ['Star Health', 'star health|स्टार हेल्थ'],
].map(([name, a]) => [name, aliases(a)]);

const YES = keyed(['haan', 'हाँ', 'हां', 'ha', 'ji', 'जी', 'sahi', 'सही', 'theek', 'ठीक', 'ok', 'yes', 'bilkul', 'बिल्कुल']);
const NO = keyed(['nahi', 'nahin', 'नहीं', 'na', 'ना', 'no', 'galat', 'गलत', 'cancel']);
const REMOVE = keyed(['hatao', 'hata', 'हटा', 'हटाओ', 'remove', 'रिमूव', 'delete', 'डिलीट', 'mitao', 'मिटा', 'मिटाओ', 'cancel', 'कैंसिल']);
const SPLIT =keyed(['aur', 'और', 'and', 'phir', 'फिर']);
const TO = keyed(['ko', 'को', 'ne', 'ने']);
const HONORIFIC = keyed(['bhai', 'भाई', 'ji', 'जी', 'saab']);
const LENT_TO = keyed(['lent', 'to']); // English order: "lent Suresh bhai 50 thousand", "gave 50 thousand to Suresh"

const hit = (key, keys) => keys.some((k) => same(key, k));

// Does any 1-3 word window of the clause match one of the alias keys? Spaces ignored, so "एस बी आई" works.
function has(ws, keys) {
  for (let i = 0; i < ws.length; i++) {
    for (let n = 1; n <= 3 && i + n <= ws.length; n++) {
      if (hit(phoneticKey(ws.slice(i, i + n).map((t) => t.raw).join(' ')), keys)) return true;
    }
  }
  return false;
}

function person(ws) {
  const j = ws.findIndex((t) => LENT_TO.includes(t.key));
  const name = ws[j + 1];
  if (j >= 0 && name && name.num === null) return HONORIFIC.includes(ws[j + 2]?.key) ? `${name.raw} ${ws[j + 2].raw}` : name.raw;
  const i = ws.findIndex((t) => TO.includes(t.key));
  if (i < 1) return null;
  return HONORIFIC.includes(ws[i - 1].key) && i >= 2 ? `${ws[i - 2].raw} ${ws[i - 1].raw}` : ws[i - 1].raw;
}

function analyse(ws) {
  const row = KINDS.find(([keys]) => has(ws, keys));
  const inst = INSTITUTIONS.find(([, keys]) => has(ws, keys));
  const amount = findAmounts(ws)[0]?.value ?? null;
  const kind = row?.[1] ?? null;
  return {
    kind, amount, institution: inst?.[0] ?? null,
    person: kind === 'loan_given' || kind === 'loan_repaid' ? person(ws) : null,
    tax_category: row?.[2] ?? null, asset: row?.[3] ?? null,
    rate: parseRate(ws), tenure_months: parseTenureMonths(ws),
  };
}

export function understand(text) {
  const tokens = tokenize(text);
  const ws = words(tokens);
  if (!ws.length) return { intent: 'unclear', entries: [] };
  // "फीस 35000 हटा दो" names a draft to drop, it is not a new entry. amounts says which one.
  if (has(ws, REMOVE)) return { intent: 'no', entries: [], amounts: findAmounts(ws).map((a) => a.value) };
  if (!findAmounts(ws).length) {
    const w = ws.find((t) => hit(t.key, YES) || hit(t.key, NO));
    return { intent: !w ? 'unclear' : hit(w.key, YES) ? 'yes' : 'no', entries: [] };
  }

  const clauses = [[]];
  for (const t of tokens) {
    if (t.sep || (t.num === null && SPLIT.includes(t.key))) clauses.push([]);
    else clauses.at(-1).push(t);
  }

  const drafts = [];
  for (const c of clauses.filter((c) => c.length).map(analyse)) {
    const prev = drafts.at(-1);
    const bare = !c.kind && !c.institution;
    if (prev && bare && (c.amount === null || (!prev.amount && (prev.kind || prev.institution)))) {
      for (const f of ['amount', 'rate', 'tenure_months']) prev[f] ??= c[f];
    } else drafts.push(c);
  }

  const entries = drafts.filter((d) => d.amount !== null).map((d) => {
    // "Star Health ka premium" hits the generic premium row (unsure): a known insurer settles the category.
    const open = !d.kind || d.tax_category === 'unsure';
    if (open && d.institution === 'LIC') Object.assign(d, { kind: 'insurance_premium', tax_category: 'life_insurance' });
    else if (open && d.institution === 'Star Health') Object.assign(d, { kind: 'insurance_premium', tax_category: 'health_insurance' });
    else if (!d.kind) Object.assign(d, { kind: 'expense', tax_category: 'unsure' });
    return d;
  });
  return entries.length ? { intent: 'log', entries } : { intent: 'unclear', entries: [] };
}
