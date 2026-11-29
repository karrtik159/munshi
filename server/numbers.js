// Indian amount words -> rupees, and rupees -> words, done in plain code.
// The LLM never does this: "dedh lakh" must always be exactly 1,50,000.

import { toLatin, phoneticKey, keysMatch, hasGujarati } from './translit.js';

// Hindi 1..99 (index 0 = 1). Hindi numbers are irregular, so we list them.
export const HINDI_1_99 = [
  'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ', 'दस',
  'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस',
  'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस', 'तीस',
  'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस', 'चालीस',
  'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास', 'पचास',
  'इक्यावन', 'बावन', 'तिरपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ', 'साठ',
  'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर', 'सत्तर',
  'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी', 'अस्सी',
  'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी', 'नब्बे',
  'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
];

const GUJARATI_NUMBERS = {
  1: 'એક', 2: 'બે', 3: 'ત્રણ', 4: 'ચાર', 5: 'પાંચ', 6: 'છ', 7: 'સાત', 8: 'આઠ', 9: 'નવ', 10: 'દસ',
  11: 'અગિયાર', 12: 'બાર', 13: 'તેર', 14: 'ચૌદ', 15: 'પંદર', 16: 'સોળ', 17: 'સત્તર', 18: 'અઢાર', 19: 'ઓગણીસ', 20: 'વીસ',
  21: 'એકવીસ', 22: 'બાવીસ', 23: 'તેવીસ', 24: 'ચોવીસ', 25: 'પચ્ચીસ', 30: 'ત્રીસ', 40: 'ચાલીસ', 50: 'પચાસ',
  60: 'સાઠ', 70: 'સિત્તેર', 75: 'પંચોતેર', 80: 'એંસી', 90: 'નેવું',
};

// Romanised spellings STT engines commonly produce, beyond what transliteration covers.
const LATIN_NUMBERS = {
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chhe: 6, che: 6, chah: 6, cheh: 6,
  saat: 7, aath: 8, nau: 9, das: 10, dus: 10, gyarah: 11, gyara: 11, barah: 12, bara: 12, pandrah: 15, pandra: 15,
  satrah: 17, athara: 18, atharah: 18, unnis: 19, bees: 20, bis: 20, pachis: 25, pachees: 25, pachchis: 25,
  tees: 30, chalis: 40, pachas: 50, pachaas: 50, sattar: 70, assi: 80, nabbe: 90,
};

const ENGLISH_UNITS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19,
};
const ENGLISH_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

const UNIT_WORDS = {
  100: ['sau', 'सौ', 'સો', 'hundred'],
  1000: ['hazaar', 'hazar', 'hajar', 'हज़ार', 'हजार', 'હજાર', 'thousand', 'k'],
  100000: ['lakh', 'lac', 'lakhs', 'lacs', 'laakh', 'लाख', 'લાખ'],
  10000000: ['crore', 'crores', 'cr', 'karod', 'karor', 'करोड़', 'કરોડ'],
};
const DEDH = ['dedh', 'derh', 'dhed', 'डेढ़', 'डेढ', 'દોઢ', 'dodh'];
const DHAI = ['dhai', 'dhaai', 'adhai', 'adhaai', 'ढाई', 'અઢી'];
const SAWA = ['sawa', 'sava', 'सवा', 'સવા'];
const SAADHE = ['saadhe', 'sadhe', 'saade', 'saarhe', 'साढ़े', 'साढे', 'સાડા', 'saada'];
const PAUNE = ['paune', 'pone', 'पौने', 'પોણા', 'pauna', 'pona'];
const CURRENCY = ['rs', 'rupees', 'rupee', 'rupaye', 'rupay', 'rupiya', 'rupiye', 'रुपये', 'रुपए', 'रुपया', 'રૂપિયા', 'inr'];
const PERCENT = ['percent', 'pratishat', 'प्रतिशत', 'परसेंट', 'टका', 'ટકા', 'taka', 'pc', 'percentage'];
const YEAR_WORDS = ['saal', 'sal', 'varsh', 'varas', 'year', 'years', 'yr', 'yrs', 'साल', 'वर्ष', 'વર્ષ', 'વરસ'];
const MONTH_WORDS = ['mahine', 'mahina', 'mahino', 'month', 'months', 'maas', 'महीने', 'महीना', 'મહિના', 'મહિને'];
const DAY_WORDS = ['din', 'day', 'days', 'दिन', 'દિવસ', 'tarikh', 'तारीख', 'તારીખ', 'date'];

export const MONTHS = [
  ['january', 'jan', 'janvari', 'जनवरी', 'જાન્યુઆરી'],
  ['february', 'feb', 'farvari', 'फ़रवरी', 'फरवरी', 'ફેબ્રુઆરી'],
  ['march', 'mar', 'मार्च', 'માર્ચ'],
  ['april', 'apr', 'अप्रैल', 'એપ્રિલ'],
  ['may', 'mai', 'मई', 'મે'],
  ['june', 'jun', 'joon', 'जून', 'જૂન'],
  ['july', 'jul', 'julai', 'जुलाई', 'જુલાઈ'],
  ['august', 'aug', 'agast', 'अगस्त', 'ઓગસ્ટ'],
  ['september', 'sep', 'sept', 'sitambar', 'सितंबर', 'सितम्बर', 'સપ્ટેમ્બર'],
  ['october', 'oct', 'aktubar', 'अक्टूबर', 'ઓક્ટોબર'],
  ['november', 'nov', 'navambar', 'नवंबर', 'नवम्बर', 'નવેમ્બર'],
  ['december', 'dec', 'disambar', 'दिसंबर', 'दिसम्बर', 'ડિસેમ્બર'],
];

// ---- keyed lookup tables ----------------------------------------------------

const keyed = (words) => words.map(phoneticKey);
const HI_NUM = new Map();
HINDI_1_99.forEach((w, i) => HI_NUM.set(phoneticKey(w), i + 1));
for (const [w, n] of Object.entries(LATIN_NUMBERS)) if (!HI_NUM.has(phoneticKey(w))) HI_NUM.set(phoneticKey(w), n);
const GU_NUM = new Map(Object.entries(GUJARATI_NUMBERS).map(([n, w]) => [phoneticKey(w), Number(n)]));

const UNIT_KEYS = Object.entries(UNIT_WORDS).map(([v, ws]) => [Number(v), keyed(ws)]);
const K = {
  dedh: keyed(DEDH), dhai: keyed(DHAI), sawa: keyed(SAWA), saadhe: keyed(SAADHE), paune: keyed(PAUNE),
  currency: keyed(CURRENCY), percent: keyed(PERCENT), year: keyed(YEAR_WORDS), month: keyed(MONTH_WORDS),
  day: keyed(DAY_WORDS), months: MONTHS.map(keyed),
};

const inList = (key, keys) => !!key && keys.some((k) => keysMatch(key, k));
// Exact-only membership for very short words where fuzzy matching would misfire.
const inListExact = (key, keys) => !!key && keys.includes(key);

// ---- tokenizer --------------------------------------------------------------

/**
 * Split text into tokens: { raw, key, num, gu, sep }.
 * Punctuation that separates clauses becomes { sep: true }.
 */
export function tokenize(text) {
  let s = String(text ?? '').normalize('NFC');
  s = s.replace(/₹/g, ' rs ');
  s = s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
  s = s.replace(/[૦-૯]/g, (d) => String(d.charCodeAt(0) - 0x0ae6));
  s = s.replace(/(\d),(?=\d)/g, '$1');            // 1,50,000 -> 150000
  s = s.replace(/(\d)\s*\/-/g, '$1');              // 500/- -> 500
  s = s.replace(/\brs\.?(?=\s|\d)/gi, ' rs ');
  s = s.replace(/%/g, ' percent ');
  s = s.replace(/(\d)([^\d\s.,])/g, '$1 $2');     // 24hazaar -> 24 hazaar
  s = s.replace(/([^\d\s.,])(\d)/g, '$1 $2');
  const parts = s.split(/(\s+|[,;!?()"“”।|:]|\.(?!\d))/);
  const tokens = [];
  for (const p of parts) {
    if (!p || /^\s+$/.test(p)) continue;
    if (/^[,;!?()"“”।|:.]$/.test(p)) { tokens.push({ sep: true, raw: p }); continue; }
    const num = /^\d+(\.\d+)?$/.test(p) ? Number(p) : null;
    tokens.push({ raw: p, key: num === null ? phoneticKey(p) : p, num, gu: hasGujarati(p) });
  }
  return tokens;
}

export const words = (tokens) => tokens.filter((t) => !t.sep);

// ---- number words -----------------------------------------------------------

/** Parse a number (digits or words) at tokens[i]. Returns { value, used } or null. */
function numberAt(tokens, i, lang) {
  const t = tokens[i];
  if (!t || t.sep) return null;
  if (t.num !== null) return { value: t.num, used: 1 };
  const lat = toLatin(t.raw).replace(/[^a-z]/g, '');
  if (ENGLISH_TENS[lat] !== undefined) {
    const next = tokens[i + 1];
    const nl = next && !next.sep ? toLatin(next.raw).replace(/[^a-z]/g, '') : '';
    if (ENGLISH_UNITS[nl] && ENGLISH_UNITS[nl] < 10) return { value: ENGLISH_TENS[lat] + ENGLISH_UNITS[nl], used: 2 };
    return { value: ENGLISH_TENS[lat], used: 1 };
  }
  if (ENGLISH_UNITS[lat] !== undefined) return { value: ENGLISH_UNITS[lat], used: 1 };
  const preferGu = t.gu || lang === 'gu';
  const order = preferGu ? [GU_NUM, HI_NUM] : [HI_NUM, GU_NUM];
  for (const map of order) {
    if (map.has(t.key)) return { value: map.get(t.key), used: 1 };
  }
  // fuzzy only for longer words ("chaubbees")
  if (t.key.length >= 5) {
    for (const map of order) {
      for (const [k, v] of map) if (keysMatch(t.key, k)) return { value: v, used: 1 };
    }
  }
  return null;
}

function unitAt(tokens, i) {
  const t = tokens[i];
  if (!t || t.sep || t.num !== null) return null;
  for (const [value, keys] of UNIT_KEYS) {
    const exactOnly = value === 1000 && t.key === 'k';
    if (exactOnly) return value;
    if (t.key.length <= 3 ? inListExact(t.key, keys) : inList(t.key, keys)) return value;
  }
  return null;
}

const isKind = (tokens, i, keys) => {
  const t = tokens[i];
  return !!t && !t.sep && t.num === null && (t.key.length <= 3 ? inListExact(t.key, keys) : inList(t.key, keys));
};

/** "dedh", "sawa teen", "saadhe saat", "24", "chaubees" -> { value, used } */
function quantityAt(tokens, i, lang) {
  if (isKind(tokens, i, K.dedh)) return { value: 1.5, used: 1 };
  if (isKind(tokens, i, K.dhai)) return { value: 2.5, used: 1 };
  for (const [keys, delta] of [[K.sawa, 0.25], [K.saadhe, 0.5], [K.paune, -0.25]]) {
    if (isKind(tokens, i, keys)) {
      const n = numberAt(tokens, i + 1, lang);
      if (n) return { value: n.value + delta, used: 1 + n.used };
      if (delta === 0.25) return { value: 1.25, used: 1 }; // "sawa lakh"
      return null;
    }
  }
  return numberAt(tokens, i, lang);
}

const isFollower = (tokens, i) =>
  isKind(tokens, i, K.percent) || isKind(tokens, i, K.year) || isKind(tokens, i, K.month) || isKind(tokens, i, K.day) ||
  K.months.some((m) => isKind(tokens, i, m));

/**
 * Find every money amount in a token list.
 * Returns [{ value (rupees), start, end }] where tokens[start..end) is the phrase.
 */
export function findAmounts(tokens, lang = 'hi') {
  const found = [];
  let i = 0;
  while (i < tokens.length) {
    const start = i;
    const q = quantityAt(tokens, i, lang);
    if (!q) { i++; continue; }
    let j = i + q.used;
    const unit = unitAt(tokens, j);
    const prevCurrency = start > 0 && isKind(tokens, start - 1, K.currency);
    if (unit) {
      let total = q.value * unit;
      let lastUnit = unit;
      j++;
      // continuation: "1 lakh 20 hazaar 500"
      for (;;) {
        const q2 = quantityAt(tokens, j, lang);
        if (!q2) break;
        const u2 = unitAt(tokens, j + q2.used);
        if (u2 && u2 < lastUnit) { total += q2.value * u2; lastUnit = u2; j += q2.used + 1; continue; }
        if (!u2 && q2.value < lastUnit && !isFollower(tokens, j + q2.used) && tokens[j].num !== null) {
          total += q2.value; j += q2.used;
        }
        break;
      }
      if (isKind(tokens, j, K.currency)) j++;
      found.push({ value: Math.round(total * 100) / 100, start, end: j });
      i = j;
      continue;
    }
    // no unit word: only digits, or words followed by "rupaye"
    const nextCurrency = isKind(tokens, j, K.currency);
    const isDigits = tokens[i].num !== null && q.used === 1;
    const prevIsMonth = start > 0 && K.months.some((m) => isKind(tokens, start - 1, m));
    const looksLikeYear = isDigits && q.value >= 1990 && q.value <= 2100 && prevIsMonth;
    const ok = !isFollower(tokens, j) && !looksLikeYear &&
      (nextCurrency || prevCurrency || (isDigits && q.value >= 100));
    if (ok) {
      if (nextCurrency) j++;
      found.push({ value: q.value, start, end: j });
      i = j;
      continue;
    }
    i += q.used;
  }
  return found;
}

/** Convenience: first amount in free text, in rupees, or null. */
export function parseAmount(text, lang = 'hi') {
  const a = findAmounts(tokenize(text), lang);
  return a.length ? a[0].value : null;
}

/** "7 percent", "saadhe saat pratishat", "7.5%" -> 7 / 7.5 */
export function parseRate(tokens, lang = 'hi') {
  for (let i = 0; i < tokens.length; i++) {
    if (!isKind(tokens, i, K.percent)) continue;
    for (let back = 3; back >= 1; back--) {
      const q = quantityAt(tokens, i - back, lang);
      if (q && q.used === back && q.value > 0 && q.value < 30) return q.value;
    }
  }
  return null;
}

/** "teen saal", "5 years", "18 mahine" -> months */
export function parseTenureMonths(tokens, lang = 'hi') {
  for (let i = 0; i < tokens.length; i++) {
    const years = isKind(tokens, i, K.year);
    const months = !years && isKind(tokens, i, K.month);
    if (!years && !months) continue;
    for (let back = 3; back >= 1; back--) {
      const q = quantityAt(tokens, i - back, lang);
      if (q && q.used === back && q.value > 0 && q.value <= 600) return Math.round(years ? q.value * 12 : q.value);
    }
  }
  return null;
}

/** Month index (0-11) if tokens[i] is a month name, else -1. */
export function monthAt(tokens, i) {
  return K.months.findIndex((m) => isKind(tokens, i, m));
}

// ---- rupees -> words --------------------------------------------------------

const SPOKEN = {
  hi: { 100: 'सौ', 1000: 'हज़ार', 100000: 'लाख', 10000000: 'करोड़', 1.5: 'डेढ़', 2.5: 'ढाई', sawa: 'सवा', saadhe: 'साढ़े', paune: 'पौने', rupees: 'रुपये' },
  gu: { 100: 'સો', 1000: 'હજાર', 100000: 'લાખ', 10000000: 'કરોડ', 1.5: 'દોઢ', 2.5: 'અઢી', sawa: 'સવા', saadhe: 'સાડા', paune: 'પોણા', rupees: 'રૂપિયા' },
  en: { 100: 'hundred', 1000: 'thousand', 100000: 'lakh', 10000000: 'crore', rupees: 'rupees' },
};

function quantityWords(v, lang) {
  const w = SPOKEN[lang] ?? SPOKEN.en;
  if (lang !== 'en') {
    if (v === 1.5) return w[1.5];
    if (v === 2.5) return w[2.5];
    const whole = Math.floor(v);
    const frac = Math.round((v - whole) * 100) / 100;
    if (frac === 0.25) return `${w.sawa} ${whole}`;
    if (frac === 0.5 && whole >= 3) return `${w.saadhe} ${whole}`;
    if (frac === 0.75) return `${w.paune} ${whole + 1}`;
  }
  return String(Math.round(v * 100) / 100);
}

/**
 * Rupees -> how a person says it: 150000 -> "डेढ़ लाख", 24000 -> "24 हज़ार", 1.5 lakh in English.
 * Numbers stay as digits; TTS reads digits naturally in every language.
 */
export function amountWords(rupees, lang = 'hi') {
  const w = SPOKEN[lang] ?? SPOKEN.en;
  const r = Math.round(Number(rupees) || 0);
  if (r === 0) return lang === 'en' ? 'zero' : '0';
  const units = [10000000, 100000, 1000, 100];
  for (const u of units) {
    if (r < u) continue;
    const v = r / u;
    const clean = Math.abs(v * 4 - Math.round(v * 4)) < 1e-9;
    if (clean && (lang !== 'en' || u > 100 || Number.isInteger(v))) return `${quantityWords(v, lang)} ${w[u]}`;
    // not a clean quarter: say it in parts, "1 lakh 23 hazaar 456"
    const head = Math.floor(v);
    const rest = r - head * u;
    return `${head} ${w[u]} ${amountWords(rest, lang)}`.trim();
  }
  return String(r);
}

const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
/** 150000 -> "₹1,50,000" */
export const formatINR = (rupees) => INR.format(Math.round(Number(rupees) || 0));
export const toPaise = (rupees) => Math.round(Number(rupees) * 100);
export const fromPaise = (paise) => Number(paise || 0) / 100;
