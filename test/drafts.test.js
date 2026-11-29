import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'munshi-'));
const { default: app } = await import('../server/index.js');

const server = app.listen(0);
const base = `http://localhost:${server.address().port}/api`;
const understand = (text) => fetch(`${base}/understand`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) }).then((r) => r.json());
test.after(() => server.close());

test('DELETE /api/drafts clears pending, so a later "haan" saves nothing', async () => {
  const before = await (await fetch(`${base}/entries`)).json();
  const logged = await understand('Suresh bhai ko 50 hazaar udhaar diye');
  assert.equal(logged.intent, 'log');
  assert.deepEqual(await (await fetch(`${base}/drafts`, { method: 'DELETE' })).json(), { ok: true });
  const yes = await understand('haan');
  assert.equal(yes.intent, 'yes');
  assert.equal(yes.say, 'अभी सेव करने को कुछ नहीं है।');
  assert.deepEqual(await (await fetch(`${base}/entries`)).json(), before);
});
