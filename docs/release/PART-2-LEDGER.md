# Part 2 ledger: human-gated release prerequisites (H01 to H11)

Status: review only. Date: 13 December 2026, corrected 15 and 28 December 2026, statuses updated 2 January 2027. This ledger adds no new facts. It indexes the order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md) as owner or developer actions that stay BLOCKED until each is separately approved. Nothing here is permission to change production, DNS, Rules, data, membership, API keys, indexing, notifications or billing.

**Canonical identifiers.** This ledger is the only definition of H01 to H11. The IDs are stable and are never renumbered, so older references stay valid. The execution order is not numeric:

**H01 → H02 → H03 → H04 (Path A only) → H05 → H10 → H06 → H07 → H08 → H09 → H11**

Any other H-numbering (for example in an external manual-operations prompt) is not canonical. Map it through the "Launch step" and "Older IDs" columns below before acting on it.

Candidate: freeze the exact SHA of main at release time. [RC-PACKET-2.md](RC-PACKET-2.md) records the frozen candidate in its update of 31 December 2026 (the merge commit of #147). Any later runtime change alters the `src` or `public` subtree hash: refresh RC-PACKET-2 before step H05.

| ID | Action | Actor | Needs first | Launch step | Older IDs | Evidence to record (no secrets, no UIDs) | Status |
|---|---|---|---|---|---|---|---|
| H01 | Read-only console inventory: Rules text and publish time (Rules tab), `public/catalogue`, `public/campaigns`, every other collection in the Data view, Authentication users, and the domain state (Pages attachment, certificate, full DNS record set). A 404 on two paths alone does not prove the database is empty, and a 403 alone does not identify the deployed Rules. | Owner or developer in the console | none | Step 0 | Checkpoint 002 §8 step 1 | Dated counts and the chosen path (A or B) | DONE 1 January 2027: Path A |
| H02 | Path B: private backup of catalogue and campaign documents with revision and audit context, opened and checked against the live revision. Path A: absence proof (empty Data view, zero Authentication users, recorded Rules text; zero usage supports but does not prove absence). | Developer | H01 | Step 0 | Checkpoint 002 §3 step 1, §8 step 1 | Backup location named privately; proof screenshots kept out of the repository | DONE 1 January 2027: Path A absence proof |
| H03 | Publish the compatible Rules from the candidate blob. | Developer | H01, H02 | A1, B2 | Checkpoint 002 §8 step 3 | Rules tab text equals the candidate blob, publish time recorded privately; anonymous GET status as corroboration (404 on Path A, 200 on Path B); old app still works on Path B | DONE 1 January 2027: live text equals the candidate blob, except for the missing final newline |
| H04 | Path A only: seed the closed catalogue (`revision: 1`, requests closed, prices hidden, 18 unpriced offers). Never use `catalogue-review.json`. | Developer (project Owner) | H03 | A2 | Checkpoint 002 §3 steps 3-4, §8 step 4 | GET 200 with the seed | DONE 1 January 2027: created once by script, an exception approved by the owner; anonymous GET 200 with the seed |
| H05 | Set the five production variables and deploy the exact candidate SHA with noindex. Previews keep only their own non-production project. | Developer | H03, H04 or Path B, refreshed RC-PACKET-2 | A3, B3 | Checkpoint 002 §8 step 5 | Deployed SHA, response headers; storefront disconnected on `*.pages.dev` | DONE 1 January 2027: deployment `8c89f131`, commit `015de9f` |
| H10 | Attach `moinmuttonmart.in` to Pages: certificate active, `www` redirects to the apex, mail and other DNS records kept, noindex kept, requests closed. | Owner (DNS), developer | H05 | A3a, B3a | Checkpoint 002 §10 (M01 registrar items) | Exact host serves the deployed SHA; valid certificate; `X-Robots-Tag` and meta noindex present; DNS record set before and after (private) | DONE 2 January 2027: domain attached 1 January; Cloudflare analytics script off and `www` redirects to the apex since 2 January |
| H06 | First owner sign-in at `https://moinmuttonmart.in/admin/`, membership creation, negative controls (second account, signed-out, wrong project denied). | Owner, developer | H05, H10 | A4, B4 | Checkpoint 002 §4, §8 step 6 | Pass or fail per control | DONE 2 January 2027: one temporary administrator (the developer); every control passed. The owner's own account follows at handover |
| H07 | Owner enters rates, availability and stock from the owner's own record. Repair forward only after any save. | Owner | H06 | A5, B5 | Checkpoint 002 §8 step 7 | Revision and audit advance by one per save | DONE 2 January 2027: revision 2, one save by the temporary administrator |
| H08 | Acceptance: device checks, real TalkBack and VoiceOver, field metrics, and the admin CSP enforcement decision (HIGH risk, needs its own plan and rollback). | Owner, developer | H07 | A6, B6 | ACCEPTANCE-RUNBOOK §3 | Recorded PASS, FAIL or UNVERIFIED | IN PROGRESS, 2 January 2027: automated checks done, `/admin/` policy decided. M1 and M2 passed, also on candidate `3190aee`. Left: the owner console on a real phone with test data, and sign-in for M3: "H08: what is left" below |
| H09 | Open requests: owner switches `acceptingRequests` on, and `showPrices` if wanted. Last step before indexing. | Owner | H08 | A7, B7 | none | Storefront shows rates and the request flow | BLOCKED |
| H11 | Indexing and Google Business Profile approval, then remove noindex. Separate approval. | Owner | H09, H10 | Gates that stay closed | ACCEPTANCE-RUNBOOK §7 | Written approval | BLOCKED |

## Public observations, 28 December 2026

These support H01, H02 and H10. They close none of them: the console evidence is still required.

- Anonymous GET of `public/catalogue` and `public/campaigns`: 403 on both. This fits deny-all Rules but does not prove them.
- `https://moin-mutton-mart-site.pages.dev/` still serves the `cad4cc3` build.
- The apex serves the registrar parking page over HTTP and times out over HTTPS. `www`, MX and TXT records: none found in public DNS.
- Rollback: the `cad4cc3` deployment is not a dependable target after H05. See "Rollback by layer" in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md).

## Observations, 31 December 2026

From public DNS, the domain registry and the Cloudflare command line, read only. They support H01, H05 and H10 and close none of them: the Firebase console is still to be read.

| Subject | Fact |
|---|---|
| Why `moinmuttonmart.in` does not work | It is not attached to the Pages project. The project's only domain is `moin-mutton-mart-site.pages.dev`. Cloudflare answers for the apex, redirects HTTP to HTTPS, and then waits for another server that does not answer: no response in 25 seconds |
| Not the cause | The registration is active until 24 November 2027. The name servers are Cloudflare's, DNSSEC is valid, and the certificate for the apex is valid until 23 February 2027 |
| `www`, MX, TXT | No records in public DNS |
| Not readable from outside | The apex record that points to the other server. Record its value from the Cloudflare DNS page before H10 |
| Production deployment | One: `09954dd3-1976-4337-a785-c17d734c9202`, branch `feat/modern-market-storefront`, `cad4cc3` |
| Pages variables | `NODE_VERSION` only, in production and preview. No secrets. The five Firebase variables are not set |
| Anonymous read of `public/catalogue` and `public/campaigns` | 403 on both. This does not identify the Rules |

## Observations, 1 January 2027 (H01 to H04)

The owner approved H03 and H04. Source of the rows up to 20:28: the owner's console screenshots, checked by ChatGPT. The engineer who wrote this entry did not see them. They stay outside the repository. The engineer read the later rows directly from the Google APIs. Times are IST.

| Time | Fact | Supports |
|---|---|---|
| 20:18 | Firebase project `moin-mutton-mart`, default Firestore database, no collection visible, Spark free plan | H01, H02 |
| 20:19 | The deny-all Rules text then in use was captured. Its publish time in the console: 27 November 2026, 02:17 | H01, H02 |
| 20:20 | Zero Authentication users | H01, H02 |
| 20:21 | Cloudflare Free plan. Two proxied apex A records, TTL Auto. No `www`, MX or TXT record | H01, H10 |
| 20:26 | The candidate Rules were published. Intended blob: `d1f256a58992936361906ccd9e6aeb5812fea16b` | H03 |
| 20:28 | Anonymous GET of `public/catalogue`: 404 `NOT_FOUND` | H03 |
| After 20:28 | The full live Rules text was read and compared with the blob of `015de9f`. The project has one Firestore release with one file, last updated at 20:26:47. Live: 11,218 bytes. Candidate: 11,219 bytes. The only difference is the final newline, which the live text does not have | H03 |
| 20:45:24 | `public/catalogue` was created. A signed-in read just before it returned 404. The create had the condition "must not exist", ran once and returned 200 | H04 |
| After 20:45 | Anonymous GET of `public/catalogue`: 200. Every field equals the seed, and the document passes the parser of `015de9f` | H04 |

- **Path A** (empty database). The Pages attachment and certificate facts are in the observations of 31 December.
- **Limits:** usage counters were not reported; they only support the absence proof. The 404 shows that the read was allowed. It does not identify the Rules text.
- **H03 is closed.** The newline has no effect on the Rules. The live text has its own Git hash, `bc64042111c1979b60826fbba7127c51d60f269f`, for this reason.
- **H04 is closed.** Stored state: `schemaVersion` 1, `revision` 1, `operationId` `bootstrap-2027-01-01`, requests closed, prices hidden, exactly 18 offers. No offer is enabled, priced or stocked. Creation and update times are equal, so nothing changed the document after the create.
- **H04 method:** Checkpoint 002 section 3 allows the first document only from the Firebase console. On 1 January the owner approved one scripted create as an exception. It used the owner's Google sign-in in the Firebase command line, with no service account key. The command line was signed out afterwards. The exception is used; the console-only rule applies again.
- **H04 checks before the write:** the seed passed the parser of `015de9f`, and 9 damaged seeds were rejected. On the local emulator with the candidate Rules, a second create returned 409 and changed nothing, and an anonymous create returned 403.
- **Undo:** Checkpoint 002 section 3. The seed may be deleted in the console only before the first owner save.

## Observations, 1 January 2027 (H05)

The owner approved H05 in writing. Source of the first row: the owner's console screenshots, checked by ChatGPT. The engineer read the other rows from the Cloudflare command line, Git and the live site. Times are IST.

| Time | Fact |
|---|---|
| 21:00 | The five variables are saved in the Pages Production environment. `NODE_VERSION` is unchanged |
| 21:05 | Read back from Cloudflare: Production has `NODE_VERSION` and the five variables. Preview has `NODE_VERSION` only. No value was printed or kept |
| 21:05 | The values pass `validatePublicConfig` of `015de9f` on `moinmuttonmart.in`. It rejects them on `moin-mutton-mart-site.pages.dev`, `www.moinmuttonmart.in` and `localhost`. The API key and the app ID belong to the same Firebase project |
| 21:06 | Branch `backup/production-cad4cc3` created at `cad4cc3ce9579b4bf0e1fa3a1a7c9314ef0d969c` |
| 21:06 | `feat/modern-market-storefront` moved from `cad4cc3` to `015de9f3f7678a6e9929d8d80b770cd6b6078970`: fast-forward, no force |
| 21:07 | Production deployment `8c89f131-3a01-415b-9f5e-8b6391d36699` succeeded: branch `feat/modern-market-storefront`, commit `015de9f`. Git started it; there was no manual deployment |

Checks after the deployment, each done once:

| Subject | Result |
|---|---|
| Deployed revision | `https://moin-mutton-mart-site.pages.dev` serves the same bytes as `8c89f131` on five routes. Against the preview of the same commit, 33 shared files are identical. Only script files that contain the variables have other names |
| noindex and security headers | Header and meta noindex are present. The repository tests `security-headers`, `owner` and `not-found-csp` ran against the live address: 12 passed, 1 skipped because it applies only to a build without variables |
| Fail-closed on `pages.dev` | No request to Firebase or to any other outside host. 18 products, no price. `/admin/` shows "Owner access is not connected" and has no sign-in button |
| Closed catalogue with the real variables | The deployed files were opened under the name `moinmuttonmart.in` inside one test browser; DNS was not used. The page made two reads: `public/catalogue` 200 and `public/campaigns` 404 (that document does not exist). It showed "The shop is not taking requests right now", "Requests paused" on every card, no price and no WhatsApp request link |

- **H05 is closed.** No DNS, domain, Firestore data, Rules, billing, membership or indexing change.
- **Limit on `pages.dev`:** this address cannot read the catalogue, so it cannot know that requests are closed. By design it offers "Continue with unpriced enquiry", which opens a WhatsApp draft without a price. The closed state applies on `moinmuttonmart.in`, after H10. Do not give the `pages.dev` address to customers.
- **Limit of the test browser check:** it does not prove the real domain, certificate or redirect. H10 must check those.

## Observations, 1 January 2027 (H10)

The owner approved and made the DNS change. Source of the first three rows: the owner's Cloudflare screenshots, checked by ChatGPT. The engineer checked the rest from public DNS, the Cloudflare command line and the live site, read only, after 23:48. Times are IST.

| Time or subject | Result |
|---|---|
| 23:23 | Full DNS list recorded privately, for rollback |
| 23:39 | Cloudflare proposed one CNAME, `moinmuttonmart.in` to `moin-mutton-mart-site.pages.dev`, in place of the two apex A records |
| 23:48 | `moinmuttonmart.in` is Active with SSL enabled |
| DNS | Two public resolvers return Cloudflare addresses for the apex. Name servers unchanged. MX, TXT and `www`: no record, as before. The Pages project lists the domain. A proxied record hides its CNAME target from public DNS |
| Certificate | Valid and trusted: `CN=moinmuttonmart.in`, Google Trust Services, TLS 1.3, ends 1 April 2027 |
| HTTP to HTTPS | 301 to the same path and query on `https://moinmuttonmart.in` |
| Deployed revision | 78 files, requested by a plain client, are byte-identical to `8c89f131` (`015de9f`). For browsers, see item 1 below |
| noindex and security headers | Header and meta noindex on all five page types, 404 included. Security headers equal those of `8c89f131` |
| Catalogue | `public/catalogue` 200: revision 1, 18 offers, none enabled, requests closed, prices hidden. `public/campaigns` 404 (that document does not exist) |
| Shop page | "The shop is not taking requests right now", "Requests paused" on all 18 cards, no price, no usable add button. The general WhatsApp contact links remain and carry no request text |
| `/admin/` | Connected: it shows "Continue with Google". Nobody signed in |

**On 1 January two items were left. Both are Cloudflare settings. Both were corrected on 2 January; see the next section:**

1. **Cloudflare adds an analytics script.** Every HTML page sent to a browser on this domain has one extra tag, `static.cloudflareinsights.com/beacon.min.js`. Without that tag the pages equal `8c89f131`. `pages.dev` does not have it. Cloudflare [turns this on for free domains](https://developers.cloudflare.com/speed/observatory/rum-beacon/). The enforced policy blocks it on `/`, `/cuts/` and `/privacy/`. It can load on the 404 page, and it did load on `/admin/`, where the full policy only reports. The privacy page says that the site adds no analytics trackers. Correction: [Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/), **Manage site**, **Disable**. Do this before H06.
2. **`www` does not exist.** `www.moinmuttonmart.in` has no DNS record, so it gives an error and does not redirect. The H10 row asks for a redirect; LAUNCH-SEQUENCE A3a asks for it only if `www` is present. Correction: a proxied `www` record and one redirect rule to the apex. Otherwise the owner accepts in writing that `www` stays absent.

Not blocking, for later:

- On this domain Cloudflare lets browsers keep `robots.txt`, fonts and images for 4 hours (`max-age=14400`). On `pages.dev` they are checked each time. Remember this at H11 and when an image is replaced under the same name.
- There is no HSTS header. It was deferred until the domain was attached and can be assessed after H10.

## Observations, 2 January 2027 (H10 closed)

The owner approved and made both changes. Source of the rows up to 00:43: the owner's Cloudflare screenshots, checked by ChatGPT. The engineer who wrote this entry did not see them. The engineer checked the live site from 00:45, read only. Times are IST.

| Time or subject | Result |
|---|---|
| 00:33 | Real User Measurements (Web Analytics) set to Disable for `moinmuttonmart.in`. The owner confirmed the update |
| 00:39 | Redirect rule "WWW to Apex HTTPS" deployed and enabled: `http*://www.moinmuttonmart.in/*` to `https://moinmuttonmart.in/${2}`, 301, query string kept |
| 00:43 | DNS: apex CNAME to `moin-mutton-mart-site.pages.dev`, proxied, unchanged. New `www` A record `192.0.2.1`, proxied. That address is a documentation address: Cloudflare answers, and no server is behind it. No other DNS change |
| Analytics script | Absent. In a real browser (Chromium), `/`, `/cuts/`, `/privacy/` and `/admin/` have no `cloudflareinsights` tag and make no request to it. The HTML of all four, as the browser receives it, is byte-identical to `pages.dev` |
| `www` redirect | Over HTTP and HTTPS: one 301 to the same path and query on `https://moinmuttonmart.in`, then 200. Checked with `/`, `/cuts/?a=1&b=two%20words` and `/privacy/?ref=x`. No loop. The certificate is valid for `www` |
| noindex | Header present on the four pages |

- **H10 is closed.** The other H10 evidence is in the observations of 1 January and was not repeated.
- **Limit:** the 404 page was not opened again. The analytics setting applies to the whole domain.
- **Unchanged:** deployment `8c89f131` (`015de9f`), Firestore data, Rules, billing, membership, indexing, requests and prices.

## Observations, 2 January 2027 (H06)

Source of the first table: the developer's screenshots and confirmations, checked by ChatGPT. The engineer who wrote this entry did not see them. They stay outside the repository. Times are IST.

| Time | Fact |
|---|---|
| Before sign-in | The developer confirmed 2-step verification on the personal Google account |
| 01:01 | Google sign-in worked on `https://moinmuttonmart.in/admin/`. Without a membership the page showed "Access not authorised" |
| 01:08 | The approved temporary administrator membership was created in the Firebase console: one root-level document in `admins`, with `active` set to the Boolean true |
| 01:10 to 01:11 | The administrator opened the console: revision 1, 18 products, zero edits, prices hidden, requests closed |
| 01:12 | A signed-out visitor in a private window saw only the sign-in page |
| 01:17 | A second Google account (the business account) signed in and was refused: "Access not authorised" |

The engineer checked the technical controls from 01:21, without signing in:

| Control | Result | Evidence |
|---|---|---|
| Second account | PASS | 01:17 above |
| Signed-out visitor | PASS | 01:12 above. Live server at 01:21, no sign-in: reading or listing `admins` and `audit`, and listing `public`, each returned 403 |
| Anonymous write | PASS | Live server at 01:21: writes to `public/catalogue`, `admins` and `audit` each returned 403. Each write had a condition that can never be true, so it could not store anything even with wrong Rules |
| Wrong project or host | PASS | Live: the pages equal deployment `8c89f131` and name only `moin-mutton-mart.firebaseapp.com`. Firebase accepts sign-in from four domains: the apex, `firebaseapp.com`, `web.app` and `localhost`; no `pages.dev` or `www`. H05 showed that the live values are refused on every other host. `tests/firebase-config.test.ts`, and one extra check of a complete configuration of another project on the production host: refused |
| Write by a signed-in account that is not a member | PASS, emulator | Rules and SDK tests of `fff029f`, whose tree equals `015de9f`: CI runs 52961608707 and 52961608793 |
| Revoked member | PASS, emulator | The same two CI runs, including a member who is already signed in. Not tried on the live project, because that changes the membership |
| Offline save is never queued | PASS, emulator | No test covered this, so it ran once, with a connection that was really cut. The save failed with `unavailable`. After the client was online again, the revision did not change and no audit record appeared. The same save worked when it was retried on purpose |

- **H06 is closed.** The live catalogue has not changed since 1 January, 20:45:24 (server time of the document): revision 1, no product enabled or priced, requests closed, prices hidden.
- **The kidney control** in MIGRATION-PROPOSAL no longer applies. Kidney has a confirmed basis, per piece.
- **Limit, Rules text:** the page decides "Access not authorised" after it reads the account's own membership. That the server refuses a write by such an account is shown by the emulator tests. The live Rules text was read and compared on 1 January (H03) and was not read again. The live answers of 2 January fit it.
- **Limit, `/admin/` security policy:** the browser console was not recorded during the sign-ins, so they are no evidence for CSP enforcement (H08).
- **For a repeat of the offline check:** `disableNetwork()` of the Firestore SDK does not stop a transaction. Cut the connection itself.
- **Handover, later:** [OWNER-DECISIONS.md](OWNER-DECISIONS.md), part A "H06, administrator accounts" and part B row 19.

## Observations, 2 January 2027 (H07)

Source of the first table: the developer's screenshots, checked by ChatGPT. The engineer who wrote this entry did not see them. They stay outside the repository. Times are IST.

| Time | Fact |
|---|---|
| 01:37 | Owner console: revision 1, 18 products, draft up to date |
| 01:41 | The validated backup was loaded into the draft. Nothing was published |
| 01:46 | Review before the save: 18 listed, 18 edited, none sold out, requests off, rates off |
| 01:48 | "Saved successfully. Revision 2." Then: 18 listed, no unsaved edits, requests off, rates off |

The engineer read the live public record one time at 01:51, without signing in, and decoded it with the code of the release. The approved rates are not repeated here, because live rates are not stored in this repository.

| Check | Result | Evidence |
|---|---|---|
| Revision | PASS | 2, one more than before. Server time of the save: 01:47:50 |
| Products | PASS | Exactly the 18 product IDs, all listed |
| Rates | PASS | All 18 equal the list that was approved on 2 January, and equal the validated backup |
| Units | PASS | The charging basis of each product in the release equals the approved list. The units in the backup equal the release. Live chicken is ordered by the bird and priced per kg, so the site gives no total for it. Kidney keeps its minimum of 2 |
| Availability and stock | PASS | "Confirm with shop" and unknown stock (an explicit null) on all 18 |
| Settings | PASS | Requests closed, saved rates hidden. Each product follows the shop setting |
| Whole record | PASS | The editable content is identical to the validated backup. No account identifier in the public record |
| Storefront | PASS | Live home page in a real browser (Chromium, 390 px): 18 products, no rupee amount anywhere in the page, "The shop is not taking requests right now", "Requests paused" on all 18 |
| Campaigns | PASS, unchanged | `public/campaigns` does not exist (404) |
| Deployment and noindex | PASS, unchanged | The home page is byte-identical to deployment `8c89f131`. The production branch is at `015de9f`. The noindex header and meta tag are present |
| Audit record | PASS, indirect | The save has the random operation ID that the console makes, and all 36 change times equal the one save time. The console writes the catalogue and its audit records in one transaction, and the Rules refuse that save without them (`hasNewMatchingAudit`; emulator tests) |

- **H07 is closed.**
- **Limit, audit record:** nobody opened it. Only a signed-in administrator can read it, and the engineer does not sign in. It is not needed to close H07. To look at it: Firebase console, Data view, `audit`, the document whose name is the `operationId` in `public/catalogue`.
- **Repair forward only.** The closed first catalogue can no longer simply be deleted. Correct a mistake with one more save in the console.
- **Saved rates are public data** from now on, although the site hides them.
- **The console of the browser shows one 404** on the home page, for the campaigns that do not exist. This is by design.

## Observations, 2 January 2027 (H08, automated checks)

H08 and decision M4 were approved in writing on 2 January. The engineer ran E1 to E4 and the forced-colours check at 02:06 IST on `https://moinmuttonmart.in`, in Chromium 159, at 390 px and 1440 px: 77 checks, 77 passed. The test browser blocked every request that is not a read, and every WhatsApp address. None of either was attempted.

| # | Check | Result | Evidence |
|---|---|---|---|
| E1 | 404 page | PASS | Unknown address: status 404, noindex header and meta tag, no analytics script, no request to another host, link back to the shop |
| E2 | Live shop, closed | PASS | All 18 products with the right name, "Requests paused" and a disabled Add button. 18 detail sheets without a rate. No rupee amount anywhere in the document. Search: "raan", "gurda", "gizzard" and a word without a match. Focus returns after the details close. The console shows only the expected 404 for the campaigns |
| E3 | Rehearsal of H09 | PASS | The real record, with the two settings switched on only inside the test browser. All 18 rates and units are right on cards, details and basket lines. First amounts are right; kidney starts at 2 and is never 1. Totals are right; with live chicken there is no total. WhatsApp text: right number, names, amounts, pickup and estimate; with live chicken no amount of money. The link was read and never opened |
| E4 | `/admin/`, signed out | PASS | No violation of the enforced policy. The report-only policy gives three messages: see the post-launch task below |
| E5 | Forced colours | PASS, emulated | Viewed in screenshots at both widths: cards, details, basket and the ready state are readable, and the selected state is clear |
| E5 | Laboratory speed | PASS, laboratory only | Lighthouse 13.6.0 on the live home page, on the same kind of GitHub runner as the release gate (run 53196865441). Mobile, 3 runs: LCP 1360, 1002 and 1130 ms (limit 1800), TBT 22, 36 and 15 ms (limit 150), CLS 0.006 or less (limit 0.02). Desktop, 1 run: LCP 406 ms, TBT 0 ms, CLS 0.002. Accessibility 100. SEO 69 because noindex is on, as intended. Best practices 96 because of the expected 404 for the campaigns. `pages.dev`, the same files without the catalogue reads, gives similar values: LCP 1172, 1169 and 1088 ms |

- **Nothing changed in production.** The live record has the same server time before and after the run (revision 2, requests closed, prices hidden), and noindex is on.
- **Finding H08-F1, small, not blocking:** on wide screens (measured at 1024, 1280 and 1440 px; the style rule starts at 900 px), "Representative image" sits too close under the availability line on the cards of Boti set, Brain and Boneless chicken. The two text boxes overlap by 4.5 px; both lines stay readable. Phones and tablets are right (gap 5.6 px). Cause: the negative margin of `.image-note` in `src/styles/global.css`, added with #147. The correction changes the release, so it waits for the next one.
- **Seen in forced colours, small:** the Add button has no border there. Its plus sign and its text are readable.
- **Limits:** one browser engine, and not a real phone. E3 does not prove the owner's two switches; H09 does.
- **Limit, speed:** these are laboratory values and not the speed for real visitors. Real-user speed is UNVERIFIED until the site has visitors.
- **Slow computer:** on the engineer's PC the same test was over the limits: LCP 2613 to 3169 ms and TBT 614 to 1438 ms in the 3 runs that were recorded. `pages.dev` was over them there too (one recorded run: LCP 1930 ms, TBT 886 ms), and Lighthouse warned that the PC is too slow for its model. This is not a failure of the gate, but it shows that a weak phone can be slower than the runner. Watch the loading in M2.

### Post-launch task: enforce the `/admin/` policy (PL-CSP)

**Decision, 2 January 2027 (M4):** the stricter policy of `/admin/` stays report-only for the launch. The enforced headers stay as they are. The release `015de9f` does not change for this decision. PL-CSP is a separate hardening task after the launch, with its own approval, rollback and deployment. It does not block H08, H09 or H11.

**Do not enforce the present text.** It would stop the owner console from starting. The three messages of E4 are all from code that Astro puts into the page to start the console:

| Blocked now | Directive | Content |
|---|---|---|
| 1 inline style | `style-src 'self'` | The display rule for `astro-island` |
| 2 inline scripts | `script-src` | The `client:load` starter and the island loader |

Work for PL-CSP: allow these three by hash, or remove the need for them; generate the hashes in the build, because an Astro update changes them. Then record one real sign-in and one save on a test project with the browser console open. Enforce only after zero messages. Sign-in was not part of E4, so its messages are still unknown.

## H08: what is left

E1 to E5 and M4 are done: see the section above.

**Reported by the owner on 2 January 2027, for the version before #155:** M1 (iPhone, Safari, VoiceOver) PASS and M2 (Android, Chrome, TalkBack) PASS, all 11 rows, with no message sent; production shows no rates and is closed for requests. Signing out of the console on a phone: PASS. Device models and system versions were not recorded.

**Reported by the owner on 2 January 2027, for the storefront on the final preview (candidate `3190aee`):** iPhone PASS and Android PASS. Device models and system versions were not recorded. Do not repeat.

**Reported by the owner on 2 January 2027, for release `2997550` in production:** the look is approved, and Campaigns opens fast. The device was not named, so this does not close item 1 or 2. The storefront passes above are for `3190aee`; #159 changed colours on the storefront, and nobody has reported it on the two phones.

H08 stays open for two things only:

1. **Owner console on a real phone (ADM-01 to ADM-08): PENDING.** The preview of `main` has no Firebase configuration, and a save in production changes the real shop. Use the isolated test copy, branch `qa/admin-acceptance` (never merge it): https://qa-admin-acceptance.moin-mutton-mart-site.pages.dev/admin/. Same console and save logic, made-up rates in the browser tab, no Firebase SDK. It does not test Google sign-in or the Firestore Rules; the emulator suites and H06 cover those.
2. **M3, sign-in only:** nobody recorded a successful sign-in on the phone that will be used for the daily rates.

| # | Check | Who |
|---|---|---|
| M1 | iPhone, Safari: the 11 rows of "Real phone check" in [LAUNCH-READINESS-2026-12-29.md](LAUNCH-READINESS-2026-12-29.md), with VoiceOver in row 10 | A person with the phone |
| M2 | Android, Chrome: the same 11 rows on mobile data, with TalkBack in row 10 | A person with the phone |
| M3 | On the phone that will be used for the rates: sign in at `https://moinmuttonmart.in/admin/`, look, sign out. **No save** | Temporary administrator |

- **Address for the first M1 and M2:** `https://moin-mutton-mart-site.pages.dev/`. It was the same deployment as production, and the basket and the WhatsApp step work there without rates. On the domain they are closed until H09. Look at the domain once on each phone: no rates, requests closed.
- **Never send the WhatsApp message.**
- **Field speed data (INP, Core Web Vitals):** UNVERIFIED. It needs real visitors, so it cannot be finished before the launch.
- **Advised before H09, not an H08 gate:** the butcher check of the cut guide (same document).
- **On the day of H09:** the owner confirms the three chicken rates again, because they change daily.

## Correction, 15 December 2026

The 13 December version listed H10 (domain) after H09 and gave H06 no domain prerequisite. That order could not be executed: `validatePublicConfig` in `src/lib/catalogue/public-config.ts` accepts the production project only on host `moinmuttonmart.in` over HTTPS, and the owner signs in at `https://moinmuttonmart.in/admin/`. On `*.pages.dev` the production build stays disconnected. H10 now comes after H05 and before H06. Requests stay closed until H09 and noindex stays until H11. No ID was renumbered. The 13 December text is in git history at `a60d15c`.

## Owner facts still open

| Item | Why it matters |
|---|---|
| Holiday hours | Hours are 09:00 to 21:00 daily; holiday exceptions are unconfirmed. |
| Real photos for brain, boneless chicken and boti set | Since 30 December these show AI-generated representative images, which the owner approved for temporary use (#146). Real photos replace them. |
| Decision on the thumbnail work on local branch `feat/sell-all-photographed-products` (`6bdadff`) | Not in the candidate. Left untouched until decided. |
| Rate age rule (CONV-02) | No automatic expiry is invented. |
