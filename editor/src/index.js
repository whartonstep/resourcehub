// Event editor for the STEP Internal Resource Hub.
// Signed-in board members add or edit events from the hub; this Worker validates the change and commits it to
// events.js on GitHub. Setup steps are in editor/README.md.

import { EditError, parseFile, serialize, upsert, removeEvent, sniffImage, cleanAlt, flyerPath, setImage, MAX_FLYER_BYTES } from './events.js';

const FILE = 'events.js';
const MSG_PREFIX = 'Event editor';

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}

// ---- sign-in ----

const sha256 = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
async function sameSecret(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

// EDITORS is a secret: {"Nicolas": "password", "Jane": "password"}. ADMINS (a var) lists who may delete and undo.
async function signIn(body, env) {
  let editors;
  try { editors = JSON.parse(env.EDITORS || ''); } catch (e) { editors = null; }
  // A broken or missing EDITORS secret is a setup problem, not a wrong password, so say so
  if (!editors || typeof editors !== 'object' || Array.isArray(editors) || !Object.keys(editors).length) return 'misconfigured';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  // Always run a comparison so a wrong name and a wrong password take the same time
  const key = Object.keys(editors).find(k => k.toLowerCase() === name.toLowerCase());
  const ok = await sameSecret(password, key ? String(editors[key]) : '\u0000no-such-user');
  if (!key || !ok) return null;
  const admins = (env.ADMINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return { name: key, admin: admins.includes(key.toLowerCase()) };
}

// ---- GitHub ----

const b64decode = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
const b64encode = s => { let bin = ''; for (const b of new TextEncoder().encode(s)) bin += String.fromCharCode(b); return btoa(bin); };

async function gh(env, path, init = {}) {
  const r = await fetch(`https://api.github.com/repos/${env.REPO}/${path}`, {
    ...init,
    headers: {
      'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github+json',
      'User-Agent': 'step-hub-editor',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {})
    }
  });
  return r;
}

async function readFile(env, ref) {
  const r = await gh(env, `contents/${FILE}?ref=${encodeURIComponent(ref || env.BRANCH)}`);
  if (!r.ok) throw new Error('GitHub read failed: ' + r.status);
  const j = await r.json();
  return { text: b64decode(j.content), sha: j.sha };
}

async function writeFile(env, text, sha, message) {
  return gh(env, `contents/${FILE}`, {
    method: 'PUT',
    body: JSON.stringify({ message, content: b64encode(text), sha, branch: env.BRANCH })
  });
}

// Read, change, write. If the file changed under us (409/422), read it again and reapply the same change once.
async function commitChange(env, makeChange, makeMessage) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { text, sha } = await readFile(env);
    const parsed = parseFile(text);
    const result = makeChange(parsed);
    const w = await writeFile(env, serialize(parsed.head, result.programs), sha, makeMessage(result));
    if (w.ok) return result;
    if (w.status !== 409 && w.status !== 422) throw new Error('GitHub write failed: ' + w.status);
  }
  throw new EditError('Someone else saved at the same moment. Try again.');
}

// ---- alerts ----

async function alertOwner(env, subject, text) {
  if (!env.RESEND_API_KEY || !env.ALERT_EMAIL) return;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'STEP Hub Editor <onboarding@resend.dev>', to: [env.ALERT_EMAIL], subject, text })
    });
  } catch (e) { console.error('alert failed', String(e)); }
}

// ---- request handling ----

export default {
  // Yearly reminder (cron in wrangler.jsonc): the GitHub token expires about Dec 11, 2027
  async scheduled(event, env, ctx) {
    ctx.waitUntil(alertOwner(env, 'Renew the hub editor GitHub token (expires about Dec 11)',
      "The GitHub token behind the STEP hub event editor expires around Dec 11, 2027. After it expires, board members' edits stop saving.\n\nTo renew: make a new fine-grained token (only the resourcehub repo, Contents: read and write), then from the editor/ folder run: npx wrangler secret put GITHUB_TOKEN\n\nSteps are in editor/README.md. If you renewed it already, you can ignore this."));
  },

  async fetch(request, env, ctx) {
    const headers = cors(request.headers.get('Origin'), env);
    if (!headers) return json({ error: 'Not allowed.' }, 403, {});
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, headers);

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.AUTH_LIMITER.limit({ key: ip });
    if (!success) return json({ error: 'Too many tries. Wait a minute and try again.' }, 429, headers);

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'Bad request.' }, 400, headers); }
    if (!body || typeof body !== 'object') return json({ error: 'Bad request.' }, 400, headers);

    const user = await signIn(body, env);
    if (user === 'misconfigured') return json({ error: "Logins aren't set up correctly on the server (the EDITORS secret is missing or isn't valid JSON). Tell Nicolas." }, 500, headers);
    if (!user) return json({ error: 'Wrong name or password.' }, 401, headers);

    try {
      switch (body.action) {
        case 'login':
          return json({ ok: true, name: user.name, admin: user.admin }, 200, headers);

        // Fresh copy of the events straight from GitHub (the hub's own copy can be a few minutes behind)
        case 'list': {
          const { text } = await readFile(env);
          const { programs, committees } = parseFile(text);
          return json({ ok: true, programs, committees, admin: user.admin }, 200, headers);
        }

        case 'save': {
          const id = typeof body.id === 'string' && body.id ? body.id : null;
          const result = await commitChange(env,
            ({ programs, committees }) => upsert(programs, committees, id, body.event),
            r => `${MSG_PREFIX} (${user.name}): ${r.action} "${r.program.title}"`);
          ctx.waitUntil(alertOwner(env, `Hub event ${result.action}: ${result.program.title}`,
            `${user.name} ${result.action} "${result.program.title}" (${result.program.when || 'no date'}) on the hub.\n\nSee the commit history for ${env.REPO} (${FILE}) for the exact change. Undo it from the editor if it's wrong.`));
          return json({ ok: true, action: result.action, program: result.program, programs: result.programs }, 200, headers);
        }

        // Flyer upload: the image goes to images/ (named from the event, never from the uploader), then the event points at it
        case 'flyer': {
          const id = typeof body.id === 'string' ? body.id : '';
          const alt = cleanAlt(body.alt);
          if (typeof body.image !== 'string' || body.image.length > MAX_FLYER_BYTES * 1.4) throw new EditError('That image is too large. Use one under 1.5 MB.');
          let bytes;
          try { bytes = Uint8Array.from(atob(body.image), c => c.charCodeAt(0)); } catch (e) { throw new EditError('That image could not be read.'); }
          if (bytes.length > MAX_FLYER_BYTES) throw new EditError('That image is too large. Use one under 1.5 MB.');
          const ext = sniffImage(bytes);
          if (!ext) throw new EditError('Only PNG, JPG, or WebP images are allowed.');

          const { text } = await readFile(env);
          const ev = parseFile(text).programs.find(p => p.id === id);
          if (!ev) throw new EditError('That event no longer exists. Reload the page.');
          const path = flyerPath(ev, ext);

          // Replacing a flyer at the same path needs the old file's sha
          const existing = await gh(env, `contents/${path}?ref=${encodeURIComponent(env.BRANCH)}`);
          const sha = existing.ok ? (await existing.json()).sha : undefined;
          const put = await gh(env, `contents/${path}`, {
            method: 'PUT',
            body: JSON.stringify({ message: `${MSG_PREFIX} (${user.name}): flyer for "${ev.title}"`, content: body.image, branch: env.BRANCH, ...(sha ? { sha } : {}) })
          });
          if (!put.ok) throw new Error('GitHub image write failed: ' + put.status);

          const result = await commitChange(env,
            ({ programs }) => setImage(programs, id, path, alt),
            r => `${MSG_PREFIX} (${user.name}): flyer added to "${r.program.title}"`);
          ctx.waitUntil(alertOwner(env, `Hub flyer uploaded: ${result.program.title}`,
            `${user.name} uploaded a flyer for "${result.program.title}".\n\nSee it: ${(env.HUB_URL || '').replace(/\/?$/, '/')}${path}\n\nTo remove it, ask Claude Code to delete ${path} and the event's image.`));
          return json({ ok: true, action: 'flyer', program: result.program, programs: result.programs }, 200, headers);
        }

        case 'delete': {
          if (!user.admin) return json({ error: 'Only admins can delete events.' }, 403, headers);
          const id = typeof body.id === 'string' ? body.id : '';
          const result = await commitChange(env,
            ({ programs }) => removeEvent(programs, id),
            r => `${MSG_PREFIX} (${user.name}): deleted "${r.program.title}"`);
          ctx.waitUntil(alertOwner(env, `Hub event deleted: ${result.program.title}`, `${user.name} deleted "${result.program.title}".`));
          return json({ ok: true, action: 'deleted', programs: result.programs }, 200, headers);
        }

        // Undo the most recent change, but only if the editor made it (never undo a hand-made commit)
        case 'undo': {
          if (!user.admin) return json({ error: 'Only admins can undo.' }, 403, headers);
          const r = await gh(env, `commits?path=${FILE}&sha=${encodeURIComponent(env.BRANCH)}&per_page=2`);
          if (!r.ok) throw new Error('GitHub read failed: ' + r.status);
          const [latest, previous] = await r.json();
          if (!latest || !previous || !latest.commit.message.startsWith(MSG_PREFIX)) {
            return json({ error: 'The latest change to events.js was not made by the editor, so there is nothing safe to undo.' }, 409, headers);
          }
          const [{ sha }, old] = await Promise.all([readFile(env), readFile(env, previous.sha)]);
          const w = await writeFile(env, old.text, sha, `${MSG_PREFIX} (${user.name}): undo "${latest.commit.message.split('\n')[0]}"`);
          if (!w.ok) throw new Error('GitHub write failed: ' + w.status);
          ctx.waitUntil(alertOwner(env, 'Hub edit undone', `${user.name} undid: ${latest.commit.message.split('\n')[0]}`));
          const { programs } = parseFile(old.text);
          return json({ ok: true, action: 'undone', programs }, 200, headers);
        }

        default:
          return json({ error: 'Unknown action.' }, 400, headers);
      }
    } catch (e) {
      if (e instanceof EditError) return json({ error: e.message }, 400, headers);
      console.error(String(e && e.message || e));
      return json({ error: 'Something went wrong saving. Try again, or tell Nicolas.' }, 502, headers);
    }
  }
};
