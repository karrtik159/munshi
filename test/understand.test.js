import test from 'node:test';
import assert from 'node:assert/strict';
import { understand } from '../server/understand.js';

const logOf = (text, n, expected) => {
  const r = understand(text);
  assert.equal(r.intent, 'log', text);
  assert.equal(r.entries.length, n, text);
  expected.forEach((e, i) => {
    for (const [k, v] of Object.entries(e)) assert.equal(r.entries[i][k], v, `${text} -> entry ${i} ${k}`);
  });
};
const LIC = { kind: 'insurance_premium', amount: 24000, institution: 'LIC', tax_category: 'life_insurance' };

test('Round 1 sentence: two entries', () => {
  logOf('Aaj LIC ka premium bhara 24 hazaar, aur SBI mein dedh lakh ki FD karayi, 7 percent, teen saal.', 2, [
    LIC,
    { kind: 'new_asset', amount: 150000, institution: 'SBI', tax_category: 'interest_income', asset: 'FD', rate: 7, tenure_months: 36 },
  ]);
});

test('Devanagari LIC premium', () => logOf('आज एलआईसी का प्रीमियम भरा 24 हज़ार', 1, [LIC]));
test('insurer decides the category of a generic premium', () => {
  logOf('Star Health ka premium 18 hazaar', 1, [{ kind: 'insurance_premium', amount: 18000, institution: 'Star Health', tax_category: 'health_insurance' }]);
  logOf('premium bhara 5000', 1, [{ kind: 'insurance_premium', amount: 5000, tax_category: 'unsure' }]);
});
test('amount after a comma merges into the clause before', () => logOf('Aaj LIC ka premium bhara, 24 hazaar', 1, [LIC]));

test('loans and persons', () => {
  logOf('Suresh ko 50 hazaar udhaar diye', 1, [{ kind: 'loan_given', amount: 50000, person: 'Suresh' }]);
  logOf('Suresh bhai ko 50 hazaar udhaar diye', 1, [{ kind: 'loan_given', amount: 50000, person: 'Suresh bhai' }]);
  logOf('Suresh ne 20 hazaar udhaar wapas kiye', 1, [{ kind: 'loan_repaid', amount: 20000, person: 'Suresh' }]);
  logOf('Lent Suresh bhai 50 thousand', 1, [{ kind: 'loan_given', amount: 50000, person: 'Suresh bhai' }]);
  logOf('Suresh repaid 20 thousand', 1, [{ kind: 'loan_repaid', amount: 20000 }]);
});

test('home loan interest beats byaaj', () =>
  logOf('home loan ka byaaj 1 lakh bhara', 1, [{ kind: 'expense', amount: 100000, tax_category: 'home_loan_interest' }]));

test('health checkup is not health insurance', () =>
  logOf('health checkup ka bill 3 hazaar', 1, [{ kind: 'expense', amount: 3000, tax_category: 'unsure' }]));

test('yes', () => {
  for (const t of ['haan', 'हाँ, सही है ना', 'हाँ जी, बिल्कुल सही है']) assert.deepEqual(understand(t), { intent: 'yes', entries: [] }, t);
});

test('no', () => {
  for (const t of ['nahi', 'na, galat hai']) assert.deepEqual(understand(t), { intent: 'no', entries: [] }, t);
});

test('unclear', () => {
  for (const t of ['', 'hmm']) assert.deepEqual(understand(t), { intent: 'unclear', entries: [] }, t);
});
