// Script-agnostic matching for Hindi, Gujarati and Hinglish text.
//
// Speech-to-text can return the same word as "हज़ार", "હજાર", "hazaar" or
// "hajar". We transliterate Devanagari and Gujarati to rough Latin, then
// reduce every word to a "phonetic key" so all of those compare equal.

// Gujarati is laid out in Unicode exactly like Devanagari, shifted by 0x180.
const GUJARATI_SHIFT = 0x0a80 - 0x0900;

const VOWELS = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ii', 'उ': 'u', 'ऊ': 'uu', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e',
};
const MATRAS = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ii', 'ु': 'u', 'ू': 'uu', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};
const CONSONANTS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'ळ': 'l',
};
// Consonant + nukta (़), e.g. ज़ = z, ड़ = r, फ़ = f
const NUKTA_FORMS = { 'क': 'q', 'ख': 'kh', 'ग': 'g', 'ज': 'z', 'ड': 'r', 'ढ': 'rh', 'फ': 'f', 'य': 'y' };
const NUKTA = '़';
const VIRAMA = '्';

const isIndicLetter = (ch) => !!ch && ch >= 'ऀ' && ch <= 'ॣ';

/** Transliterate Devanagari / Gujarati to rough lowercase Latin. Latin text passes through. */
export function toLatin(input) {
  let s = String(input ?? '').normalize('NFD');
  s = s.replace(/[઀-૿]/g, (c) => String.fromCharCode(c.charCodeAt(0) - GUJARATI_SHIFT));
  const chars = [...s];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (CONSONANTS[c]) {
      let base = CONSONANTS[c];
      let j = i + 1;
      if (chars[j] === NUKTA) { base = NUKTA_FORMS[c] ?? base; j++; }
      const next = chars[j];
      if (next === VIRAMA) { out += base; i = j; continue; }
      if (MATRAS[next]) { out += base + MATRAS[next]; i = j; continue; }
      // Inherent "a", dropped at the end of a word (हजार -> hajaar, not hajaara)
      out += base + (isIndicLetter(next) ? 'a' : '');
      i = j - 1;
      continue;
    }
    if (VOWELS[c]) { out += VOWELS[c]; continue; }
    if (c === 'ं' || c === 'ँ') { out += 'n'; continue; }
    if (c === 'ः') { out += 'h'; continue; }
    if (c >= '०' && c <= '९') { out += String(c.charCodeAt(0) - 0x0966); continue; }
    if (c === '।' || c === '॥') { out += '.'; continue; }
    if (c === NUKTA || c === VIRAMA) continue;
    out += c;
  }
  return out.toLowerCase();
}

/** Reduce a word to a spelling-insensitive key: "hazaar", "हज़ार", "હજાર" -> "hajar". */
export function phoneticKey(text) {
  let s = toLatin(text).replace(/[^a-z0-9]/g, '');
  s = s
    .replace(/ph/g, 'f').replace(/z/g, 'j').replace(/w/g, 'v').replace(/q/g, 'k').replace(/x/g, 'ks')
    .replace(/ee/g, 'i').replace(/oo/g, 'u')
    .replace(/(.)\1+/g, '$1')
    .replace(/([kgcjdpbr])h/g, '$1') // keep "th": सात (7) and साठ (60) must differ
    .replace(/sh/g, 's')
    .replace(/(.)\1+/g, '$1');
  return s;
}

/** Levenshtein distance, early exit above `max`. */
export function editDistance(a, b, max = 3) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** How many edits we tolerate for a key of this length. Short words must match exactly. */
export function tolerance(len) {
  if (len <= 4) return 0;
  if (len <= 7) return 1;
  return 2;
}

export function keysMatch(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  return editDistance(a, b, 2) <= tolerance(Math.min(a.length, b.length));
}

export function hasGujarati(text) {
  return /[઀-૿]/.test(String(text));
}
