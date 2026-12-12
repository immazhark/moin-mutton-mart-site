# Part 2 ledger: human-gated release prerequisites (H01 to H11)

Status: review only. Date: 13 December 2026. This ledger adds no new facts. It indexes the order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md) as owner or developer actions that stay BLOCKED until each is separately approved. Nothing here is permission to change production, DNS, Rules, data, membership, API keys, indexing, notifications or billing.

Candidate: freeze the exact SHA of main at release time. [RC-PACKET-2.md](RC-PACKET-2.md) records `a838869` (runtime `c4643df`). Merging the desktop tray change (PR 126) changes the `src` subtree hash, so refresh RC-PACKET-2 before step H05.

| ID | Action | Actor | Needs first | Evidence to record (no secrets, no UIDs) | Status |
|---|---|---|---|---|---|
| H01 | Read-only console inventory: Rules text and revision, `public/catalogue`, `public/campaigns`, every other collection, Authentication users. A 404 on two paths alone does not prove the database is empty. | Owner or developer in the console | none | Dated counts and the chosen path (A or B) | BLOCKED |
| H02 | Path B: private backup of catalogue and campaign documents with revision and audit context. Path A: absence proof (empty Data view, zero usage, zero users). | Developer | H01 | Backup location named privately; proof screenshots kept out of the repository | BLOCKED |
| H03 | Publish the compatible Rules from the candidate blob. | Developer | H01, H02 | Anonymous GET status (404 on Path A, 200 on Path B); old app still works on Path B | BLOCKED |
| H04 | Path A only: seed the closed catalogue (`revision: 1`, requests closed, prices hidden, 18 unpriced offers). Never use `catalogue-review.json`. | Developer (project Owner) | H03 | GET 200 with the seed | BLOCKED |
| H05 | Set the five production variables and deploy the exact candidate SHA with noindex. The production Pages branch deploys `cad4cc3`, which is not proven compatible. Previews keep only their own non-production project. | Developer | H03, H04 or Path B, refreshed RC-PACKET-2 | Deployed SHA, response headers, closed and unpriced storefront | BLOCKED |
| H06 | First owner sign-in, membership creation, negative controls (second account, signed-out, wrong project denied). | Owner, developer | H05 | Pass or fail per control | BLOCKED |
| H07 | Owner enters rates, availability and stock from the owner's own record. Repair forward only after any save. | Owner | H06 | Revision and audit advance by one per save | BLOCKED |
| H08 | Acceptance: device checks, real TalkBack and VoiceOver, field metrics, and the admin CSP enforcement decision (HIGH risk, needs its own plan and rollback). | Owner, developer | H07 | Recorded PASS, FAIL or UNVERIFIED | BLOCKED |
| H09 | Open requests: owner switches `acceptingRequests` on, and `showPrices` if wanted. Last step. | Owner | H08 | Storefront shows rates and the request flow | BLOCKED |
| H10 | Attach `moinmuttonmart.in` to Pages and set canonical redirects. The apex is not attached today. | Owner | H05 | Exact host, redirects, headers | BLOCKED |
| H11 | Indexing and Google Business Profile approval, then remove noindex. Separate approval. | Owner | H09, H10 | Written approval | BLOCKED |

## Owner facts still open

| Item | Why it matters |
|---|---|
| Holiday hours | Hours are 09:00 to 21:00 daily; holiday exceptions are unconfirmed. |
| Real photos for bone-in, liver set, boti, brain, boneless chicken | These show labeled illustrations. No generated meat substitution. |
| Decision on the uncommitted thumbnail work in `moin-rc` | Left untouched until decided. |
| Rate age rule (CONV-02) | No automatic expiry is invented. |
