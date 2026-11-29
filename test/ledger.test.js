import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'munshi-'));
const { saveDrafts, confirm, list } = await import('../server/ledger.js');
const { getSetting } = await import('../server/db.js');
const { readback, category } = await import('../server/replies.js');

const lic = { kind: 'insurance_premium', amount: 24000, institution: 'LIC', person: null, tax_category: 'life_insurance', asset: null, rate: null, tenure_months: null };
const fd = { kind: 'new_asset', amount: 150000, institution: 'SBI', person: null, tax_category: 'interest_income', asset: 'FD', rate: 7, tenure_months: 36 };

test('save, confirm, list; a second save drops unconfirmed drafts', () => {
  saveDrafts([lic], "old");
  const rows = saveDrafts([lic, fd], 'Round 1');
  assert.deepEqual(getSetting('pending'), rows.map((r) => r.id));
  assert.equal(rows.length, 2);
  assert.equal(confirm(rows.map((r) => r.id)), 2);
  assert.deepEqual(getSetting('pending'), []);
  const out = list();
  assert.deepEqual(out.map((e) => e.amount).sort((a, b) => a - b), [24000, 150000]);
  assert.equal(out.length, 2); // the first draft was dropped, not kept
  assert.equal(out.find((e) => e.institution === 'SBI').tenure_months, 36);
});

test('replies', () => {
  assert.equal(readback([lic, fd]), 'दो चीज़ें मिलीं। LIC प्रीमियम 24 हज़ार, SBI FD डेढ़ लाख, 7 प्रतिशत, 3 साल। सही है?');
  assert.equal(category('unsure'), 'कैटेगरी पक्की नहीं');
  assert.equal(category('none'), '');
});
