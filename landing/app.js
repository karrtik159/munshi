// Munshi landing: the hero runs Munshi's real parser (server/understand.js), served by the Munshi server at /landing/parser/.
document.documentElement.classList.add('js');

const $ = (s, el = document) => el.querySelector(s);
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ui = () => document.documentElement.dataset.ui; // 'hi' | 'en': one language on screen at a time
const bi = (hi, en) => `<span lang="hi">${hi}</span><span lang="en">${en}</span>`;

// ---------- One language at a time ----------
// Markup pairs Hindi with <span lang="en">; bare Hindi text beside such a span is wrapped in lang="hi" here, so CSS can
// hide whichever language is off. The worksheet (.paper) and the app mock-ups (.frag) keep their own languages.
const KEEP = '.paper, .frag';
function pairUp(root = document.body) {
  for (const en of root.querySelectorAll('[lang="en"]')) {
    const p = en.parentElement;
    if (!p || p.closest(KEEP)) continue;
    for (const n of [...p.childNodes]) {
      if (n.nodeType !== 3 || !/[\p{L}\p{N}]/u.test(n.textContent)) continue; // separators (·, →) stay in both
      const w = document.createElement('span');
      w.lang = 'hi';
      n.replaceWith(w);
      w.append(n);
    }
  }
}
pairUp();
new MutationObserver(() => pairUp()).observe(document.body, { childList: true, subtree: true });
function setUi(l) {
  const h = document.documentElement;
  h.dataset.ui = h.lang = l;
  localStorage.setItem('munshi.lang', l); // same key the app reads (web/src/i18n.ts)
  document.querySelectorAll('[data-ui-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.uiLang === l)));
  stage(Number(range.value)); // the step's aria text follows the language (setUi first runs after range exists)
}
document.querySelectorAll('[data-ui-lang]').forEach((b) => b.addEventListener('click', () => setUi(b.dataset.uiLang)));

// Where a parsed entry lands in the worksheet. Keys match server/export.js sections.
const WHERE = {
  life_insurance: { hi: '80C · जीवन बीमा', en: '80C · Life insurance', ded: '80C' },
  tax_saving_investment: { hi: '80C · टैक्स बचत', en: '80C · Tax saving', ded: '80C' },
  tuition_fees: { hi: '80C · ट्यूशन फीस', en: '80C · Tuition fees', ded: '80C' },
  health_insurance: { hi: '80D · हेल्थ इंश्योरेंस', en: '80D · Health insurance', ded: '80D' },
  home_loan_interest: { hi: '24(b) · होम लोन ब्याज', en: '24(b) · Home loan interest', ded: '24b' },
  donation: { hi: '80G · दान', en: '80G · Donation', ded: '80G' },
  rent: { hi: 'किराया', en: 'Rent' },
  unsure: { hi: 'पक्का नहीं · CA से पूछें', en: 'Not sure · ask your CA' },
};
function where(e) {
  if (e.kind === 'loan_given' || e.kind === 'loan_repaid') return { hi: 'Schedule AL · (iv) दिया उधार', en: 'Schedule AL · (iv) Loans given', al: 'loans_given' };
  if (e.asset === 'FD') return { hi: 'Schedule AL · (i) बैंक जमा', en: 'Schedule AL · (i) Bank deposits', al: 'deposits' };
  if (e.asset === 'PPF') return { hi: '80C + (i) बैंक जमा', en: '80C + (i) Deposits', ded: '80C', al: 'deposits' };
  if (e.kind === 'income') return e.tax_category === 'interest_income' ? { hi: 'दूसरी आमदनी · ब्याज', en: 'Other income · Interest' } : { hi: 'आमदनी', en: 'Income' };
  if (e.kind === 'insurance_premium' && e.tax_category === 'life_insurance') return { ...WHERE.life_insurance, al: 'insurance_policies' };
  return WHERE[e.tax_category] ?? WHERE.unsure;
}

// ---------- Hero: the live sentence ----------
const EXAMPLES = [
  'LIC का प्रीमियम भरा, 24 हज़ार',
  'SBI mein dedh lakh ki FD karayi',
  'Suresh bhai ko 50 hazaar udhaar diye',
  'बेटे की फीस 35000 भरी',
  'Star Health ka premium 18 hazaar',
  'Lent Suresh bhai 50 thousand',
];
let parser = null;
const state = { entry: null, saved: false, savedEntries: [] };
const say = $('#say');
if (ui() === 'en') say.value = 'Paid LIC premium, 24 thousand'; // English visitors start on an English sentence

async function loadParser() {
  try {
    const [u, r] = await Promise.all([import('./parser/understand.js'), import('./parser/replies.js')]);
    parser = { understand: u.understand, readback: r.readback };
  } catch { parser = null; } // static host without the Munshi server: the first example stays as printed
}

function parse() {
  const text = say.value.trim();
  const r = parser?.understand(text);
  const e = r?.intent === 'log' ? r.entries[0] : null;
  state.entry = e; state.saved = false;
  setSave(false);
  if (!parser) return;
  if (!e) {
    $('#c-amt').textContent = '—';
    $('#c-where').innerHTML = bi('रकम नहीं मिली', 'No amount heard');
    $('#c-read').textContent = 'मुंशी: आवाज़ साफ़ नहीं आई, एक बार फिर बोलिए।';
    return;
  }
  const w = where(e);
  $('#c-amt').textContent = inr(e.amount) + (r.entries.length > 1 ? ` +${r.entries.length - 1}` : '');
  $('#c-where').innerHTML = bi(w.hi, w.en);
  $('#c-read').textContent = 'मुंशी: ' + parser.readback(r.entries);
  for (const c of document.querySelectorAll('.hero .chip')) { c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); }
  renderPaper();
}

function setSave(on) {
  const b = $('#c-save');
  b.setAttribute('aria-checked', String(on));
  $('#c-save-t').innerHTML = on ? 'सेव हो गया <span lang="en">Saved</span>' : 'हाँ, सेव करें <span lang="en">Yes, save</span>';
}
$('#c-save').addEventListener('click', () => {
  if (!state.entry) return;
  state.saved = !state.saved;
  setSave(state.saved);
  if (state.saved) state.savedEntries.push(state.entry);
  else state.savedEntries = state.savedEntries.filter((x) => x !== state.entry);
  renderBoard(where(state.entry).al);
  renderPaper();
});

let t;
say.addEventListener('input', () => { clearTimeout(t); t = setTimeout(parse, 250); });
let ex = 0;
$('#next').addEventListener('click', () => { ex = (ex + 1) % EXAMPLES.length; say.value = EXAMPLES[ex]; parse(); });

// Voice, where the browser has it. Chrome sends audio to its own speech service.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const mic = $('#mic');
  mic.hidden = false;
  let rec = null;
  mic.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new SR();
    rec.lang = 'hi-IN';
    rec.interimResults = true;
    $('#mic-t').innerHTML = 'सुन रहा हूँ… <span lang="en">Listening</span>';
    rec.onresult = (ev) => { say.value = [...ev.results].map((x) => x[0].transcript).join(' '); };
    rec.onend = () => { rec = null; $('#mic-t').innerHTML = 'बोलकर देखिए <span lang="en">Speak</span>'; parse(); };
    rec.onerror = rec.onend;
    rec.start();
  });
}

// ---------- How it works ----------
const STAGES = [
  { hi: 'पहले, बस बोलिए', en: 'First, just say it', body: 'WhatsApp पर voice note की तरह। हिंदी, Hinglish या English, एक ही वाक्य में।', bodyEn: 'Like a WhatsApp voice note. Hindi, Hinglish or English, in one sentence.',
    frag: `<div class="mic"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"/></svg></div>
      <p class="k" style="text-align:center">सुन रहा हूँ… · Listening</p><p class="bubble">"SBI में डेढ़ लाख की FD करवाई, 7 प्रतिशत, 2 साल"</p>` },
  { hi: 'फिर मुंशी पढ़कर सुनाता है', en: 'Then Munshi reads it back', body: 'रकम शब्दों में बोली जाती है, ताकि ग़लती तुरंत पकड़ में आए। "डेढ़ लाख" हमेशा ठीक 1,50,000 होता है।', bodyEn: 'The amount is read out in words, so a mistake is caught at once. "Dedh lakh" is always exactly 1,50,000.',
    frag: `<p class="k">अभी सेव नहीं हुआ · Not saved yet</p><div class="row"><span>SBI FD</span><span class="amt">₹1,50,000</span></div>
      <div class="row"><span class="k">7% · 2 साल · years</span><span class="tag">ब्याज की आमदनी</span></div>
      <p class="bubble">मुंशी: एक चीज़ मिली। SBI FD एक लाख पचास हज़ार रुपये, 7 प्रतिशत, 2 साल। सही है?</p>` },
  { hi: 'हाँ कहिए, या "हटा दो"', en: 'Say yes, or "remove it"', body: 'आपकी हाँ के बिना कुछ सेव नहीं होता। ग़लत हो तो बोलिए "फीस 35000 हटा दो", सिर्फ़ वही एंट्री हटती है।', bodyEn: 'Nothing is saved without your yes. If it is wrong, say "remove fees 35000" and only that entry goes.',
    frag: `<div class="row"><span>SBI FD</span><span class="amt">₹1,50,000</span></div><div class="row"><span>फीस · Fees</span><span><s>₹35,000</s></span></div>
      <div class="btns"><span>सही है, सेव करें</span><span>हटाएँ</span></div><p class="bubble">मुंशी: सेव कर दिया।</p>` },
  { hi: 'मार्च में, CA का पन्ना तैयार', en: 'In March, the CA worksheet is ready', body: 'Schedule AL के क्रम में संपत्ति और कर्ज़, 80C से 80G तक छूट, हर एंट्री के आगे रसीद का खाना। एक बटन: प्रिंट / PDF।', bodyEn: 'Assets and loans in Schedule AL order, deductions from 80C to 80G, a receipt box beside every entry. One button: Print / PDF.',
    frag: `<div class="crop"><img src="assets/app-pdf.jpg" width="1440" height="2968" alt="The printed Munshi CA worksheet, Part A: Schedule AL in Hindi with English" loading="lazy" decoding="async"></div>
      <div class="row"><span>कुल संपत्ति · Total assets</span><span class="amt" style="font-size:20px">₹57,64,000</span></div>` },
];
const range = $('#how-range');
function stage(i) {
  const s = STAGES[i], f = $('#how-frag');
  f.classList.add('fade');
  setTimeout(() => { f.innerHTML = s.frag; f.classList.remove('fade'); }, 150);
  $('#how-clause').innerHTML = bi(s.hi, s.en);
  $('#how-body').innerHTML = bi(s.body, s.bodyEn);
  range.value = i;
  range.style.setProperty('--p', `${(i / 3) * 100}%`);
  range.setAttribute('aria-valuetext', ui() === 'en' ? s.en : s.hi);
  document.querySelectorAll('#how-names li').forEach((li, j) => li.classList.toggle('on', j === i));
}
range.addEventListener('input', () => stage(Number(range.value)));
document.querySelectorAll('#how-names li').forEach((li, j) => li.addEventListener('click', () => stage(j)));
$('#how-frag').innerHTML = STAGES[0].frag;

// Steps advance by themselves while the section is on screen; Pause stops them.
const HOW_MS = 3500;
const how = { timer: 0, seen: false, paused: false, held: false };
const howTick = () => {
  clearTimeout(how.timer);
  if (!how.seen || how.paused || how.held || tour.on) return;
  how.timer = setTimeout(() => { stage((Number(range.value) + 1) % STAGES.length); howTick(); }, HOW_MS);
};
new IntersectionObserver(([e]) => { how.seen = e.isIntersecting; howTick(); }, { threshold: 0.45 }).observe($('.how'));
// A drag, arrow key or click on a step name restarts the wait, so the visitor's choice stays up for a while.
const howBump = () => { clearTimeout(how.timer); how.held = true; setTimeout(() => { how.held = false; howTick(); }, 6000); };
range.addEventListener('input', howBump);
$('#how-names').addEventListener('click', howBump);
$('#how-play').addEventListener('click', (e) => {
  how.paused = !how.paused;
  e.currentTarget.setAttribute('aria-pressed', String(how.paused));
  $('#how-play-t').innerHTML = how.paused ? 'चलाइए <span lang="en">Play</span>' : 'रोकिए <span lang="en">Pause</span>';
  how.held = false; howTick();
});

// ---------- Board: Schedule AL, sample family (numbers from the demo worksheet) ----------
const AL = [
  { key: 'property', hi: 'A. मकान / ज़मीन', en: 'Immovable property', who: '2BHK flat, Adajan, Surat · 395009', amt: 4500000, src: 'form', d: 'खरीद का दाम (cost), 2019। पता और पिनकोड Schedule AL के लिए ज़रूरी हैं। Cost, not today\'s value.' },
  { key: 'deposits', hi: '(i) बैंक जमा', en: 'Deposits in bank', who: 'SBI FD · Post Office PPF', amt: 200000, src: 'voice', d: 'FD ₹1,50,000 (SBI) + PPF ₹50,000 (Post Office). 31 मार्च तक पकी हुई FD इसमें नहीं गिनी जाती।' },
  { key: 'insurance_policies', hi: '(iii) बीमा पॉलिसी', en: 'Insurance policies', who: 'LIC', amt: 24000, src: 'voice', d: 'LIC प्रीमियम, 10-05-2025। यही प्रीमियम 80C में भी दिखता है।' },
  { key: 'loans_given', hi: '(iv) दिया हुआ उधार', en: 'Loans and advances given', who: 'Suresh bhai', amt: 30000, src: 'voice', d: '"सुरेश भाई को 50 हज़ार उधार दिए", फिर "20 हज़ार वापस"। मुंशी बाकी ₹30,000 लिखता है। Net of repayments.' },
  { key: 'cash', hi: '(v) हाथ में नकद', en: 'Cash in hand', who: 'घर पर · at home', amt: 40000, src: 'form', d: '31-03-2026 को घर में रखा नकद।' },
  { key: 'jewellery', hi: '(vi) गहने / सोना', en: 'Jewellery, bullion', who: 'Gold jewellery, 2018', amt: 320000, src: 'form', d: 'खरीद के दाम पर, आज के भाव पर नहीं। At cost, 05-11-2018.' },
  { key: 'vehicles', hi: '(viii) गाड़ी', en: 'Vehicles', who: 'Maruti car, 2022', amt: 650000, src: 'form', d: 'खरीद का दाम, 14-02-2022।' },
  { key: 'liabilities', hi: 'C. कर्ज़', en: 'Liabilities', who: 'HDFC home loan', amt: 1800000, src: 'form', liab: true, d: '31 मार्च को बाकी होम लोन। इसका ब्याज ₹1,40,000 धारा 24(b) में जाता है।' },
];
let open = 1;
function renderBoard(flashKey) {
  const extra = (k) => state.savedEntries.filter((e) => where(e).al === k).reduce((n, e) => n + (e.kind === 'loan_repaid' ? -e.amount : e.amount), 0);
  if (flashKey) open = AL.findIndex((r) => r.key === flashKey);
  $('#board').innerHTML = AL.map((r, i) => {
    const add = extra(r.key);
    return `<button type="button" role="listitem" class="brow${r.liab ? ' liab' : ''}${r.key === flashKey ? ' flash' : ''}" aria-expanded="${i === open}" data-i="${i}">
      <span class="n">${r.hi} <span class="w" lang="en">${r.en}</span></span><span class="w">${esc(r.who)}${add ? ` · +${bi('आपकी एंट्री', 'your entry')}` : ''}</span>
      <span class="a">${inr(r.amt + add)}</span><span class="s${r.src === 'voice' ? ' v' : ''}">${r.src === 'voice' ? 'बोलकर <span lang="en">voice</span>' : 'फ़ॉर्म <span lang="en">form</span>'}</span>
      <span class="d">${esc(r.d)}</span></button>`;
  }).join('');
  const assets = AL.filter((r) => !r.liab).reduce((n, r) => n + r.amt + extra(r.key), 0);
  const liab = AL.filter((r) => r.liab).reduce((n, r) => n + r.amt, 0);
  $('#board-sum').innerHTML = `<div><b>${inr(assets)}</b><span>${bi('कुल संपत्ति', 'Total assets')}</span></div>
    <div><b>${inr(liab)}</b><span>${bi('कुल कर्ज़', 'Total liabilities')}</span></div><div><b>${inr(assets - liab)}</b><span>${bi('संपत्ति माइनस कर्ज़', 'Net worth')}</span></div>`;
}
$('#board').addEventListener('click', (ev) => {
  const b = ev.target.closest('.brow');
  if (!b) return;
  open = Number(b.dataset.i) === open ? -1 : Number(b.dataset.i);
  renderBoard();
  $(`.brow[data-i="${b.dataset.i}"]`)?.focus();
});

// ---------- Features: the worksheet page ----------
const opt = { fy: '2025-26', lang: ui() === 'en' ? 'en' : 'hi', ppf: 0, drafts: false }; // the sample page opens in the visitor's language
document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === opt.lang)));
const DED = [
  { key: '80C', newNo: '§123', hi: 'जीवन बीमा, फीस, PPF', en: 'Life insurance, tuition, PPF', amt: 109000, cap: 150000 },
  { key: '80D', newNo: '§126', hi: 'हेल्थ इंश्योरेंस', en: 'Health insurance', amt: 18000, cap: 25000 },
  { key: '24b', label: '24(b)', newNo: '24(b)', hi: 'होम लोन ब्याज', en: 'Home loan interest', amt: 140000, cap: 200000 },
  { key: '80G', newNo: '80G', hi: 'दान', en: 'Donation', amt: 5100, cap: null },
];
function renderPaper() {
  const hi = opt.lang === 'hi', newAct = opt.fy === '2026-27';
  const L = (h, e) => (hi ? `${h}<span class="sub" lang="en">${e}</span>` : e);
  const mine = (k, saved) => (saved ? state.savedEntries : (opt.drafts && state.entry && !state.saved ? [state.entry] : []))
    .filter((e) => where(e).ded === k).reduce((n, e) => n + e.amount, 0);
  let flag = false;
  const rows = DED.map((d) => {
    const sec = newAct ? (d.newNo.startsWith('§') ? `${d.newNo} <span class="sub">(${d.key})</span>` : d.newNo) : (d.label ?? d.key);
    const total = d.amt + (d.key === '80C' ? opt.ppf : 0) + mine(d.key, true);
    const over = d.cap != null && total > d.cap;
    flag ||= over;
    const draft = mine(d.key, false);
    return `<tr class="${over ? 'over' : ''}"><td>${sec}</td><td>${L(d.hi, d.en)}</td><td class="num">${inr(total)}</td>
      <td class="num">${d.cap ? inr(d.cap) : '—'}</td><td class="num">${inr(d.cap ? Math.min(total, d.cap) : total)}</td></tr>` +
      (draft ? `<tr class="draft"><td></td><td>${L('draft: अभी सेव नहीं', 'draft: not saved yet')}</td><td class="num">${inr(draft)}</td><td></td><td></td></tr>` : '');
  }).join('');
  $('#paper').innerHTML = `<h3>${hi ? 'मुंशी — CA worksheet' : 'Munshi — CA worksheet'}</h3>
    <div class="meta"><span>${hi ? 'परिवार' : 'Family'}</span><span>Shah</span>
      <span>${newAct ? (hi ? 'टैक्स वर्ष' : 'Tax year') : 'FY'}</span><span>${newAct ? '2026-27 · Income-tax Act 2025' : '2025-26 · AY 2026-27'}</span>
      <span>${hi ? 'मूल्यांकन तिथि' : 'Valuation date'}</span><span>${newAct ? '31-03-2027' : '31-03-2026'}</span></div>
    <h4>${hi ? 'भाग B: छूट <span class="sub" lang="en">Part B: Deductions</span>' : 'Part B: Deductions'}</h4>
    <table><thead><tr><th>${hi ? 'धारा' : 'Section'}</th><th>${hi ? 'विवरण' : 'Particulars'}</th><th class="num">${hi ? 'दावा' : 'Claimed'}</th><th class="num">${hi ? 'सीमा' : 'Limit'}</th><th class="num">${hi ? 'मान्य' : 'Allowed'}</th></tr></thead>
    <tbody>${rows}</tbody></table>
    ${flag ? `<p class="flag">${hi ? 'सीमा से ज़्यादा: CA से पूछिए। <span class="sub" lang="en">Over the limit: ask your CA.</span>' : 'Over the limit: ask your CA.'}</p>` : ''}
    <p class="note">${hi ? 'यह टैक्स सलाह नहीं है: CA से confirm करें। <span class="sub" lang="en">Not tax advice: confirm with your CA.</span>' : 'This is not tax advice: confirm with your CA.'}</p>`;
}
function seg(attr, key) {
  document.querySelectorAll(`[${attr}]`).forEach((b) => b.addEventListener('click', () => {
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    opt[key] = b.getAttribute(attr);
    renderPaper();
  }));
}
seg('data-fy', 'fy');
seg('data-lang', 'lang');
$('#ppf').addEventListener('input', (e) => { opt.ppf = Number(e.target.value); $('#ppf-v').textContent = inr(opt.ppf); renderPaper(); });
$('#drafts').addEventListener('click', (e) => {
  opt.drafts = !opt.drafts;
  e.currentTarget.setAttribute('aria-checked', String(opt.drafts));
  renderPaper();
});

// ---------- FAQ (from the app's own Help page) ----------
const FAQ = [
  ['बोलकर एंट्री कैसे जोड़ें?', 'How do I add an entry by speaking?', 'माइक दबाइए और बोलिए, जैसे "LIC का प्रीमियम 24 हज़ार भरा"। या लिखकर भेजिए।', 'Tap the mic and say, for example, "paid LIC premium 24 thousand". Or type it and send.'],
  ['ग़लत एंट्री कैसे हटाएँ?', 'How do I remove a wrong entry?', 'सेव से पहले बोलिए "फीस 35000 हटा दो", या हटाएँ बटन दबाइए।', 'Before saving, say "remove fees 35000", or tap Remove.'],
  ['CA के लिए पन्ना कैसे निकालें?', 'How do I get the page for my CA?', 'टैक्स टैब में साल चुनिए, "प्रिंट / PDF" दबाइए, फिर "Save as PDF"। यह CA के लिए worksheet है, पोर्टल पर अपलोड होने वाली फ़ाइल नहीं।', 'In the Tax tab pick the year, tap "Print / PDF", then "Save as PDF". It is a worksheet for your CA, not a portal upload file.'],
  ['Schedule AL क्या है?', 'What is Schedule AL?', 'संपत्ति और कर्ज़ की सूची (ITR-2, ITR-3), जो कुल आमदनी ₹1 करोड़ से ज़्यादा होने पर चाहिए। दाम खरीद के (cost), 31 मार्च के हाल में।', 'The list of assets and liabilities (ITR-2, ITR-3) needed when total income is above ₹1 crore. At cost, as on 31 March.'],
  ['80C अब §123 क्यों?', 'Why does 80C now say §123?', 'नया Income-tax Act 2025, 1 अप्रैल 2026 से लागू है। FY 2025-26 के रिटर्न में पुराने नंबर ही चलते हैं, worksheet दोनों दिखाती है।', 'The Income-tax Act 2025 applies from 1 April 2026. FY 2025-26 returns still use old numbers; the worksheet shows both.'],
  ['मेरा डेटा कहाँ रहता है?', 'Where does my data live?', 'ऐप के अपने डेटाबेस में। कोई बैंक लॉगिन नहीं माँगा जाता। आवाज़ सिर्फ़ तब जाती है जब आप माइक दबाते हैं।', "In the app's own database. No bank login is ever asked for. Your voice is sent only when you press the mic."],
  ['क्या यह टैक्स भरता है?', 'Does it file my taxes?', 'नहीं। मुंशी सिर्फ़ हिसाब रखता है और CA के लिए पन्ना बनाता है। टैक्स का फ़ैसला आपका CA करेगा।', 'No. Munshi keeps records and prepares a page for your CA. Your CA decides on tax.'],
];
let q = 0;
const phone = matchMedia('(max-width: 760px)');
function renderFaq() {
  $('#qs').innerHTML = FAQ.map(([h, e, a, ae], i) => `<li><button type="button" aria-expanded="${i === q}" data-q="${i}"><span>${h}<span class="qe" lang="en">${e}</span></span>
    <span class="inl" ${i === q ? '' : 'hidden'}>${a}<span class="qe" lang="en">${ae}</span></span></button></li>`).join('');
  const a = $('#ans');
  a.classList.add('fade');
  setTimeout(() => { a.innerHTML = `${FAQ[q][2]}<span class="ae" lang="en">${FAQ[q][3]}</span>`; a.classList.remove('fade'); }, 120);
}
function pick(i, focus) {
  if (i === q) return;
  q = i; renderFaq();
  if (focus) $(`#qs [data-q="${i}"]`)?.focus();
}
$('#qs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(Number(b.dataset.q), true); });
$('#qs').addEventListener('mouseover', (e) => { const b = e.target.closest('button'); if (b && !phone.matches) pick(Number(b.dataset.q), false); });
$('#qs').addEventListener('focusin', (e) => { const b = e.target.closest('button'); if (b && !phone.matches && Number(b.dataset.q) !== q) pick(Number(b.dataset.q), true); });

// ---------- CTA: the app's own first screen ----------
let startLang = ui() === 'en' ? 'en' : 'hi';
document.querySelectorAll('[data-start-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.startLang === startLang)));
document.querySelectorAll('[data-start-lang]').forEach((b) => b.addEventListener('click', () => {
  b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  startLang = b.dataset.startLang;
}));
$('#start').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const name = $('#f-name').value.trim(), family = $('#f-family').value.trim();
  $('#f-err').hidden = !!name;
  if (!name) { $('#f-name').focus(); return; }
  localStorage.setItem('munshi.lang', startLang); // same key the app reads (web/src/i18n.ts)
  try {
    await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, family }) });
  } catch { /* no Munshi server here: the app will ask again */ }
  location.href = '/';
});

// ---------- Motion: entrances, staggered per section ----------
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const sec of document.querySelectorAll('main section')) {
  [...sec.querySelectorAll('h2, .en-sub, .body, .lead, .phones, .frag, .board, .board-sum, .paper, .seg, .rng, .proof-l li, .qs, .ans, .dlg, .switch')]
    .forEach((el, i) => { el.classList.add('rise'); el.style.setProperty('--d', `${Math.min(i, 6) * 75}ms`); });
}
const io = new IntersectionObserver((list) => {
  for (const en of list) if (en.isIntersecting) { en.target.classList.add('in', 'shown'); io.unobserve(en.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rise, .folio, .cta-h').forEach((el) => (reduce ? el.classList.add('in', 'shown') : io.observe(el)));

// ---------- Start ----------
setUi(ui());
renderBoard();
renderPaper();
renderFaq();
requestAnimationFrame(() => { $('.h1').classList.add('shown'); $('.hero').classList.add('ready'); });
loadParser().then(parse);

// ---------- Rows animate once; later re-renders stay still ----------
const boardEl = $('#board');
new MutationObserver(() => { if (boardEl.classList.contains('in')) setTimeout(() => boardEl.classList.add('played'), 1200); })
  .observe(boardEl, { attributes: true, attributeFilter: ['class'] });
const paperEl = $('#paper');
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { setTimeout(() => paperEl.classList.add('quiet'), 900); o.disconnect(); } }).observe(paperEl);

// ---------- Guided tour: each section on screen for a fixed time, running its own demo ----------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const click = (sel) => $(sel)?.click();
const typeInto = async (text) => { // types like a person, then parses
  say.value = '';
  for (const ch of text) { if (!tour.on) return; say.value += ch; await wait(reduce ? 0 : 45); }
  parse();
};
const STEPS = [
  { el: '.hero', ms: 9000, run: async () => { await typeInto('Star Health ka premium 18 hazaar'); await wait(2600); await typeInto('SBI mein dedh lakh ki FD karayi'); await wait(1400); if (!state.saved) click('#c-save'); } },
  { el: '.intro', ms: 6000 },
  { el: '.intro .phones', ms: 6000 },
  { el: '.how', ms: 9000, run: async () => { for (let i = 1; i < 4 && tour.on; i++) { await wait(2000); stage(i); } } },
  { el: '.board-s', ms: 8000, run: async () => { for (const i of [3, 7, 1]) { await wait(2200); if (!tour.on) return; open = i; renderBoard(); } } },
  { el: '.feat', ms: 9000, run: async () => {
      await wait(1500); click('[data-fy="2026-27"]'); await wait(2200); click(`[data-lang="${ui() === 'en' ? 'hi' : 'en'}"]`); await wait(2000);
      const p = $('#ppf'); p.value = 60000; p.dispatchEvent(new Event('input')); await wait(2000); click(`[data-lang="${ui() === 'en' ? 'en' : 'hi'}"]`); } },
  { el: '.proof', ms: 4000 },
  { el: '.faq', ms: 8000, run: async () => { for (const i of [3, 4, 5]) { await wait(2200); if (!tour.on) return; pick(i, false); } } },
  { el: '.cta', ms: 5000 },
];
const tour = { on: false, i: 0 };
const fill = $('#tour-fill');
function stopTour() {
  if (!tour.on) return;
  tour.on = false;
  $('#tour').hidden = true;
  document.documentElement.classList.remove('touring');
  fill.getAnimations().forEach((a) => a.cancel());
  $('#tour-go').focus({ preventScroll: true });
}
async function runTour() {
  tour.on = true;
  $('#tour').hidden = false;
  document.documentElement.classList.add('touring');
  $('#tour-stop').focus({ preventScroll: true });
  for (tour.i = 0; tour.i < STEPS.length && tour.on; tour.i++) {
    const s = STEPS[tour.i];
    $('#tour-step').textContent = `${tour.i + 1}/${STEPS.length}`;
    $(s.el).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    fill.getAnimations().forEach((a) => a.cancel());
    fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: s.ms, easing: 'linear', fill: 'forwards' });
    await Promise.all([wait(s.ms), s.run?.()]);
  }
  stopTour();
}
$('#tour-go').addEventListener('click', () => { if (!tour.on) runTour(); });
$('#tour-stop').addEventListener('click', stopTour);
// The visitor takes over the moment they scroll, touch or press a key.
for (const ev of ['wheel', 'touchstart']) addEventListener(ev, stopTour, { passive: true });
addEventListener('keydown', (e) => { if (tour.on && !e.target.closest?.('#tour-stop')) stopTour(); });

// ---------- The tour starts by itself a few seconds after load, unless the visitor is already using the page ----------
// Once per browser tab, so coming back to the page does not restart it.
const AUTO_S = 5;
if (!sessionStorage.getItem('munshi.tourAuto') && scrollY < 50 && !location.hash) {
  let left = AUTO_S, cancelled = false;
  const label = $('#tour-go-t');
  const original = label.innerHTML;
  const show = () => { label.innerHTML = `टूर ${left} सेकंड में <span lang="en">Tour starts in ${left}s</span>`; };
  const cancel = () => {
    if (cancelled) return;
    cancelled = true; clearInterval(tick); label.innerHTML = original;
    for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) removeEventListener(ev, cancel, true);
  };
  show();
  const tick = setInterval(() => {
    left -= 1;
    if (left > 0) return show();
    cancel();
    sessionStorage.setItem('munshi.tourAuto', '1');
    if (!tour.on && scrollY < 50) runTour();
  }, 1000);
  // Scrolling, typing, tapping or a click (the button included) cancels the countdown; the button's own click still starts the tour.
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, cancel, { capture: true, passive: true });
}
