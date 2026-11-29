import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'munshi-'));
const { default: app } = await import('../server/index.js');

const server = app.listen(0);
const base = `http://localhost:${server.address().port}/api/profile`;
const post = (body) => fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
test.after(() => server.close());

test('profile starts empty, saves, and reads back', async () => {
  assert.deepEqual(await (await fetch(base)).json(), { name: null, family: null });
  const res = await post({ name: '  Ramesh ', family: 'Sunita, Aman' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { name: 'Ramesh', family: 'Sunita, Aman' });
  assert.deepEqual(await (await fetch(base)).json(), { name: 'Ramesh', family: 'Sunita, Aman' });
});

test('bad names are rejected and nothing is overwritten', async () => {
  assert.equal((await post({ name: '   ', family: '' })).status, 400);
  assert.equal((await post({ name: 'a'.repeat(41), family: '' })).status, 400);
  assert.equal((await post({ name: 'Ok', family: 'b'.repeat(41) })).status, 400);
  assert.equal((await post({ name: 'Ok' })).status, 400);
  assert.equal((await (await fetch(base)).json()).name, 'Ramesh');
});
