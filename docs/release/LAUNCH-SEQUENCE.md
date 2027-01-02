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
| [PART-2-LEDGER.md](PART-2-LEDGER.md) (13 Dec); this document before 15 Dec | Ledger: domain attachment (H10) after opening requests (H09). This document: no domain step at all. | Owner sign-in and rate entry cannot happen without the domain. `validatePublicConfig` in `src/lib/catalogue/public-config.ts` accepts the production project only on host `moinmuttonmart.in` (and only over HTTPS). On `*.pages.dev` the production build stays disconnected, and the owner signs in at `https://moinmuttonmart.in/admin/`. Corrected 15 December 2026: step 2a below. |

## The fixed order (both paths)

1. **Compatible Rules** (published from the candidate blob).
2. **Controlled app deployment** (exact candidate SHA, production variables, noindex kept).
   - **2a. Domain and TLS readiness** on `moinmuttonmart.in` (attached, certificate active, noindex kept, requests still closed). Added 15 December 2026.
3. **Owner rate entry** in the audited owner console.
4. **Acceptance** (smoke test, negative controls, device checks).
5. **Opening requests** (owner switches `acceptingRequests` on, last).

Steps 1 to 5, with 2a, never reorder. A path may add steps between them (below). It may not move an owner action ahead of the app on the production host, and it may not open requests before acceptance.

## Evidence rules (15 December 2026)

- **A status code does not identify the deployed Rules.** An anonymous GET returning 403 is consistent with the old deny-all Rules, but an API-key restriction, App Check enforcement or another Rules text also returns 403. A 404 or 200 shows only that the read was allowed. The evidence for deployed Rules is the text and publish time in the Firestore Rules tab, recorded privately and compared with the candidate blob. Use the GET only to corroborate.
- **Absent documents and zero usage do not prove an empty database.** The evidence is the full inventory in the Data view (every root collection), the Authentication user list, and the recorded Rules text. Usage counters cover only the period the console shows; they support the inventory and never replace it.
- **Backup check before any write.** Open the backup (Path B) or the recorded inventory and Rules text (Path A) and confirm it is readable and matches the live revision.

## Step 0, before either path: freeze and inventory (read-only)

| Check | Pass condition | Stop if |
|---|---|---|
| Candidate | The SHA in [RC-PACKET-2.md](RC-PACKET-2.md) is frozen. Its subtree hashes match. | Any hash differs |
| Rules in use | Record the deployed Rules text and publish time privately, from the Firestore Rules tab. Not from a status code. | Unknown or unreadable |
| Project and host | Project `moin-mutton-mart`, host `moinmuttonmart.in`. Record privately whether the apex is attached to Pages, its certificate status, and the full DNS record set, mail included. | Any other project or host |
| Document inventory | Read the Firestore Data view for every root collection. Then an anonymous GET of `public/catalogue` and `public/campaigns` as corroboration. **404 on these two paths does not prove the database is empty: it only means those two documents are absent. 200 means an existing catalogue. 403 does not identify the Rules (see Evidence rules); read the Rules tab.** | Any unexpected status, or the Data view not read |
| Absence proof (empty path only) | Data view shows no collection; Authentication shows zero users; Rules text recorded. Usage showing zero reads, writes and deletes supports this but is not proof on its own. | Any non-zero value, or any of the three not recorded |
| Private backup (existing path only) | Export of the catalogue and campaign documents, with revision and audit context. Opened and checked against the live revision. | Backup missing or unreadable |

Choose the path from the inventory. Do not guess.

## Path A: empty Firestore database

| # | Step | Actor | Pass | Stop if |
|---|---|---|---|---|
| A1 | Publish Rules from the candidate blob. | Developer | Rules tab shows the candidate text; publish time recorded privately. Anonymous GET of `public/catalogue` returns 404 (corroboration only). | Rules text differs, or GET returns anything other than 404 |
| A2 | Seed `public/catalogue` in the console with the closed, no-claim fields in MANUAL-OPS-CHECKPOINT-002 section 3. Use `revision: 1`, `acceptingRequests: false`, `showPrices: false`, one offer per product ID (18), every offer disabled, unpriced, `ask`. Never use `catalogue-review.json`. | Developer (project Owner) | GET returns 200 with the seed | Parser or key-set mismatch |
| A3 | Set the five variables in the **Production** environment first (they are build-time values), then deploy the candidate from git. Keep noindex. Read "Cloudflare facts for A3 and A3a" below before starting. | Developer | On the `*.pages.dev` production alias the storefront stays disconnected (static, unpriced), because the code refuses the production project there. Headers and noindex as expected. | Wrong host or project, or the alias connects to production |
| A3a | **Domain and TLS readiness.** Attach `moinmuttonmart.in` to the Pages project (DNS change, separate approval). Keep mail and every other DNS record. `www`, if present, redirects to the apex. Requests stay closed; noindex stays. | Owner (DNS), Developer | `https://moinmuttonmart.in` serves the candidate SHA with a valid certificate; storefront reads the closed, unpriced catalogue; `X-Robots-Tag: noindex` and the noindex meta tag are present | Certificate pending or invalid, wrong SHA, noindex missing, any unrelated DNS record changed |
| A4 | First owner sign-in at `https://moinmuttonmart.in/admin/` (needs A3a; expect "access denied"), read the UID privately, create `admins/<uid>` with `active: true`, owner reloads. Run the negative controls. | Owner, Developer | Console loads. Second account and signed-out user are denied. | Any wrong access |
| A5 | **Owner rate entry.** Owner enters each rate, availability and stock from the owner's own record, then saves. | Owner | Revision and audit advance by one per save | Conflict or uncertain save |
| A6 | **Acceptance.** Read-only smoke test, device checks from ACCEPTANCE-RUNBOOK section 3. | Owner, Developer | All pass or are recorded as unverified | Any failure |
| A7 | **Open requests.** Owner switches `acceptingRequests` on and, if wanted, `showPrices`. | Owner | Storefront shows rates and the request flow | Any mismatch |

The first owner save creates `audit/<operationId>` in the same batch. Do not create `audit/*` by hand.

## Path B: existing catalogue

The document may hold 12 offers (before #105), 13 (with the retired `desi`), or 18. The app reads all three: missing added IDs become disabled "ask" offers and `desi` is ignored. Rules accept `desi` only as an unpriced "ask".

| # | Step | Actor | Pass | Stop if |
|---|---|---|---|---|
| B1 | Read-only inventory (offer IDs, units, rates, stock, revision, audit entries, membership count). List every difference from the 18 IDs. Check no campaign special names `desi`. Check legacy leg stock: any value counted in pieces must be reset to grams by the owner, never converted. | Developer | Differences listed and agreed | A campaign names `desi`, or a unit is uncertain |
| B2 | Publish the **compatible** Rules (the candidate blob). The old app must still read and write. | Developer | Rules tab shows the candidate text; old app still works; anonymous GET returns 200 (corroboration only) | Live app breaks, or Rules text differs |
| B3 | Set the five production variables and deploy the candidate. Keep noindex. Do not overwrite the live document. | Developer | As A3: disconnected on `*.pages.dev`, headers and noindex as expected | Any permission regression |
| B3a | **Domain and TLS readiness.** As A3a. | Owner (DNS), Developer | As A3a, and the storefront reads the existing catalogue without error | As A3a |
| B4 | Confirm existing membership on `https://moinmuttonmart.in/admin/` (needs B3a). If the owner is already a member, run the negative controls. If not, follow A4. | Owner, Developer | Console loads; denials hold | Any wrong access |
| B5 | **Owner rate entry** through the console. The first save writes the six added products and `auditExtra` in one batch. Reset legacy leg stock. | Owner | Revision and audit advance by one per save | Conflict or uncertain save |
| B6 | **Acceptance.** As A6. | Owner, Developer | As A6 | Any failure |
| B7 | **Open requests.** As A7. | Owner | As A7 | Any mismatch |

## Owner rate entry rules (A5 and B5)

- Rates come from the owner's own record, on the day. The repository holds no live rates; the dated December figures in OWNER-PRICE-SHEET.md and `catalogue-review.json` are history, not a source. `catalogue-review.json` is a review fixture, not a seed.
- Every chicken product needs a rate or "Ask for rate" before requests open. Publication blocks a chicken product with no rate. A saved rate stays visible until the owner changes it. See [CONV-02 in DELTA-AUDIT-RESPONSE.md](../qa/DELTA-AUDIT-RESPONSE.md).
- Kidney is per piece with a minimum of 2.

### First entry of all 18 rates (H07): one file, one save

Done on 2 January 2027 (ledger, H07 observations). Do not load that file again. The method stays valid for a later change of many rates, with the revision of that day.

The console already has the path. **Load backup** puts a file into the draft only. **Save changes** is the normal audited save. This replaces about 90 separate inputs and gives one revision.

1. The owner gives the 18 rates of the day in rupees, and the exceptions: not sold, sold out, or a known stock quantity.
2. Engineering writes one private file in the console's own backup format, outside the repository, and checks it with `decodeBackup` of the live commit. In the file `acceptingRequests` and `showPrices` are false. Each confirmed rate has `priceVisibility` "inherit", so it stays hidden while the shop setting is off. A rate that the owner did not confirm stays empty with "ask".
3. An active administrator opens `https://moinmuttonmart.in/admin/`, checks "Live now: revision 1" and "Saved · revision 1" in the bar at the bottom, and selects **Load backup**.
4. Select **Save changes**. Nothing is saved yet: **Check before you save** lists each old and new rate. Compare each line with the owner's list. The list must not show "Customer requests" or "Saved rates": both switches stay off.
5. Tick the box for the marked rates and select **Save now** one time. Expected: "Saved successfully. Revision 2."
6. Engineering reads the public document one time: revision 2, the 18 rates of the file, requests closed, prices hidden. The Rules refuse a save without its audit record.

- **Uncertain save:** keep the tab open and select **Verify / retry**. Do not load the file again. **Conflict:** stop.
- **A saved rate is public data.** The site hides it, but anyone can read the public document. Save only rates that may be public.
- The file holds no identity. Keep it private and never commit it.
- Chicken rates change daily. Check them again on the day when requests open (H09).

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

## Cloudflare facts for A3 and A3a (checked 28 December 2026)

Sources: Cloudflare Pages documentation for [rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/), [limits](https://developers.cloudflare.com/pages/platform/limits/), [branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/) and [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

- **A preview cannot be promoted by rollback.** Preview deployments are not valid rollback targets. A3 needs a new production build from git.
- **The production build is not byte-identical to the preview.** The five variables change four JavaScript bundles and the HTML that names them. Verify A3 by commit SHA, subtree hashes, headers and behaviour, not by comparing hashes with the preview.
- **If the production branch becomes `main`, every later merge to `main` goes live** while automatic production deployments are on. Turn them off for the launch window, or stop merging.
- **The apex showed the registrar parking page until 1 January 2027, when it was attached** (ledger, H10 observations). On 28 December `http://moinmuttonmart.in` returned "Parking Page" and HTTPS connected but timed out with no response. A3a must replace the parking records at the apex. Record their values privately first. Use **Custom domains > Set up a custom domain** in the dashboard; it creates the DNS record. The API does not, and a hand-made CNAME without the attachment gives error 522.

## Rollback by layer (app layer corrected 28 December 2026)

- App, first choice: the owner switches `acceptingRequests` off. No deployment is needed.
- App, broken build: roll back to an earlier **production** deployment of the candidate. The first one is `8c89f131-3a01-415b-9f5e-8b6391d36699` (1 January 2027), so a rollback within the candidate needs a second one. The list of released deployments is in [IMPLEMENTATION_STATUS.md](../IMPLEMENTATION_STATUS.md), row "Production".
- App, `cad4cc3` (25 November): do not rely on its existing deployment. Cloudflare deletes deployments older than 30 days unless they are current production or among the 100 newest, so it can disappear as soon as A3 replaces it. It can be rebuilt from branch `backup/production-cad4cc3`; keep that branch. Since H05, `feat/modern-market-storefront` holds the candidate. It makes no Firebase calls, so it cannot conflict with Rules or data, but it is labelled "Design preview" and has old quantity units. Do not show it to customers.
- An app rollback does not undo Rules or data.
- Rules: republish the Rules text recorded in step 0. Use only a verified compatible app and Rules pair. Deny-all is always compatible with a storefront that falls back to static, but it stops the owner console.
- Data: on the empty path, before the first owner save, the seed may be deleted. After any owner save, repair forward only. Never restore over a newer revision. Never retry an uncertain save with a new operation ID.
- Keys and domains: re-add anything removed.

## Gates that stay closed

DNS, indexing, notifications, billing, production promotion and any live write each need their own explicit owner approval. Passing a test here authorizes none of them. A3a and B3a are the DNS gate: approving them does not open indexing or requests.

Owner-and-developer identifiers H01 to H11 for these steps are defined only in [PART-2-LEDGER.md](PART-2-LEDGER.md), with a cross-reference to the A and B steps.
