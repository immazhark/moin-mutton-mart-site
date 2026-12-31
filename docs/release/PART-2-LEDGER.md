# Part 2 ledger: human-gated release prerequisites (H01 to H11)

Status: review only. Date: 13 December 2026, corrected 15 and 28 December 2026. This ledger adds no new facts. It indexes the order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md) as owner or developer actions that stay BLOCKED until each is separately approved. Nothing here is permission to change production, DNS, Rules, data, membership, API keys, indexing, notifications or billing.

**Canonical identifiers.** This ledger is the only definition of H01 to H11. The IDs are stable and are never renumbered, so older references stay valid. The execution order is not numeric:

**H01 → H02 → H03 → H04 (Path A only) → H05 → H10 → H06 → H07 → H08 → H09 → H11**

Any other H-numbering (for example in an external manual-operations prompt) is not canonical. Map it through the "Launch step" and "Older IDs" columns below before acting on it.

Candidate: freeze the exact SHA of main at release time. [RC-PACKET-2.md](RC-PACKET-2.md) records the frozen candidate in its update of 31 December 2026 (the merge commit of #147). Any later runtime change alters the `src` or `public` subtree hash: refresh RC-PACKET-2 before step H05.

| ID | Action | Actor | Needs first | Launch step | Older IDs | Evidence to record (no secrets, no UIDs) | Status |
|---|---|---|---|---|---|---|---|
| H01 | Read-only console inventory: Rules text and publish time (Rules tab), `public/catalogue`, `public/campaigns`, every other collection in the Data view, Authentication users, and the domain state (Pages attachment, certificate, full DNS record set). A 404 on two paths alone does not prove the database is empty, and a 403 alone does not identify the deployed Rules. | Owner or developer in the console | none | Step 0 | Checkpoint 002 §8 step 1 | Dated counts and the chosen path (A or B) | BLOCKED |
| H02 | Path B: private backup of catalogue and campaign documents with revision and audit context, opened and checked against the live revision. Path A: absence proof (empty Data view, zero Authentication users, recorded Rules text; zero usage supports but does not prove absence). | Developer | H01 | Step 0 | Checkpoint 002 §3 step 1, §8 step 1 | Backup location named privately; proof screenshots kept out of the repository | BLOCKED |
| H03 | Publish the compatible Rules from the candidate blob. | Developer | H01, H02 | A1, B2 | Checkpoint 002 §8 step 3 | Rules tab text equals the candidate blob, publish time recorded privately; anonymous GET status as corroboration (404 on Path A, 200 on Path B); old app still works on Path B | BLOCKED |
| H04 | Path A only: seed the closed catalogue (`revision: 1`, requests closed, prices hidden, 18 unpriced offers). Never use `catalogue-review.json`. | Developer (project Owner) | H03 | A2 | Checkpoint 002 §3 steps 3-4, §8 step 4 | GET 200 with the seed | BLOCKED |
| H05 | Set the five production variables and deploy the exact candidate SHA with noindex. The production Pages branch deploys `cad4cc3`, which is not proven compatible. Previews keep only their own non-production project. | Developer | H03, H04 or Path B, refreshed RC-PACKET-2 | A3, B3 | Checkpoint 002 §8 step 5 | Deployed SHA, response headers; storefront disconnected on `*.pages.dev` | BLOCKED |
| H10 | Attach `moinmuttonmart.in` to Pages: certificate active, `www` redirects to the apex, mail and other DNS records kept, noindex kept, requests closed. The apex is not attached today. | Owner (DNS), developer | H05 | A3a, B3a | Checkpoint 002 §10 (M01 registrar items) | Exact host serves the deployed SHA; valid certificate; `X-Robots-Tag` and meta noindex present; DNS record set before and after (private) | BLOCKED |
| H06 | First owner sign-in at `https://moinmuttonmart.in/admin/`, membership creation, negative controls (second account, signed-out, wrong project denied). | Owner, developer | H05, H10 | A4, B4 | Checkpoint 002 §4, §8 step 6 | Pass or fail per control | BLOCKED |
| H07 | Owner enters rates, availability and stock from the owner's own record. Repair forward only after any save. | Owner | H06 | A5, B5 | Checkpoint 002 §8 step 7 | Revision and audit advance by one per save | BLOCKED |
| H08 | Acceptance: device checks, real TalkBack and VoiceOver, field metrics, and the admin CSP enforcement decision (HIGH risk, needs its own plan and rollback). | Owner, developer | H07 | A6, B6 | ACCEPTANCE-RUNBOOK §3 | Recorded PASS, FAIL or UNVERIFIED | BLOCKED |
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

## Correction, 15 December 2026

The 13 December version listed H10 (domain) after H09 and gave H06 no domain prerequisite. That order could not be executed: `validatePublicConfig` in `src/lib/catalogue/public-config.ts` accepts the production project only on host `moinmuttonmart.in` over HTTPS, and the owner signs in at `https://moinmuttonmart.in/admin/`. On `*.pages.dev` the production build stays disconnected. H10 now comes after H05 and before H06. Requests stay closed until H09 and noindex stays until H11. No ID was renumbered. The 13 December text is in git history at `a60d15c`.

## Owner facts still open

| Item | Why it matters |
|---|---|
| Holiday hours | Hours are 09:00 to 21:00 daily; holiday exceptions are unconfirmed. |
| Real photos for brain, boneless chicken and boti set | Since 30 December these show AI-generated representative images, which the owner approved for temporary use (#146). Real photos replace them. |
| Decision on the thumbnail work on local branch `feat/sell-all-photographed-products` (`6bdadff`) | Not in the candidate. Left untouched until decided. |
| Rate age rule (CONV-02) | No automatic expiry is invented. |
