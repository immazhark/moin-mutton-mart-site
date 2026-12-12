# Migration, bootstrap and recovery proposal — review only (E04, E18)

Proposal for Part 2 (M04, M05, M09, M12). Nothing here is executed. No script is provided. Never use `catalogue-review.json` as a seed. Real values stay in the trusted consoles, not in git.

> **Order superseded 12 December 2026.** The step order below conflicts with the canonical order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md). Use that document for sequence and keep this one for detail.

## Rules for every step

- Read first. Write only after the owner approves the exact values.
- Each step has one actor, one input, one pass condition and one stop condition.
- A static rollback cannot undo Rules or data. Roll back only to a verified app/Rules pair.
- If a write result is uncertain, read server state first. Never retry with a new operation ID.

## Ordered steps

| # | Step | Pass condition | Stop if |
|---|---|---|---|
| 1 | Freeze candidate SHA from RC-PACKET-1. Record current production deployment, deployed Rules revision and a private export of catalogue and campaign documents. | Backup stored privately; revisions noted | Any value missing |
| 2 | Read-only inventory of live documents: fixed IDs, units, rates, stock, revision, audit entries, membership count. | Matches the 13 IDs (desi retired by owner, so 12 after step 5), or differences listed. No campaign special may name `desi`. | Unknown project or host |
| 3 | Rehearse on emulator (`demo-moin-security`) with synthetic data: 13 IDs, active membership, deny tests, atomic audit, unknown price, legacy leg stock in pieces. Already covered by `npm run test:emulator` (12) and the Rules suite (21). | Both pass on the exact candidate | Any failure |
| 4 | Create an isolated non-production Firebase project and preview host. Set the five PUBLIC_FIREBASE_* names on that preview only. | Preview rejects the production project; noindex holds | Preview points at production |
| 5 | Compatible intermediate state: deploy Rules that accept both the old and new document shape, if the live shape differs. Do this before the app. | Old app still reads and writes | Live app breaks |
| 6 | Owner decisions M02 applied through the audited owner console, not a script: current rates, availability, kidney basis, legacy leg stock reset to grams. | Revision and audit entries advance by one per save | Conflict or uncertain save |
| 7 | Promote the exact candidate SHA to the production target. Production host moinmuttonmart.in. | Read-only smoke passes: reads, owner login, sign-out | Any permission regression |
| 8 | Keep noindex. Indexing needs separate approval (M11) and the canonical-only artifact. | Edge headers checked on real host | Preview hosts lose noindex |

## Negative controls (run before step 7)

Unauthorised write denied. Revoked member denied. Anonymous write denied. Wrong project rejected. Offline save never queued. Kidney numeric rate rejected while the basis is unconfirmed.

## Recovery

Triggers: auth failure, permission regression, inconsistent revision or audit, incompatible units, wrong environment, unexpected quota or billing. Action: stop. If data changed since the backup, repair forward with an audited correction. Do not restore the backup over a newer revision and do not downgrade Rules blindly. Restore only the previous verified app/Rules pair. Record what happened.

## Update 8 December 2026: retiring desi

Publish the Rules from #97 before promoting the app from #99. The new app ignores an older `desi` offer on read and never writes it. After the owner's next save the document holds 12 offers. Rules still allow `desi` as an unpriced ask, so a rollback to the older app also works.

## Addendum, 8 December 2026: six more products
Publish the Rules from #105 before the app: a save that contains shoulder, chops, neck, loin, mince or boneless-chicken is refused without them, and the app writes an `auditExtra/{operationId}` document that the old Rules do not allow. Then deploy the app, then enter the rates from `OWNER-PRICE-SHEET.md` in the owner console. Kidney is per piece. Chicken stays ask-only until its unit is confirmed.

## Addendum, 12 December 2026: current test evidence and advisories (REL-02, SUP-01)

Step 3 counts above are stale. Exact-head CI on main-descended heads: Rules suite 28/28, SDK transaction suite (Vitest) 12/12, browser-emulator 8/8. The deny-all baseline step is a negative control: it must fail with `permission-denied`, and it does. Rules tests cover 13 to 18 offers (`13 + newIds`), revision +1, matching audit and `auditExtra`, stale-revision conflict, revoked and non-member denial, and unchanged-timestamp retention. Local emulator run: not done (no Java in this environment); CI is the evidence. The live document must still match 18 fixed IDs (desi retired) before step 7.

Dev-only advisories in `firebase/` (emulator tooling, never shipped): 13 moderate, including glob GHSA-c6wh-w8c3-cv3g and GHSA-3g3m-2fjr-6pw4, uuid, @opentelemetry/core. Bumping firebase-tools 15.37.0 to 15.39.0 (latest) leaves the count at 13, so it was not applied. `npm audit fix --force` is not safe. Gate stays at `--audit-level=high`. Owner acceptance: none needed for runtime; revisit when firebase-tools ships a fix. Root app: 0 vulnerabilities after the css-what override (#114).
