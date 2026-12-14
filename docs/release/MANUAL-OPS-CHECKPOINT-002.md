# Manual operations checkpoint 002 — engineering response (E03, E04, E05, E06, E18)

Status: review only. Nothing in this document is executed. It gives no permission to change production, DNS, Rules, data, membership, API keys, IAM, billing, indexing or notifications. All existing launch gates stay. Real UIDs, key values and screenshots stay out of this repository.

Input: owner checkpoint of 9 December 2026 (M01, M04, M05, M08). Base: `origin/feat/premium-counter-redesign` at bfee297 (#105). A local checkout 18 commits behind this tip showed older Rules; always read the tip. PR #106 (six more products) is open and not part of this candidate.

## 1. Reconciliation with the repository (action 1)

| Checkpoint finding | Repository fact | Result |
|---|---|---|
| Project `moin-mutton-mart`, auth domain `moin-mutton-mart.firebaseapp.com` | `validatePublicConfig` accepts this pair only on host `moinmuttonmart.in`. | Match |
| Google is the only provider | `OwnerConsole.tsx` uses `signInWithPopup` with `GoogleAuthProvider` only. | Match |
| Zero users | Sign-in creates the Auth user. No membership is created by sign-in. | Match. See 5 for UID discovery. |
| Authorized domains: localhost, firebaseapp.com, web.app, moinmuttonmart.in | The app uses only the apex and `firebaseapp.com`. The app refuses the production project on any other host. | `localhost` and `web.app` are unused. See 2. |
| No preview domains listed | A preview build with no config stays disconnected. A preview may not use the production project. | Match |
| Rules "version 2" deny all | Repo Rules are `rules_version = '2'` with per-document rules and a final deny. | Different content. Deploy is a separate approval. |
| No collections | The public read maps 404 to the static, unpriced fallback. The owner console shows "Catalogue has not been provisioned". Rules have no `create` for `public/catalogue` or `admins/*`. | Gap. Seed only through the trusted console. See 3. |
| Browser key, 25 APIs, no application restriction | The app needs three keyed APIs. See 6. | Gap |
| Spark, no billing | No Blaze feature is used. No Cloud Functions, no Admin SDK. | Match |
| Registrar items | Not repository scope. | Manual (M01) |

## 2. Localhost and environment isolation (action 4)

- Code facts, pinned by `tests/firebase-setup-contract.test.ts`: the production project is refused on `localhost`, `127.0.0.1` and any `pages.dev` host. A build with no `PUBLIC_FIREBASE_*` values is disconnected.
- Emulator tests use the demo project `demo-moin-security` on loopback. They never use the live key.
- The `localhost` authorized domain therefore has no use. It lets any page served from `localhost:<any port>` on any machine start a Google sign-in against the production project. The Rules still stop a non-member from reading or writing. The risk is low, but the domain gives nothing back.
- Recommendation (manual, needs approval): `moin-mutton-mart.firebaseapp.com` is the authentication handler host (`authDomain`) and **must stay**; so must `moinmuttonmart.in`. `localhost` and `moin-mutton-mart.web.app` are optional removals, one at a time, each followed by a sign-in test (see [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md), authorized domains).
- Confirm that `www.moinmuttonmart.in`, if it exists, only redirects to the apex. Sign-in is not possible there, and the app does not need it.
- Before the first owner sign-in, check the Cloudflare Pages production and preview variable sets separately. Only production may hold the five names in section 7.
- Developer work uses the emulator. If a developer needs a real sign-in, create a separate non-production project with its own key. Never add `localhost` to the production project.

## 3. Controlled initial database setup (action 2, E04)

Facts that shape the procedure:
- `public/catalogue` has no `create` rule. The first document must come from the trusted console (project Owner), which bypasses Rules.
- Update rules need `revision == previous + 1` and `revision > 1`. The seed therefore has `revision: 1`.
- The client parser requires an `offers` key for every product ID in `src/data/products.ts` of the promoted SHA, and no other key (retired `desi` is ignored). The seed must match that SHA. After #106 this is 18 IDs: the original 12 plus shoulder, chops, neck, loin, mince and boneless-chicken. A seed with the wrong key set makes the storefront fall back to static and the owner console refuse to load.
- `public/campaigns` may be absent. The Rules allow the first owner save to create it, and the app treats absence as "no specials".

Procedure (one actor each; stop on any mismatch):

1. Prove absence, before any write. Actor: developer with Owner role. (a) Firestore Data view lists no collection. (b) Usage tab shows zero reads, writes and deletes. (c) Authentication Users shows zero users. Record the result privately. Stop if any is non-zero.
2. After the Rules in section 4 are published (separate approval), run one anonymous GET of `public/catalogue` with the key. Expected: HTTP 404 `NOT_FOUND`. A 403 is consistent with the old deny-all Rules but does not prove them: an API-key restriction or another Rules text also returns 403. Read the Rules tab (corrected 15 December 2026; see the evidence rules in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md)). A 200 means a document exists: stop and use the migration path in MIGRATION-PROPOSAL.md, not this procedure. The same check on `public/campaigns` should give 404.
3. Create `public/catalogue` in the console with exactly these fields. Every value below is a closed, no-claim state. The owner enters real rates and stock later through the audited console. Never use `catalogue-review.json` as a seed.

| Field | Type | Value |
|---|---|---|
| schemaVersion | number | 1 |
| revision | number | 1 |
| updatedAt | timestamp | the current time at entry. Do not back-date. |
| operationId | string | `bootstrap-<YYYY-MM-DD>` (matches `^[A-Za-z0-9_-]{1,128}$`) |
| acceptingRequests | boolean | false |
| showPrices | boolean | false |
| offers.<id> for every product ID | map | `enabled` false, `pricePaise` null, `priceVisibility` "ask", `availability` "ask", `stockQuantity` null, `priceUpdatedAt` = same timestamp as `updatedAt`, `availabilityUpdatedAt` = same timestamp |

   The unit test builds this exact shape from the live product list and runs it through `parseCatalogue`. It also asserts that the seed accepts no requests and keeps every product disabled and unpriced.
4. Repeat the anonymous GET. Expected: HTTP 200 with the same fields. The storefront shows the closed, unpriced state.
5. Do not create `audit/*`. The first owner save creates `audit/<operationId>` in the same atomic commit.

Undo: before any owner save, the seed document may be deleted in the console. After the first save, never delete or edit `audit/*` or the catalogue by hand. Repair forward with an audited owner save.

## 4. Reviewed Rules, owner onboarding, least privilege (action 3, E05)

Rules: publish `firebase/firestore.rules` from the exact candidate blob, not from a working copy. Run the Rules suite and `npm run test:emulator` on that SHA first (see section 8). Compared with deny-all, the Rules add only: anonymous `get` of `public/catalogue` and `public/campaigns`; `get` of own `admins/<uid>`; and member-only writes with a matching audit record. There is no `list`, no anonymous write, and the final rule denies everything else.

Membership model (already in Rules, no change proposed):
- A member is a document `admins/<uid>` with `active: true`. It is created and removed only in the trusted console.
- A user can read only their own `admins/<uid>`. Nobody can list members.
- Sign-in alone grants nothing. Revoke by setting `active` to false. Do not delete audit records.

Onboarding sequence for the first owner (the UID is unknown while there are zero users):
1. Publish Rules (section 3, step 2 order). Promote the app with the five variables set (section 7).
2. The owner opens `/admin/` on `https://moinmuttonmart.in` in a private browser profile with 2-step verification enabled, and signs in with Google. The console shows access denied. This is the expected result and writes no shop data.
3. The developer reads the UID from Authentication > Users and confirms the e-mail matches the owner out of band.
4. The developer creates `admins/<uid>` with one field, `active: true` (boolean). No other field.
5. The owner reloads. Expected: the console loads the catalogue. Run the negative controls from MIGRATION-PROPOSAL.md (second Google account denied, signed-out denied).
6. Add a second member only for a named person, the same way. Keep the member count at the minimum, and review it at each release.

Never put the UID, e-mail or screenshots in Git. Record them privately.

## 5. API key and website restriction (action 5, E06)

Minimum API allowlist. The app imports only `firebase/app`, `firebase/auth` and `firebase/firestore` (pinned by test). The installed SDKs (firebase 13.4.0, auth 1.13.11) call only:
- `identitytoolkit.googleapis.com` — Identity Toolkit API
- `securetoken.googleapis.com` — Token Service API
- `firestore.googleapis.com` — Cloud Firestore API (the SDK, and the anonymous REST read in `public-read.ts`)

These are the three APIs you already found on the key. The other 22 are not called by this site. There is no Analytics, Messaging, Installations, Remote Config or App Check client in the bundle. Firebase documents that only APIs which need the key for identification must be on the list, and that removing a needed one gives `API_KEY_SERVICE_BLOCKED`.

Recommendation A, API restriction: reduce the list to those three. Risk: low. Rollback: re-add APIs in the Cloud console (needs the `apikeys.keys.update` permission you lack). Test protocol below.

Recommendation B, website (HTTP referrer) restriction: **do not apply it yet.** The site sends `Referrer-Policy: no-referrer` on every route (`public/_headers`), and the public read also sets `referrerPolicy: 'no-referrer'`. A referrer-restricted key checks the `Referer` header. With no header, Google can reject the call with `API_KEY_HTTP_REFERRER_BLOCKED`. That would stop sign-in and the catalogue read together. I could not prove either way without a live key, so treat it as blocked until tested. The test in this repository pins both settings, so a later change forces a re-read of this section.

If you want the restriction, use this order:
1. Create a separate non-production Firebase project and a disposable browser key. Never test on the production key.
2. Restrict the disposable key to the three APIs and to referrers `https://<preview host>/*` and `https://<project>.firebaseapp.com/*`. The auth handler page on `firebaseapp.com` makes keyed calls with its own referrer.
3. Test four calls with the current build: anonymous catalogue GET, Google popup sign-in, token refresh after one hour, owner save. Record pass or fail for each with the page's real `Referer` header.
4. If they fail, the smallest change is `referrerPolicy: 'origin'` on the public read and `Referrer-Policy: strict-origin` for `/*`. That leaks only the public site origin. It needs owner approval because it relaxes a stated privacy setting, and it needs the performance and header suites again.
5. If they pass, recommend the live referrers `https://moinmuttonmart.in/*` and `https://moin-mutton-mart.firebaseapp.com/*`. Do not add `localhost`.

A referrer restriction is weak in any case. Anyone can send a forged `Referer` from a script. It stops casual reuse in other web pages, nothing more. Rules remain the real boundary, and the key is public by design.

## 6. App Check and quota abuse (action 6, E06)

Facts:
- App Check works on Spark. reCAPTCHA Enterprise is free up to 10,000 assessments a month, per Firebase documentation.
- Enforcement is per service for the whole project. After enforcement of Cloud Firestore, every client must send a token. That includes the anonymous catalogue read that every storefront visitor makes.
- The public read is a plain `fetch` with no SDK by design (small payload, no third-party script). App Check needs a reCAPTCHA script from Google on every public page. That means CSP changes, a third-party script on the storefront and risk to the 1,800 ms mobile LCP budget. The Firebase JS SDK would also be needed on the storefront.
- One Firestore daily quota (about 50,000 reads on Spark) is shared by everyone. A bot can use it up with anonymous reads. On Spark the result is failed reads, not charges. The storefront then shows the static unpriced fallback, which is the designed safe state (ACCEPTANCE-RUNBOOK section 6).

Recommendation:
- Do not enable App Check enforcement. It would add a third-party script and a new failure mode to the page that earns the business, for a low-value asset (a public price list).
- Accept quota exhaustion as the known failure mode. Keep the fallback tested. Check Usage weekly.
- If abuse appears: first enable App Check in monitor-only mode on the owner app only (`/admin`, no LCP budget there) and read the metrics. Then decide. A cheaper later option is to serve the catalogue through a Cloudflare cache in front of Firestore. That is a design change, not a console change, and it needs its own review.
- Blaze is not needed for any of this. Do not link billing.

## 7. Environment variable contract (action 7, E18)

Names, read from `src/lib/catalogue/public-config.ts` and checked against `.env.example` by test. Values come from the Firebase console and never go into Git or chat.

| Name | Production (Pages, Production environment only) | Preview and local |
|---|---|---|
| PUBLIC_FIREBASE_API_KEY | the browser key of the registered web app | unset, or a key of a separate non-production project |
| PUBLIC_FIREBASE_AUTH_DOMAIN | `moin-mutton-mart.firebaseapp.com` | `<preview-project-id>.firebaseapp.com` or unset |
| PUBLIC_FIREBASE_PROJECT_ID | `moin-mutton-mart` | the separate preview project, never the production ID |
| PUBLIC_FIREBASE_APP_ID | the app ID of "Moin Mutton Mart Website" | the preview app ID |
| PUBLIC_FIREBASE_ALLOWED_HOST | `moinmuttonmart.in` | the exact preview host |

Rules enforced in code: all five must be set or the build is disconnected; `PUBLIC_FIREBASE_ALLOWED_HOST` must equal the page host; production project and production host go together or the config is rejected; the auth domain must be `<project>.firebaseapp.com` (the apex as auth domain is allowed only after its handler is verified). These are build-time values, so a change needs a new build. No other secret exists. No service account key is needed or allowed.

## 8. Deployment, Rules, data and recovery sequence (action 8)

> **Order and authorized-domain advice superseded 12 December 2026.** The step order below conflicts with the canonical order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md). Use that document for sequence and keep this one for detail. Section 2 (authorized domains) is corrected there too: the `moin-mutton-mart.firebaseapp.com` authentication handler must stay.


This extends MIGRATION-PROPOSAL.md and ACCEPTANCE-RUNBOOK.md. Each step needs its own approval and has one stop condition.

| # | Step | Actor | Pass | Stop if |
|---|---|---|---|---|
| 0 | Freeze the candidate SHA. Run Rules suite, emulator suite, unit, build, browser suite on it. | Developer | All green on that SHA | Any failure |
| 1 | Absence proof (section 3, step 1). Private backup note: current deployed Rules text, API key settings, authorized domains. | Owner/Developer | Zero data confirmed | Any data present |
| 2 | Console changes with no data effect, if approved: API restriction to three APIs (after test); remove unused authorized domains. | Owner (needs key permission) | Smoke test in step 7 still passes | Any API error |
| 3 | Publish Rules from the candidate blob. | Developer | Anonymous GET of catalogue returns 404 | 403, or any unexpected result |
| 4 | Seed `public/catalogue` (section 3). | Developer | GET returns 200 with the seed | Parser or key-set mismatch |
| 5 | Set the five production variables. Deploy the candidate to production. Keep noindex. | Developer | Storefront shows the closed state; response headers as expected | Any wrong host or project |
| 6 | Owner first sign-in, then membership (section 4). | Owner, Developer | Console loads; negative controls pass | Any wrong access |
| 7 | Owner enters real, reviewed values by the audited console. Smoke test: anonymous read, sign-in, sign-out. | Owner | Revision and audit advance by one per save | Conflict or uncertain save |

Rollback, by layer:
- App: redeploy the previous Pages deployment. This does not undo Rules or data.
- Rules: republish the previous Rules text kept in step 1. The previous app and Rules must be a verified compatible pair. Deny-all is always compatible with a storefront that falls back to static, but it stops the owner console.
- Data: before the first owner save, delete the seed. After it, repair forward only. Never restore over a newer revision. Never retry an uncertain save with a new operation ID.
- Key: re-add the removed APIs in the Cloud console.
- Domains: re-add removed authorized domains.

## 9. Test evidence

On base bfee297 plus this change: 168 unit tests passed before the new file; the new file adds 6 (see the handoff for the final count and exact SHA). The emulator suites were not re-run, because Rules did not change. No live service was called. The referrer-restriction behaviour, App Check behaviour and API list reduction are **not** tested live; section 5 says how to test them.

## 10. Remaining manual dependencies

- M01: registrar transfer lock and recovery e-mail access (unverified).
- M04/M05: approve and perform steps 2 to 7 above; own the Cloud console permissions (`apikeys.keys.update`, and a way to list service accounts only if needed; this plan needs neither a service account nor IAM changes).
- Decide the referrer policy question in section 5 (keep `no-referrer` and skip the restriction, or relax to origin after testing).
- Confirm that no Firebase Hosting site serves on `web.app`, and what `www` does.
- Existing owner inputs (rates, units, kidney and chicken basis, claims, FSSAI, hours, approvals) are unchanged.
