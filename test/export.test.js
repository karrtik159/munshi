import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'munshi-'));
const { default: app } = await import('../server/index.js');

const server = app.listen(0);
const base = `http://localhost:${server.address().port}/api`;
const post = (url, body) => fetch(`${base}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const say = async (text) => { await (await post('/understand', { text })).json(); await post('/understand', { text: 'haan' }); };
const sheet = async (q) => (await fetch(`${base}/worksheet?${q}`)).json();
const sec = (ws, key) => ws.sections.find((s) => s.key === key);
const asset = { kind: 'property', description: 'Flat', cost: 4500000, date: '2025-06-01', address: 'MG Road', pincode: '395007' };
test.after(() => server.close());

test('spoken LIC premium and FD land in 80C, insurance and deposits', async () => {
  await say('LIC premium 24 hazaar');
  await say('SBI mein dedh lakh ki FD');
  const ws = await sheet('fy=2026-27');
  assert.equal(ws.act, '2025');
  assert.equal(sec(ws, '80C').total, 24000);
  assert.equal(sec(ws, '80C').new_section, '123');
  assert.equal(sec(ws, 'insurance_policies').total, 24000);
  assert.equal(sec(ws, 'deposits').total, 150000);
  assert.equal(sec(ws, 'rent').rows.length, 0); // empty sections stay
  const prem = sec(ws, 'insurance_policies').rows[0];
  assert.equal(prem.item_en, 'Life insurance premium');
  assert.equal(prem.item, prem.item_en);
  assert.match(prem.item_hi, /बीमा/);
  assert.ok(ws.notes.every((n) => n.hi && n.en));
});

test('FY filter excludes entries outside the period', async () => {
  const ws = await sheet('fy=2025-26');
  assert.equal(ws.act, '1961');
  assert.equal(ws.ay, '2026-27');
  assert.equal(sec(ws, '80C').total, 0);
  assert.equal(sec(ws, 'deposits').total, 0);
});

test('loans: given minus repaid, per person, positive only', async () => {
  await say('Suresh ko 50 hazaar udhaar diye');
  await say('Suresh ne 20 hazaar wapas kiye');
  const loans = sec(await sheet('fy=2026-27'), 'loans_given');
  const row = loans.rows.find((r) => r.who.startsWith('Suresh'));
  assert.equal(row?.amount, 30000);
});

test('bad fy is 400', async () => {
  for (const fy of ['2025', '2025-27', 'abcd-ef']) assert.equal((await fetch(`${base}/worksheet?fy=${fy}`)).status, 400);
});

test('assets: validation, list in worksheet, delete', async () => {
  const future = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
  for (const bad of [{ ...asset, pincode: '012345' }, { ...asset, date: future }, { ...asset, kind: 'boat' }, { ...asset, cost: 1.5 }, { ...asset, description: '' }]) {
    assert.equal((await post('/assets', bad)).status, 400);
  }
  const res = await post('/assets', asset);
  assert.equal(res.status, 201);
  const made = await res.json();
  assert.equal(made.cost, 4500000);
  const prop = sec(await sheet('fy=2025-26'), 'property');
  assert.equal(prop.total, 4500000);
  assert.match(prop.rows[0].item, /395007/);
  assert.equal((await fetch(`${base}/assets/${made.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await fetch(`${base}/assets/${made.id}`, { method: 'DELETE' })).status, 404);
});

test('backup, then import: new rows are added once, then all duplicates', async () => {
  const mine = await (await fetch(`${base}/backup`)).json();
  assert.equal(mine.app, 'munshi');
  assert.ok(mine.entries.length >= 4);
  const same = await (await post('/import', { backup: mine, commit: true })).json();
  assert.equal(same.added, 0);
  assert.equal(same.duplicates, mine.entries.length + mine.assets.length);

  const other = { ...mine, entries: [{ kind: 'expense', amount_paise: 123400, entry_date: '2025-07-01', tax_category: 'donation', person: null, details: '{}' }], assets: [{ ...asset, description: 'Plot' }] };
  const preview = await (await post('/import', { backup: other })).json();
  assert.deepEqual(preview, { entries: 1, assets: 1, duplicates: 0, added: 0 });
  assert.equal((await (await fetch(`${base}/assets`)).json()).length, 0);
  const done = await (await post('/import', { backup: other, commit: true })).json();
  assert.equal(done.added, 2);
  assert.equal((await (await post('/import', { backup: other, commit: true })).json()).duplicates, 2);
  assert.equal(sec(await sheet('fy=2025-26'), '80G').total, 1234);
});

test('malformed backup is 400 and writes nothing', async () => {
  const before = await (await fetch(`${base}/backup`)).json();
  const good = { kind: 'expense', amount_paise: 100, entry_date: '2025-08-01' };
  const bads = [
    { app: 'other', version: 1, entries: [], assets: [] },
    { app: 'munshi', version: 1, entries: [{ ...good, amount_paise: 1.5 }], assets: [] },
    { app: 'munshi', version: 1, entries: [{ ...good, entry_date: '2025-02-30' }], assets: [] },
    { app: 'munshi', version: 1, entries: [good, { ...good, kind: 'nope' }], assets: [] },
    { app: 'munshi', version: 1, entries: [good], assets: [{ ...asset, pincode: 'x' }] },
  ];
  for (const backup of bads) assert.equal((await post('/import', { backup, commit: true })).status, 400);
  const err = await (await post('/import', { backup: bads[3], commit: true })).json();
  assert.match(err.error, /entries\[1\]/);
  const after = await (await fetch(`${base}/backup`)).json();
  assert.equal(after.entries.length, before.entries.length);
});

test('deposits: an FD bought earlier is still listed on 31 March; a matured one is not', async () => {
  const fd = (date, months, paise) => ({ kind: 'new_asset', amount_paise: paise, entry_date: date, tax_category: 'interest_income', institution: 'SBI', details: JSON.stringify({ asset: 'FD', tenure_months: months }) });
  const backup = { app: 'munshi', version: 1, entries: [fd('2023-06-01', 36, 777700), fd('2023-06-01', 12, 888800)], assets: [] };
  assert.equal((await post('/import', { backup, commit: true })).status, 200);
  const ws = await (await fetch(`${base}/worksheet?fy=2025-26`)).json();
  const amounts = ws.sections.find((s) => s.key === 'deposits').rows.map((r) => r.amount);
  assert.ok(amounts.includes(7777) && !amounts.includes(8888));
});
