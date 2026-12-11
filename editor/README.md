# Hub event editor

Lets signed-in board members add and edit events from the resource hub without GitHub or Claude accounts. Each event popup gets an **Edit this event** button, and the Future Programming box gets **+ Add an event**. Changes are checked by this Cloudflare Worker and committed to `events.js`; the hub list updates right away.

The buttons stay hidden until `editorUrl` in `index.html` (`CONFIG`) is filled in, so nothing changes on the live hub until you finish the setup below.

## Cost: $0

Runs on Cloudflare's Workers Free plan and GitHub. No AI and no API calls, so nothing is billed. (Same rule as the chat bot: never add a payment method or upgrade to "Workers Paid.")

## What members can and can't do

- **Everyone signed in:** add events, edit title, committee, stage, date, when, who, where, what, why, details, short note, and up to 4 links (https only).
- **Admins only** (`ADMINS` in `wrangler.jsonc`): delete an event, and undo the last change. Undo only works if the latest commit to `events.js` was made by the editor, so it never undoes a hand-made commit.
- **Flyers:** a signed-in member can attach one flyer per event (PNG, JPG or WebP; the page shrinks it first, max 1.5 MB). The Worker checks the file's real type (no SVG/GIF), names it `YYYYMMDD_committee_event-title.ext` itself, saves it in `images/`, and requires a short description for screen readers. A new upload replaces the old one. To remove a flyer, ask Claude Code.
- **Nobody via the editor:** the public flag and any other file. Those stay in Git.
- Text can't contain `<` or `>`; links must be `https://` with no spaces or quotes; dates must be real. Anything else is refused with a message.
- Every save is a Git commit named `Event editor (Name): edited "Title"`, so `git log events.js` is the edit log.

## One-time setup

1. **GitHub token** (lets the Worker commit). At https://github.com/settings/personal-access-tokens/new:
   - Resource owner: `whartonstep` (if the org asks for approval, approve it in the org's settings).
   - Repository access: **Only select repositories** → `resourcehub`.
   - Permissions: **Contents: Read and write**. Nothing else.
   - Expiration: pick the longest allowed and **the current token was made Dec 11, 2026 with a 365-day expiry, so it runs out around Dec 11, 2027 (exact date: github.com/settings/personal-access-tokens).** When it expires the editor quietly stops working until you make a new token and rerun step 3.
2. **Optional email alerts** (an email to you on every change): make a free account at https://resend.com, create an API key, and keep the key. Free plan, no card. (Resend's test sender can only email the account's own address, which is what you want.)
3. **Passwords.** Pick a name and a password for each board member (the name must match what they type). Names are not case sensitive. From this folder:

   ```bash
   cd ~/Documents/GitHub/resourcehub/editor
   npx wrangler secret put EDITORS
   ```

   Paste JSON like this when asked, with your real names and passwords, then press Enter:

   ```
   {"Nicolas": "a-long-password", "Jane": "another-password"}
   ```

   Then the token and (optionally) the alert settings:

   ```bash
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put ALERT_EMAIL
   ```

   If your name in `EDITORS` isn't `Nicolas`, change `ADMINS` in `wrangler.jsonc` to match.
4. **Deploy:**

   ```bash
   npx wrangler deploy
   ```

   It prints an address like `https://step-hub-editor.stepresourcehub.workers.dev`.
5. **Turn it on:** paste that address into `editorUrl` in `index.html` (`CONFIG`), commit, and push. The Edit and Add buttons appear once GitHub Pages updates.
6. **Try it:** sign in, add a test event, check it shows on the list and in `git log events.js`, then delete it (admin) or undo.

## Changing passwords or people

Rerun `npx wrangler secret put EDITORS` with the full new JSON (it replaces the old one). To remove someone, leave them out.

## Editing events.js by hand

Still allowed, but keep `PROGRAMS` **strict JSON** (double quotes, no trailing commas, no variables) and keep each event's `id`. If the file stops parsing or is reformatted, the editor refuses to save and tells the user to ask you, so it never writes a broken file. Events without an `id` can't be edited from the hub.

## Safeguards

- Only the hub's address (and `localhost:8765` for testing) can call the Worker.
- At most 10 requests a minute per IP, which also slows password guessing. Use long passwords.
- Passwords live in a Cloudflare secret and are compared in constant time.
- **Signed-in state:** while signed in, a red "Editor mode" bar shows across the top of the hub with a Sign out button. The sign-in lives only in that browser tab (closing the tab signs out, a reload keeps it) and also expires after 30 minutes without using the editor. Changing someone's password in the `EDITORS` secret signs them out on their next action.
- Cohort members don't need the password; only people you give one to.

## Tests

```bash
node editor/test/test.mjs
```

Runs the validation and Worker logic against a mocked GitHub (no network). The real GitHub commit is only exercised once you deploy.
