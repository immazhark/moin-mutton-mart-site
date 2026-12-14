# Launch sequence (canonical, review only)

Status: review only. Nothing here is executed and nothing here is permission to change production, DNS, Rules, data, membership, API keys, indexing, notifications or billing. Each external step needs its own approval from the owner. Real UIDs, keys and screenshots stay out of this repository.

This document replaces the earlier, conflicting orders in [MIGRATION-PROPOSAL.md](MIGRATION-PROPOSAL.md) (steps 5 to 7), [MANUAL-OPS-CHECKPOINT-002.md](MANUAL-OPS-CHECKPOINT-002.md) section 8, [ACCEPTANCE-RUNBOOK.md](ACCEPTANCE-RUNBOOK.md) section 4 and the "Launch order" in [OWNER-PRICE-SHEET.md](OWNER-PRICE-SHEET.md). Those documents keep their detail (negative controls, seed fields, rollback by layer). This document sets the order. Where they disagree, this one wins.

## Why the old orders conflicted

| Source | Order it gave | Defect |
|---|---|---|
| MIGRATION-PROPOSAL | Rules (5), owner rates (6), promote app (7) | The owner enters rates in the app's owner console. Rates cannot be entered before the app that contains the console is deployed. |
| OWNER-PRICE-SHEET | Rules, app, rates | Correct order, but it assumes a catalogue document already exists. It does not say how an empty database gets one. |
| MANUAL-OPS-CHECKPOINT-002 section 8 | Rules, seed, app, owner sign-in, rates | Correct for an empty database only. It does not cover an existing catalogue. |
| ACCEPTANCE-RUNBOOK section 4 | Migration and Rules together, then app | Does not separate Rules from data, and says "13 IDs". The product list is 18 (desi retired). |

## The fixed order (both paths)

1. **Compatible Rules** (published from the candidate blob).
2. **Controlled app deployment** (exact candidate SHA, production variables, noindex kept).
3. **Owner rate entry** in the audited owner console.
4. **Acceptance** (smoke test, negative controls, device checks).
5. **Opening requests** (owner switches `acceptingRequests` on, last).

Steps 1 to 5 never reorder. A path may add steps between them (below). It may not move an owner action ahead of the app, and it may not open requests before acceptance.

## Step 0, before either path: freeze and inventory (read-only)

| Check | Pass condition | Stop if |
|---|---|---|
| Candidate | The SHA in [RC-PACKET-2.md](RC-PACKET-2.md) is frozen. Its subtree hashes match. | Any hash differs |
| Rules in use | Record the deployed Rules text and revision privately. | Unknown or unreadable |
| Project and host | Project `moin-mutton-mart`, host `moinmuttonmart.in`. | Any other project or host |
| Document inventory | Anonymous GET of `public/catalogue` and `public/campaigns`. **404 on these two paths does not prove the database is empty. It only means those two documents are absent: read the Firestore Data view for every other collection first. 200 means existing catalogue. 403 means the old deny-all Rules are still active (then also read the Firestore Data view).** | Any unexpected status |
| Absence proof (empty path only) | Data view shows no collection; Usage shows zero reads, writes and deletes; Authentication shows zero users. | Any non-zero value |
| Private backup (existing path only) | Export of the catalogue and campaign documents, with revision and audit context. | Backup missing |

Choose the path from the inventory. Do not guess.

## Path A: empty Firestore database

| # | Step | Actor | Pass | Stop if |
|---|---|---|---|---|
| A1 | Publish Rules from the candidate blob. | Developer | Anonymous GET of `public/catalogue` returns 404, not 403 | 403, or any other result |
| A2 | Seed `public/catalogue` in the console with the closed, no-claim fields in MANUAL-OPS-CHECKPOINT-002 section 3. Use `revision: 1`, `acceptingRequests: false`, `showPrices: false`, one offer per product ID (18), every offer disabled, unpriced, `ask`. Never use `catalogue-review.json`. | Developer (project Owner) | GET returns 200 with the seed | Parser or key-set mismatch |
| A3 | Set the five production variables and deploy the candidate. Keep noindex. | Developer | Storefront shows the closed, unpriced state. Headers as expected. | Wrong host or project |
| A4 | First owner sign-in (expect "access denied"), read the UID privately, create `admins/<uid>` with `active: true`, owner reloads. Run the negative controls. | Owner, Developer | Console loads. Second account and signed-out user are denied. | Any wrong access |
| A5 | **Owner rate entry.** Owner enters each rate, availability and stock from the owner's own record, then saves. | Owner | Revision and audit advance by one per save | Conflict or uncertain save |
| A6 | **Acceptance.** Read-only smoke test, device checks from ACCEPTANCE-RUNBOOK section 3. | Owner, Developer | All pass or are recorded as unverified | Any failure |
| A7 | **Open requests.** Owner switches `acceptingRequests` on and, if wanted, `showPrices`. | Owner | Storefront shows rates and the request flow | Any mismatch |

The first owner save creates `audit/<operationId>` in the same batch. Do not create `audit/*` by hand.

## Path B: existing catalogue

The document may hold 12 offers (before #105), 13 (with the retired `desi`), or 18. The app reads all three: missing added IDs become disabled "ask" offers and `desi` is ignored. Rules accept `desi` only as an unpriced "ask".

| # | Step | Actor | Pass | Stop if |
|---|---|---|---|---|
| B1 | Read-only inventory (offer IDs, units, rates, stock, revision, audit entries, membership count). List every difference from the 18 IDs. Check no campaign special names `desi`. Check legacy leg stock: any value counted in pieces must be reset to grams by the owner, never converted. | Developer | Differences listed and agreed | A campaign names `desi`, or a unit is uncertain |
| B2 | Publish the **compatible** Rules (the candidate blob). The old app must still read and write. | Developer | Old app still works; anonymous GET returns 200 | Live app breaks |
| B3 | Set the five production variables and deploy the candidate. Keep noindex. Do not overwrite the live document. | Developer | Storefront reads the existing catalogue without error | Any permission regression |
| B4 | Confirm existing membership. If the owner is already a member, run the negative controls. If not, follow A4. | Owner, Developer | Console loads; denials hold | Any wrong access |
| B5 | **Owner rate entry** through the console. The first save writes the six added products and `auditExtra` in one batch. Reset legacy leg stock. | Owner | Revision and audit advance by one per save | Conflict or uncertain save |
| B6 | **Acceptance.** As A6. | Owner, Developer | As A6 | Any failure |
| B7 | **Open requests.** As A7. | Owner | As A7 | Any mismatch |

## Owner rate entry rules (A5 and B5)

- Rates come from the owner's own record. The repository holds no rates. `catalogue-review.json` is a review fixture, not a seed.
- Every chicken product needs a rate or "Ask for rate" before requests open. Publication blocks a chicken product with no rate. A saved rate stays visible until the owner changes it. See [CONV-02 in DELTA-AUDIT-RESPONSE.md](../qa/DELTA-AUDIT-RESPONSE.md).
- Kidney is per piece with a minimum of 2.

## Authorized domains (SEC-01, corrects MANUAL-OPS-CHECKPOINT-002 section 2)

Firebase sign-in opens `https://<authDomain>/__/auth/handler`. The app sets `authDomain` to `moin-mutton-mart.firebaseapp.com`. Firebase documents that this redirect domain must be in the authorized domains list, and that the page origin (`continue_uri`) must also be authorized.

| Domain | Action | Reason |
|---|---|---|
| `moin-mutton-mart.firebaseapp.com` | **Keep. Do not remove.** | It hosts the Firebase authentication handler. Removing it breaks Google sign-in. |
| `moinmuttonmart.in` | **Keep.** | It is the page origin that starts sign-in. |
| `localhost` | Optional removal, after approval. | The app refuses the production project on localhost, so it gains nothing. Developers use the emulator. |
| `moin-mutton-mart.web.app` | Optional removal, after approval and after confirming no Firebase Hosting site serves from it. | The app does not use it. |
| `www.moinmuttonmart.in` | Do not add. | Sign-in is not possible there and the app does not need it. |

Procedure for any removal: change one entry, then test sign-in (popup, sign-out, sign-in again) on an isolated project first, then on production only with approval. Re-add the entry at once if sign-in fails. Production Firebase stays isolated from every preview: a preview may use only its own non-production project and exact preview host. Never add a preview host to the production project.

## Rollback by layer (unchanged)

- App: redeploy the previous Pages deployment. This does not undo Rules or data.
- Rules: republish the Rules text recorded in step 0. Use only a verified compatible app and Rules pair. Deny-all is always compatible with a storefront that falls back to static, but it stops the owner console.
- Data: on the empty path, before the first owner save, the seed may be deleted. After any owner save, repair forward only. Never restore over a newer revision. Never retry an uncertain save with a new operation ID.
- Keys and domains: re-add anything removed.

## Gates that stay closed

DNS, indexing, notifications, billing, production promotion and any live write each need their own explicit owner approval. Passing a test here authorizes none of them.
