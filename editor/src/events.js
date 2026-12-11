// Pure logic for the event editor: read/write events.js, validate member input, apply one change.
// No network or Worker APIs in here so it can be tested in plain node.

export const TEXT_FIELDS = { title: 120, when: 80, who: 300, where: 300, what: 500, why: 400, blurb: 3000 };
const NOTE_MAX = 400;
const PROGRAMS_MARK = 'const PROGRAMS = ';

export class EditError extends Error { constructor(m) { super(m); this.name = 'EditError'; } }

// ---- reading and writing events.js ----

export function serialize(head, programs) {
  return head + PROGRAMS_MARK + JSON.stringify(programs, null, 2) + ';\n';
}

export function parseFile(text) {
  const at = text.indexOf(PROGRAMS_MARK);
  if (at < 0) throw new EditError('events.js has no PROGRAMS list.');
  const head = text.slice(0, at);
  const body = text.slice(at + PROGRAMS_MARK.length).trimEnd();
  if (!body.endsWith(';')) throw new EditError('events.js does not end the way the editor expects.');
  let programs;
  try { programs = JSON.parse(body.slice(0, -1)); } catch (e) {
    throw new EditError('events.js was edited by hand in a way the editor cannot read (PROGRAMS must be strict JSON). Ask Nicolas to fix it.');
  }
  if (!Array.isArray(programs)) throw new EditError('PROGRAMS is not a list.');
  // Refuse to save if we could not reproduce the file exactly, so edits never produce a messy diff
  if (serialize(head, programs) !== text) {
    throw new EditError('events.js was reformatted by hand, so the editor will not touch it. Ask Nicolas to fix it.');
  }
  const cm = head.match(/const COMMITTEES = \{([^}]*)\}/);
  const committees = cm ? [...cm[1].matchAll(/(\w+)\s*:\s*'/g)].map(m => m[1]) : [];
  if (!committees.length) throw new EditError('Could not read the committee list from events.js.');
  return { head, programs, committees };
}

// ---- validation ----

const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cleanText(label, value, max, { multiline = false } = {}) {
  if (typeof value !== 'string') throw new EditError(`${label} must be text.`);
  const v = value.replace(/\r\n/g, '\n').trim();
  if (v.length > max) throw new EditError(`${label} is too long (max ${max} characters).`);
  if (/[<>]/.test(v)) throw new EditError(`${label} can't contain < or > characters.`);
  if (multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v) : /[\u0000-\u001f]/.test(v)) throw new EditError(`${label} has characters that aren't allowed.`);
  return v;
}

export function cleanDate(value) {
  if (value === '' || value == null) return '';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new EditError('Date must look like 2027-01-22.');
  const d = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw new EditError('That date is not a real date.');
  const y = d.getUTCFullYear();
  if (y < 2026 || y > 2030) throw new EditError('Date must be between 2026 and 2030.');
  return value;
}

export function cleanLinks(value) {
  if (!Array.isArray(value)) throw new EditError('Links must be a list.');
  if (value.length > 4) throw new EditError('At most 4 links per event.');
  return value.map((l, i) => {
    if (!Array.isArray(l) || typeof l[0] !== 'string' || typeof l[1] !== 'string') throw new EditError(`Link ${i + 1} is not valid.`);
    const label = cleanText(`Link ${i + 1} label`, l[0], 80);
    const raw = l[1].trim();
    if (!label) throw new EditError(`Link ${i + 1} needs a label.`);
    if (raw.length > 500 || /[\s"'<>\\`]/.test(raw)) throw new EditError(`Link ${i + 1} has characters that aren't allowed.`);
    let u;
    try { u = new URL(raw); } catch (e) { throw new EditError(`Link ${i + 1} is not a valid web address.`); }
    if (u.protocol !== 'https:') throw new EditError(`Link ${i + 1} must start with https://`);
    return l[2] === 'internal' ? [label, raw, 'internal'] : [label, raw];
  });
}

// Validates only the fields that are present, so a partial edit keeps everything else as it was.
// Returns { set: {...fields to write}, remove: [...fields to delete] }.
export function validateFields(input, committees) {
  const set = {}; const remove = [];
  if (!input || typeof input !== 'object') throw new EditError('Nothing to save.');
  for (const [k, max] of Object.entries(TEXT_FIELDS)) {
    if (!(k in input)) continue;
    const v = cleanText(k[0].toUpperCase() + k.slice(1), input[k], max, { multiline: k === 'blurb' });
    if (v) set[k] = v; else remove.push(k);
  }
  if ('note' in input) {
    const v = cleanText('Note', input.note, NOTE_MAX);
    if (v) set.note = escapeHtml(v); else remove.push('note');
  }
  if ('date' in input) { const d = cleanDate(input.date); if (d) set.date = d; else remove.push('date'); }
  if ('committee' in input) {
    if (!committees.includes(input.committee)) throw new EditError('Unknown committee.');
    set.committee = input.committee;
  }
  if ('stage' in input) {
    const n = Number(input.stage);
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new EditError('Stage must be 1 to 5.');
    set.stage = n;
  }
  if ('links' in input) { const l = cleanLinks(input.links); if (l.length) set.links = l; else remove.push('links'); }
  return { set, remove };
}

// ---- applying a change ----

const slug = t => t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

function newId(programs, p) {
  const base = (p.date || 'undated') + '-' + slug(p.title);
  let id = base, n = 2;
  while (programs.some(x => x.id === id)) id = base + '-' + n++;
  return id;
}

// Key order for new events, so they look like the hand-written ones
const ORDER = ['id', 'title', 'committee', 'stage', 'public', 'when', 'date', 'note', 'who', 'where', 'what', 'why', 'blurb', 'links', 'image'];
const ordered = p => Object.fromEntries([...ORDER.filter(k => k in p), ...Object.keys(p).filter(k => !ORDER.includes(k))].map(k => [k, p[k]]));

export function upsert(programs, committees, id, input) {
  const { set, remove } = validateFields(input, committees);
  const list = programs.map(p => ({ ...p }));
  if (id) {
    const i = list.findIndex(p => p.id === id);
    if (i < 0) throw new EditError('That event no longer exists. Reload the page.');
    const next = { ...list[i], ...set };
    for (const k of remove) delete next[k];
    if (!next.title) throw new EditError('Title is required.');
    list[i] = ordered(next);
    return { programs: list, program: list[i], action: 'edited' };
  }
  const p = { ...set };
  if (!p.title) throw new EditError('Title is required.');
  if (!p.committee) throw new EditError('Pick a committee.');
  if (!p.stage) p.stage = 1;
  const dup = list.find(x => x.title.toLowerCase() === p.title.toLowerCase() && (x.date || '') === (p.date || ''));
  if (dup) throw new EditError('An event with that title and date already exists. Reload the page; it may have just been added.');
  p.id = newId(list, p);
  const created = ordered(p);
  list.push(created);
  return { programs: list, program: created, action: 'added' };
}

export function removeEvent(programs, id) {
  const i = programs.findIndex(p => p.id === id);
  if (i < 0) throw new EditError('That event no longer exists. Reload the page.');
  const list = programs.filter((_, k) => k !== i);
  return { programs: list, program: programs[i], action: 'deleted' };
}

// ---- flyers ----

export const MAX_FLYER_BYTES = 1500 * 1024;

// Identify the image by its first bytes, never by the name or type the uploader claims. SVG, GIF and anything else is refused.
export function sniffImage(b) {
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'webp';
  return null;
}

export function cleanAlt(value) {
  const v = cleanText('Flyer description', value, 300);
  if (!v) throw new EditError('Describe the flyer in a sentence (for people using screen readers).');
  return v;
}

// Same naming as the existing flyers: YYYYMMDD_committee_event-title
export function flyerPath(program, ext) {
  const day = program.date ? program.date.replace(/-/g, '') : 'tbd';
  const name = slug(program.title).slice(0, 40).replace(/-$/, '') || 'event';
  return `images/${day}_${program.committee}_${name}.${ext}`;
}

export function setImage(programs, id, path, alt) {
  if (!/^images\/[a-z0-9_-]+\.(png|jpg|webp)$/.test(path)) throw new EditError('Bad image name.');
  const i = programs.findIndex(p => p.id === id);
  if (i < 0) throw new EditError('That event no longer exists. Reload the page.');
  const list = programs.map(p => ({ ...p }));
  list[i] = ordered({ ...list[i], image: [path, cleanAlt(alt)] });
  return { programs: list, program: list[i], action: 'flyer added to' };
}
