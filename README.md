# Christmas-O-Matic 2.0

Recovered original family draw app plus a Cloudflare Worker and D1 private wishlist service.

## Preserve the 2026 draw first

The recovered original is `legacy/Christmas-O-Matic.html`. It is source code only, not your saved draw. Existing assignments live in localStorage under `christmasomatic-v1` in the browser/device where the original file was used. Do not clear site data, redraw, import setup, or replace the original file.

Open the **original file on its original device/browser**. In that tab's developer console, run the following to download a complete backup without modifying saved data:

```js
const raw = localStorage.getItem('christmasomatic-v1');
if (!raw || !JSON.parse(raw).assignments) throw new Error('No saved draw found here. Stop and check the original browser.');
const url = URL.createObjectURL(new Blob([raw], {type:'application/json'}));
const link = document.createElement('a');
link.href = url;
link.download = 'Christmas-O-Matic-2026-full-backup.json';
link.click();
setTimeout(() => URL.revokeObjectURL(url), 1000);
```

The original **Export setup** explicitly removes assignments. Do not use it for migration. Retain the full backup privately. Never commit draw data or private links to this public repository.

## Cloudflare setup

1. `npm ci`
2. `npx wrangler login`
3. `npx wrangler d1 create christmas-o-matic`
4. Replace `REPLACE_WITH_D1_DATABASE_ID` in `wrangler.jsonc` with the returned ID.
5. `npx wrangler d1 migrations apply christmas-o-matic --remote`
6. `npx wrangler secret put ORGANISER_KEY` (choose a strong private organiser key).
7. `npm run deploy`

For Cloudflare Workers Git integration, select this repository, use the repository root and deploy command `npx wrangler deploy`. This is a Worker with static assets, not a Hello World template or Pages project. D1 migration and the secret must be configured before importing the draw.

## Local development

Put `ORGANISER_KEY=your-local-test-key` in ignored `.dev.vars`, configure a local D1 binding ID, then run `npx wrangler d1 migrations apply christmas-o-matic --local` and `npm run dev`. `npm test` checks validation and Worker authorisation boundaries.

## Migration and use

At the deployed homepage, enter the organiser key and choose the full draw backup. Import validates a complete one-to-one assignment and writes the supplied assignments unchanged, atomically. No endpoint edits or reruns a published draw. Each import creates a separate draw; do not import the same draw twice.

The app downloads a private link pack once. Keep it safe. Send each person only their own participant link. Participants can edit their answers and view their assigned recipient's latest answers. They cannot list other participants, choose a recipient ID, change assignments or edit someone else's wishlist. The organiser link downloads a complete original draw backup. It does not retrieve participant links; retain the link pack.

Private links are bearer credentials: anyone possessing one can use it. Tokens have 256 bits of randomness, are stored hashed, and use URL fragments so they are not sent in URL request logs. API responses are not cached. Answers are rendered as text, with no third-party analytics, scripts or tracking. The service owner can access D1 data. Lost/leaked links currently require an operator-led recovery; there is no self-service rotation yet.

## Status

Original source recovered. Worker, schema, UI and validation tests implemented. Production D1 ID, Cloudflare authentication, deployment and live testing must be completed in the account. The real 2026 draw has not been accessed or imported.
