# Operations

Status: written from the local build and emulator. No production project, deployment or domain exists yet.

## Freshness rules (customer side)

- One read of `public/catalogue` when the page opens; deduplicated.
- Refreshed on tab return only if the last check is older than 60 seconds. No polling, no listeners.
- Opening the review sheet re-checks if the last check is older than 60 seconds; the WhatsApp link is offered only
  after a clean check at most 60 seconds old (otherwise "Check availability again").
- The read is a plain REST GET with `cache: no-store`, an 8 second timeout and the same strict schema as the Rules.
  A failed or invalid read is never replaced by old data: the sheet says availability could not be checked and the
  request is sent as an unconfirmed enquiry.
- Changed availability or quantity limits for items already in the basket are shown in plain words and must be accepted
  ("Update my request") before the link appears. `acceptingRequests = false` removes the link entirely.
- Rates are never shown while a product's charging basis is unconfirmed (all products today).

Decision: a 60 second window, not a re-read on every tap, keeps reads low and still bounds staleness. Shorten
`FRESH_MS` in `src/lib/catalogue/live.ts` if the owner prefers stricter checking.

## Quota budget (estimates, not production measurements)

- Catalogue document: 2.9 KB stored when every field is filled; 5.7 KB as a REST response.
- Customer visit: 1 document read on load, plus at most 1 more per minute of active use (tab return or sheet open).
- Owner save: about 2 reads before the write (audit check, current catalogue), 1 read for sign-in membership,
  2 writes (catalogue + audit), plus Rules lookups (`admins/<uid>`, catalogue). Roughly 8 or fewer reads per save.
- Spark free quota (50,000 reads and 20,000 writes per day at the time of writing; confirm in the console) means
  roughly 25,000+ customer visits a day before reads run out. Writes are limited by the owner's own saves.
- Firestore stops serving when the free quota is exhausted; it does not bill on Spark. The storefront then falls
  back to the unconfirmed enquiry path, so requests still work by WhatsApp.

Not done: App Check was not evaluated (needs a real project); measuring real reads per journey in the console.

## Rollback and recovery

- **Bad deploy**: redeploy the previous build from git. The data model is versioned (`schemaVersion`); do not deploy a
  build that changes the schema without compatible Rules.
- **Bad data**: the owner editor's **Download backup** is the manual recovery file; **Load a backup** refills the editor
  and is saved through the normal audited path. Every save also leaves an immutable snapshot in `audit/<operationId>`
  (readable by admins in the console).
- **Revoke an admin**: set `admins/<uid>.active` to `false` or delete it. Takes effect on that account's next write.
- **No automatic paid upgrade**: do not link billing. If quota is ever a problem, decide deliberately.

## Hosting

The hosting target is not decided. `firebase.json` carries security and caching headers for Firebase Hosting; the
original plan named Cloudflare Pages. If Cloudflare is chosen, port the same headers to a `public/_headers` file.
