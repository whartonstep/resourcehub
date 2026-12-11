// Run with: node editor/test/test.mjs   (no network; GitHub is mocked)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../src/index.js';
import { parseFile, serialize, upsert, cleanLinks, cleanDate, validateFields } from '../src/events.js';

const live = fs.readFileSync(new URL('../../events.js', import.meta.url), 'utf8');
let passed = 0;
const t = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; console.log('ok  ', name); }, e => { console.error('FAIL', name, '\n', e); process.exitCode = 1; });
const throwsEdit = (fn, re) => assert.throws(fn, e => e.name === 'EditError' && (!re || re.test(e.message)));

const { head, programs, committees } = parseFile(live);

await t('round trip is byte identical', () => assert.equal(serialize(head, programs), live));
await t('committees read from file', () => assert.ok(committees.includes('ap') && committees.includes('internal')));
await t('hand-reformatted file is refused', () => throwsEdit(() => parseFile(live.replace('"id"', '"id" ')), /reformatted|strict JSON/));
await t('old JS-style file is refused', () => throwsEdit(() => parseFile(head + "const PROGRAMS = [ { title: 'x' } ];\n"), /strict JSON/));

await t('editing one field is a one-line diff', () => {
  const id = programs.find(p => p.title === 'Welcome Back Kickoff Meeting').id;
  const r = upsert(programs, committees, id, { where: 'JMHH 250' });
  const a = live.split('\n'), b = serialize(head, r.programs).split('\n');
  assert.equal(a.length, b.length);
  assert.equal(a.filter((l, i) => l !== b[i]).length, 1);
});
await t('clearing a field removes it', () => {
  const id = programs.find(p => p.title === 'Welcome Back Kickoff Meeting').id;
  const r = upsert(programs, committees, id, { why: '' });
  assert.ok(!('why' in r.program));
});
await t('new event gets id, defaults, and is appended', () => {
  const r = upsert(programs, committees, null, { title: 'Test Mixer', committee: 'social', date: '2027-02-10', when: 'Wed, Feb 10, 6 pm' });
  assert.equal(r.program.id, '2027-02-10-test-mixer'); assert.equal(r.program.stage, 1);
  assert.equal(r.programs.length, programs.length + 1);
});
await t('duplicate title+date is refused', () => throwsEdit(() => upsert(programs, committees, null, { title: 'winter whartonland', committee: 'social', date: '2026-12-05' }), /already exists/));
await t('note is stored escaped', () => {
  const id = programs[0].id;
  assert.equal(upsert(programs, committees, id, { note: 'Bring ID & a friend' }).program.note, 'Bring ID &amp; a friend');
});
await t('members cannot set image or public', () => {
  const id = programs[0].id;
  const r = upsert(programs, committees, id, { image: ['x', 'y'], public: false, id: 'hacked' });
  assert.equal(r.program.id, id); assert.deepEqual(r.program.image, programs[0].image); assert.equal(r.program.public, programs[0].public);
});

await t('rejects javascript: / http: / quotes / spaces in links', () => {
  for (const u of ['javascript:alert(1)', 'http://x.com', 'https://x.com/a"onmouseover="x', 'https://x.com/a b', 'https://x.com/<s>', 'data:text/html,hi', 'not a url'])
    throwsEdit(() => cleanLinks([['Go', u]]));
});
await t('accepts a normal https link and internal flag', () => assert.deepEqual(cleanLinks([['Form', 'https://forms.gle/abc', 'internal']]), [['Form', 'https://forms.gle/abc', 'internal']]));
await t('rejects fake dates and out-of-range years', () => { for (const d of ['2027-02-30', '2027-13-01', 'tomorrow', '2027-1-1', '1999-01-01']) throwsEdit(() => cleanDate(d)); });
await t('rejects unknown committee, bad stage, HTML, oversize', () => {
  throwsEdit(() => validateFields({ committee: 'hackers' }, committees));
  for (const s of [0, 6, 2.5, 'x']) throwsEdit(() => validateFields({ stage: s }, committees));
  throwsEdit(() => validateFields({ title: '<img src=x onerror=alert(1)>' }, committees));
  throwsEdit(() => validateFields({ title: 'x'.repeat(121) }, committees));
  throwsEdit(() => validateFields({ blurb: 'a'.repeat(3001) }, committees));
});

// ---- Worker with mocked GitHub ----
const env = {
  ALLOWED_ORIGINS: 'https://whartonstep.github.io', REPO: 'o/r', BRANCH: 'main', GITHUB_TOKEN: 't',
  EDITORS: JSON.stringify({ Nicolas: 'adminpw', Jane: 'janepw' }), ADMINS: 'Nicolas',
  AUTH_LIMITER: { limit: async () => ({ success: true }) }
};
const ctx = { waitUntil: p => p };
let file, sha, commits, conflictOnce, writes;
const reset = () => { file = live; sha = 's1'; commits = [{ sha: 'c2', commit: { message: 'Event editor (Jane): added "X"' } }, { sha: 'c1', commit: { message: 'older' } }]; conflictOnce = false; writes = []; };
const enc = s => Buffer.from(s, 'utf8').toString('base64');
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url); const res = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
  if (u.pathname.endsWith('/contents/events.js') && !init.method) {
    const ref = u.searchParams.get('ref');
    return res({ content: enc(ref === 'c1' ? live.replace('Day of Service', 'Day of Service OLD') : file), sha });
  }
  if (u.pathname.endsWith('/contents/events.js') && init.method === 'PUT') {
    if (conflictOnce) { conflictOnce = false; file = file + ''; sha = 's2'; return res({}, 409); }
    const b = JSON.parse(init.body); writes.push(b); file = Buffer.from(b.content, 'base64').toString('utf8'); sha = 'sNew'; return res({});
  }
  if (u.pathname.endsWith('/commits')) return res(commits);
  return res({}, 404);
};
const call = (body, origin = 'https://whartonstep.github.io') =>
  worker.fetch(new Request('https://w/', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env, ctx);
const j = async r => ({ status: r.status, ...(await r.json()) });
const A = { name: 'Nicolas', password: 'adminpw' }, M = { name: 'jane', password: 'janepw' };

await t('wrong origin blocked', async () => { reset(); assert.equal((await call({ ...A, action: 'login' }, 'https://evil.com')).status, 403); });
await t('wrong password / unknown name rejected', async () => {
  reset();
  assert.equal((await call({ name: 'Nicolas', password: 'nope', action: 'login' })).status, 401);
  assert.equal((await call({ name: 'Bob', password: 'adminpw', action: 'login' })).status, 401);
  assert.equal((await call({ action: 'list' })).status, 401);
});
await t('broken EDITORS secret is reported as a setup problem', async () => {
  reset(); const saved = env.EDITORS;
  for (const bad of ['', '{"Nicolas": "pw",}', '["a"]', '{}', undefined]) { env.EDITORS = bad; const r = await call({ ...A, action: 'login' }); assert.equal(r.status, 500); assert.match((await r.json()).error, /EDITORS/); }
  env.EDITORS = saved;
});
await t('login: member vs admin (name case-insensitive)', async () => {
  reset();
  assert.equal((await j(await call({ ...M, action: 'login' }))).admin, false);
  assert.equal((await j(await call({ ...A, action: 'login' }))).admin, true);
});
await t('member save commits one event change with editor name', async () => {
  reset();
  const id = programs.find(p => p.title === 'Welcome Back Kickoff Meeting').id;
  const r = await j(await call({ ...M, action: 'save', id, event: { where: 'JMHH 250', stage: 4 } }));
  assert.equal(r.status, 200); assert.equal(writes.length, 1);
  assert.match(writes[0].message, /^Event editor \(Jane\): edited "Welcome Back Kickoff Meeting"$/);
  assert.equal(parseFile(file).programs.find(p => p.id === id).where, 'JMHH 250');
});
await t('save retries once on conflict and still applies', async () => {
  reset(); conflictOnce = true;
  const r = await j(await call({ ...M, action: 'save', id: null, event: { title: 'Retry Event', committee: 'ap' } }));
  assert.equal(r.status, 200); assert.equal(writes.length, 1); assert.ok(parseFile(file).programs.some(p => p.title === 'Retry Event'));
});
await t('invalid save does not write', async () => {
  reset();
  const r = await j(await call({ ...M, action: 'save', id: null, event: { title: 'Bad', committee: 'ap', links: [['x', 'javascript:alert(1)']] } }));
  assert.equal(r.status, 400); assert.equal(writes.length, 0);
});
await t('member cannot delete or undo; admin can', async () => {
  reset();
  const id = programs[0].id;
  assert.equal((await call({ ...M, action: 'delete', id })).status, 403);
  assert.equal((await call({ ...M, action: 'undo' })).status, 403);
  assert.equal(writes.length, 0);
  const d = await j(await call({ ...A, action: 'delete', id }));
  assert.equal(d.status, 200); assert.ok(!parseFile(file).programs.some(p => p.id === id));
});
await t('undo restores previous version only when latest is an editor commit', async () => {
  reset();
  const u = await j(await call({ ...A, action: 'undo' }));
  assert.equal(u.status, 200); assert.match(file, /Day of Service OLD/);
  reset(); commits[0].commit.message = 'Add Next Gen (manual)';
  assert.equal((await call({ ...A, action: 'undo' })).status, 409); assert.equal(writes.length, 0);
});
await t('hand-broken file: save refuses and does not write', async () => {
  reset(); file = head + "const PROGRAMS = [ { title: 'x' } ];\n";
  const r = await j(await call({ ...M, action: 'save', id: null, event: { title: 'Z', committee: 'ap' } }));
  assert.equal(r.status, 400); assert.equal(writes.length, 0);
});

console.log(`\n${passed} passed`);
