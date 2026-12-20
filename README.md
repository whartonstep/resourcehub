# STEP Internal Resource Hub

A one-page site for STEP's internal members: E/CDs, committee members, and the board. It shows the next townhall, what's due soon, the STEP calendar, upcoming programming, how to run and promote an event, Pod Hangouts, and Cohort Cup standings. It also has an "Ask STEP" chat bot that answers questions about what's on the page, and committees can sign in to add and edit events themselves.

The site is plain HTML hosted on GitHub Pages. There's no build step: edit, commit, and push to `main`, and the live site updates in a minute or two. Committees also commit here through the event editor, so pull before you edit.

`events.js` used to also feed a public events page, which loaded it from this site. That page was taken down on Dec 20, 2026, and the First-Years' Newsletter (`whartonstep/newsletter`) replaces it. Its repo is kept for reference as `whartonstep/outdated-fy-events-page` (formerly `whartonstep.github.io`, then `fy-events`). It's private, so bringing the page back means making the repo public again and then publishing it (Settings → Pages → `main`, root).

## What's in the repo

| Path | What it is |
| --- | --- |
| `index.html` | The hub: layout, styles, content, and scripts |
| `events.js` | The event list (also read by the public events page, if it's turned back on) |
| `images/` | Logo, favicon, touch icon, and event flyers |
| `po-instructions-for-vendors.pdf` | PO instructions linked from Run an Event |
| `chatbot/` | The "Ask STEP" bot, a Cloudflare Worker. See [chatbot/README.md](chatbot/README.md) |
| `editor/` | The event editor behind the hub's sign-in, a Cloudflare Worker. See [editor/README.md](editor/README.md) |

## Updating content

Events are in `events.js`. Committees can add and edit them from the hub (see "Event editor" below), or you can edit the file by hand. Almost everything else you'll change is in the `<script>` block near the bottom of `index.html`.

### Settings (`CONFIG`)

- `gcalEmbedUrl`: the Google Calendar embed (STEP 26-27 plus the E/CD-only Mentorship calendar)
- `cohortCsvUrl`: the published CSV of the Cohort Cup tracker. The page finds the cohort names and reads the column headed "Total." If the sheet can't load, the page falls back to `FALLBACK_SCORES`.
- `chatbotUrl`: the bot's Worker address. Leave it empty to hide the chat button.
- `editorUrl`: the event editor's Worker address. Leave it empty to hide the sign-in and the Edit and Add buttons.

### Townhalls (`TOWNHALLS`)

A list of `['YYYY-MM-DD', 'Room']` pairs, for example `['2027-01-24', 'JMHH 250']`. The card shows the next one as "6–7 pm, Room" and switches to the following date at 7 pm on the day of each townhall.

### Due Soon (`DUE`)

One entry per to-do:

```js
{ title: 'RSVP for the Hoco Alumni Brunch', due: '2026-11-07', dueTime: '11:59 pm', tag: 'ecd', links: [
  ['RSVP form', 'https://forms.gle/...']
]},
```

- `tag`: `ecd` (E/CDs), `board` (board and committees), `all` (everyone), or `optional` (non-STEP opportunities, always listed last)
- `due`: the item hides after this date. `dueTime` (optional) is shown after the date. With no `due`, set `label` (default "Open now") and optionally `hideAfter`.
- `links`: `[label, url]` pairs. If there's no link yet, leave `links: []` and set `pending` (for example `'Text Joel'`).
- Only add items that E/CDs, the board, or upperclassmen have to act on themselves. Registrations for first-year events go on the event, not here.

### Future Programming (`PROGRAMS` in `events.js`)

One entry per event. Past events hide on their own after their `date`. Clicking an event opens a pop-up with its details.

`PROGRAMS` must stay strict JSON: double quotes, no trailing commas, no comments or code inside the list. The event editor reads and rewrites it, and refuses to save if the file doesn't parse.

```json
{
  "id": "2026-11-16-professional-dining-101",
  "title": "Professional Dining 101",
  "committee": "ap",
  "stage": 5,
  "when": "Mon, Nov 16, 6–8 pm",
  "date": "2026-11-16",
  "note": "Short line shown in the list.",
  "who": "...", "where": "...", "what": "...", "why": "...",
  "blurb": "Full description. Separate paragraphs with \n\n.",
  "links": [["Register", "https://..."]],
  "image": ["images/20261116_ap_professional-dining-101.webp", "Alt text describing the flyer"]
}
```

- `id`: `YYYY-MM-DD-event-title`, or `undated-event-title` when there's no date yet. The editor makes it for new events. Keep it the same when you edit by hand, since the Edit button uses it to find the event.
- `committee`: `ap`, `social`, `ce`, `mentorship`, `marketing`, `internal`, or `directors`
- `stage` (1–5): Idea, Planning, Date set, Location set, Finalized
- `date` is used for sorting and hiding. Leave it out for events with no date yet; they sort to the bottom.
- Everything after `when` is optional. Any of the five Ws you leave out shows "Not listed yet" in the pop-up.
- Flyers go in `images/`, named `YYYYMMDD_committee_event-title` (for example `20261205_social_winter-whartonland.png`), so they sort by date.
- `note` can include `<a>` links when edited by hand, but the editor only takes plain text: saving that event from the hub turns the note into plain text and drops the inline link. Put links in `links` instead.

**Public page rules** (only matter if the public events page is turned back on): it shows events at stage 3 (Date set) or later that have a `date`. It shows the title, `when`, the five Ws, `blurb`, flyer, and links. It never shows `note` or the stage bar.

- To keep an event off the public page, add `"public": false`. The editor can't change this; set it by hand.
- To keep a link on the hub only (for example an E/CD form), add `"internal"` as a third item: `["Leader form", "https://...", "internal"]`.

### Event editor

Each committee has one login (`marketing`, `social`, `ap`, `ce`, `mentorship`, `trichair`). Signing in on the hub shows **Edit this event** in every event pop-up and **+ Add an event** in Future Programming, plus a red "Editor mode" bar. Signed-in users can edit every field above except `public` and `id`, and upload one flyer per event. Nobody can delete events or undo changes from the hub. Do those here, with `git revert` or by editing `events.js`.

Every save is a commit named `Event editor (login): …`, so `git log events.js` is the edit log, and each save emails an alert to `ALERT_EMAIL`. Logins, the GitHub token, and its renewal are covered in [editor/README.md](editor/README.md).

### Spring recruitment banner (`RECRUITMENT`)

A temporary banner at the top with a "See timeline" pop-up. Each item has `when` (the text shown), `end` (the date it's finished, which greys it out), and `text`. The whole banner hides after `hideAfter`. To reuse it next year, update the items and `hideAfter`.

### Other sections

Run an Event, Pod Hangouts, Files and Feedback, and Promote It are plain HTML higher up in `index.html`. Edit the links there directly. So is the "Weekly newsletters" banner right under the subtitle, which links to the Leadership and First-Years' newsletters (repo: `whartonstep/newsletter`). "Suggested events to take your pod to" is a link to a Google Sheet, so update the sheet, not the code.

## Previewing changes

Open `index.html` in a browser, or for images and the cohort CSV to load like they do on the live site, run this from the repo folder:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000. The editor only accepts requests from the live hub and from `http://localhost:8765` (use `python3 -m http.server 8765` to try sign-in locally). Saves from a local preview still change the live event list.

## Writing style

- Write "E/CD," never "E/CD and CD." Write "first-years," never "freshmen."
- The hub's readers are internal STEP members (E/CDs, committee members, and the board). First-years don't use it.
- Everything here is public. Don't put private student information on the hub; the chat bot reads the page too.
