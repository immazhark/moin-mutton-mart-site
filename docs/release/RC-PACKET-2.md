# Release candidate packet 2 — 12 December 2026

Supersedes [RC-PACKET-1.md](RC-PACKET-1.md), which describes a branch that no longer exists. Public-safe: no config values, UIDs or private data. Verdict: **NOT READY** (code-ready, not launch-ready). No production, DNS, Cloudflare, Firebase Rules or data, membership, billing, indexing or notification change was made.

## Candidate

| Item | Value |
|---|---|
| Baseline | `main` at `c818f2f893b9fc97f001f240644a3e3c73f3f048` (#119). Tree `41ba62837438714dde9a6bfdedc66e123566ef84`. All four `main` workflows passed on it. |
| Candidate | `18cb99d` (#120, squash-merged onto the baseline). Its tree contains the runtime subtrees below. It changes `src/data/products.ts` (three search aliases), tests and documents only. All four `main` workflows passed on it (development verification, Firestore emulator, security scan, unused-code audit), and all 13 PR checks passed at the PR head. |
| Runtime identity | Compare **subtree hashes**, not the commit SHA, because a squash merge gives a new SHA. On the candidate, `git rev-parse <sha>:src` must equal `533a5f6a776d87903a1d85d63b56ab010ae804c2`; `:public` must equal `c45be72a365a463802abc037aa1036372910ae66`; `:firebase` must equal `0e3d5ca04c55a7cb0893f39120bb3101a13c8004`. |
| Blobs (unchanged from baseline) | `firebase/firestore.rules` `d1f256a58992`, `public/_headers` `8e0f2c88fbcf`, `public/robots.txt` `4ab4500d09d7`, `package-lock.json` `cc6e6a7dc4ff`, `firebase/package-lock.json` `430f8569728f`. |
| Lineage | Linear. Production branch `feat/modern-market-storefront` is `cad4cc3`, an ancestor. Promotion is a fast-forward in content terms; the owner decides which branch Pages deploys. |

If any subtree hash differs, stop and re-reconcile. A documents-only follow-up changes none of the three runtime subtrees.

## Compatibility requirements

| Layer | Requirement |
|---|---|
| Rules | Publish `firebase/firestore.rules` from the candidate blob **before** the app. The Rules are identical to the baseline blob, so a project already on the baseline Rules needs no new publish. The app writes `auditExtra/{operationId}`; older Rules refuse it. |
| Data | Catalogue document with 18 offer IDs, or an older document (12 or 13 IDs). The app defaults the six added IDs to disabled "ask" offers and ignores `desi`. Empty database: seed first, see [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md) Path A. |
| Environment | Five names: `PUBLIC_FIREBASE_API_KEY`, `PUBLIC_FIREBASE_AUTH_DOMAIN`, `PUBLIC_FIREBASE_PROJECT_ID`, `PUBLIC_FIREBASE_APP_ID`, `PUBLIC_FIREBASE_ALLOWED_HOST`. Production: project `moin-mutton-mart`, host `moinmuttonmart.in`. Preview: unset, or an isolated non-production project. Values never enter git. |
| Auth | Google sign-in only. The `moin-mutton-mart.firebaseapp.com` handler and `moinmuttonmart.in` stay authorized. |
| Host (added 15 December 2026) | The production build connects only on `https://moinmuttonmart.in` (`validatePublicConfig`); on `*.pages.dev` it stays disconnected. Domain and TLS readiness (H10, LAUNCH-SEQUENCE A3a/B3a) comes before owner sign-in (H06) and rate entry (H07). Requests stay closed and noindex stays while it is done. |
| Indexing | Stays `noindex`. |

## Rollback pair

| Item | Value |
|---|---|
| Verified compatible pair | **None.** Production deployment `cad4cc3` is a preview-era app; its compatibility with live Rules and data was never verified. |
| Safe fallback | Previous Pages deployment plus deny-all Rules. A storefront that falls back to static works with deny-all, but the owner console does not. |
| Rule | Roll back only to a pair verified in step 0 of LAUNCH-SEQUENCE. After any owner save, repair forward; never restore over a newer revision. |

## Evidence on this tree (local clean worktree, 12 December 2026)

| Check | Result |
|---|---|
| `npm ci --ignore-scripts`; root `npm audit` | 0 vulnerabilities |
| `astro check` | 0 errors, 0 warnings, 0 hints |
| Vitest | 182/182 (179 baseline, +2 document-link tests, +1 alias test) |
| Playwright `payload` and `product-photos` | 17/17. Initial CSS 30,956 B of 31,000 (30,505 + 451 `no-js.css`). Raw HTML 62,592 B of 62,800. Gzip: HTML 10,962 B, main CSS 7,222 B. |
| Playwright `focus-sweep` | 7/7: six sweeps (three widths, details closed and open) and one negative control |
| CI | Rules 28/28, SDK 12/12, browser-emulator 8/8 on baseline-descended heads. CI is the evidence; the emulator was not run locally (no Java). |
| Mobile LCP (CI lab, limit 1800 ms) | 1654 to 1804 ms on identical code. Thin margin; unchanged by this candidate. |

The subtree hashes were re-read on `18cb99d` after the merge and match. Documents-only commits after it do not change them; re-check with `git rev-parse <sha>:src` before any deployment.

## Acceptance criteria

1. Subtree hashes above match the deployed commit.
2. Step 0 inventory completed; path chosen from the observed status, not assumed.
3. Negative controls pass: unauthorized write denied; revoked member denied; anonymous write denied; wrong project rejected; offline save not queued.
4. Read-only smoke on the real host: anonymous read, owner sign-in, sign-out.
5. Owner rate entry saves advance revision and audit by exactly one each.
6. Device checks from ACCEPTANCE-RUNBOOK section 3 recorded as pass, fail or unverified. Playwright alone does not pass a device row.
7. Mobile LCP in the CI lab at or under 1800 ms on the deployed SHA.
8. Only then the owner opens requests.

## Remaining gates (all closed until the owner approves each)

Production branch decision; Rules publish; seed or migration; app deployment; owner membership; rate entry; real-device and screen-reader checks; `/admin` CSP enforcement window; DNS and certificate; indexing; FSSAI number; reviews; real photos for mutton with bone, liver set, boti, brain and boneless chicken; holiday hours; accept or tighten the LCP margin and the 44 B CSS headroom.

## Update 13 December 2026: runtime changed by #123

The release candidate for runtime content is now `main` at `c4643df212be5805a9b39953c6b843e755baeff0` (#123, layered button depth and duotone icons). The packet above describes `18cb99d`; use the values below for any deployment.

| Item | Value |
|---|---|
| `src` subtree | `e4f4a23a8022af4217605d77668baef7f261d965` (changed) |
| `public` subtree | `c45be72a365a463802abc037aa1036372910ae66` (unchanged) |
| `firebase` subtree | `0e3d5ca04c55a7cb0893f39120bb3101a13c8004` (unchanged) |
| Rules and headers blobs | unchanged: `firestore.rules` `d1f256a58992`, `_headers` `8e0f2c88fbcf` |
| CSS budgets | initial CSS 30,905 of 31,000 B (95 B free); total raw CSS cap raised from 57,000 to 58,700 B (measured 58,646 B). The owner delegated this decision. |
| CI on the PR head | all 13 checks passed, including Firefox and WebKit smoke, accessibility, desktop and mobile laboratory, Rules, SDK and security. Mobile home LCP 1730 ms (limit 1800), CLS 0.0058. |
| Local | Vitest 182/182, `astro check` 0 errors, new `premium-controls` spec passing. |

Gates are unchanged. A Rules publish is still not needed for this change. Real-device and forced-colours checks of the new button finish remain unverified.

## Update 15 December 2026: runtime changed by #128 and #131

The release candidate for runtime content is now `main` at `a80bcd1dc4b47e854c970997ec7bfbef516530c3` (#131). Use the values below for any deployment; the 13 December values above are superseded.

| Item | Value |
|---|---|
| `src` subtree | `9c3ad47322b8a52413063ef30bd1d047a948138b` (changed) |
| `public` subtree | `c45be72a365a463802abc037aa1036372910ae66` (unchanged) |
| `firebase` subtree | `0e3d5ca04c55a7cb0893f39120bb3101a13c8004` (unchanged) |
| Rules and headers blobs | unchanged: `firestore.rules` `d1f256a58992`, `_headers` `8e0f2c88fbcf`. No new Rules publish is needed for these changes. |
| What changed | #128: `fetchpriority="low"` on the three phone category photos (no pixel change). #131: one CSS selector simplified (computed style identical). #129 changed test tooling only. |
| CSS budgets | initial CSS 30,885 of 31,000 B (115 B free); total raw CSS 58,626 of 58,700 B (74 B free). No cap changed. |
| CI | #131 head: all 11 checks passed. Mobile home LCP 1653 ms (limit 1800), TBT 53 ms, CLS 0.0058. #128 head: LCP 1654 ms. |
| Preview of `main` | see the 15 December entry in [../HANDOFF.md](../HANDOFF.md) |

Acceptance criterion 7 (mobile LCP ≤ 1800 ms on the deployed SHA) still needs the deployed SHA, which does not exist yet. The desktop tray (PR #126) is not in this candidate.

## Update 24 December 2026: runtime changed by #126, #132, #134 and #135

The release candidate for runtime content is `main` after #135 (record the merge SHA in [../HANDOFF.md](../HANDOFF.md), 24 December entry). Squash merges change commit SHAs, so verify a deployment by the subtree hashes below; the 15 December values above are superseded.

| Item | Value |
|---|---|
| `src` subtree | `75641a6caf460a71798edc1a843aa0cc78f2ed36` (changed: #126 tray, #132 atlas timing, #133 LF bytes, #135 accessible names and CSS) |
| `public` subtree | `527a3bf347ec0d9cefbe59749d7049725c74d7ec` (changed: #133 LF bytes, #134 COOP in `_headers`) |
| `firebase` subtree | `0e3d5ca04c55a7cb0893f39120bb3101a13c8004` (unchanged) |
| Rules and headers blobs | `firestore.rules` `d1f256a58992` (unchanged; no Rules publish needed for these changes). `_headers` `9f8e1448e454` (adds COOP same-origin on `/`, `/index.html`, `/privacy`, `/privacy/*`). |
| CSS budgets | initial CSS 30,620 of 31,000 B (380 B free); total raw CSS 58,101 of 58,700 B (599 B free). No cap changed. |
| CI (#135 heads `2e0d351` and `71c5d5e`) | Lighthouse 13.6.0, home mobile: performance 100, accessibility 100, LCP 1656 ms on `2e0d351` and 1730 ms on `71c5d5e` (limit 1800; same runtime, run-to-run spread), CLS 0.0058. Home desktop: accessibility 100 (`label-content-name-mismatch` cleared), LCP 408 ms. axe: 0 violations on every route. SEO 58 to 69 is the intended `noindex`. |
| Rollback | Production still serves `feat/modern-market-storefront` (`cad4cc3`). Keep that branch; rolling back is redeploying it in Cloudflare Pages (owner action). |

Acceptance criterion 7 (mobile LCP ≤ 1800 ms on the deployed SHA) still needs the deployed SHA, which does not exist yet. This candidate includes the desktop tray (#126).

## Update 28 December 2026: candidate frozen, runtime unchanged

The runtime is the same as on 24 December. Tested commit: `e5ef986c490510ee2d32bd5f53d633b8413242fd` (#136), tree `c23b230eabd1f5de52784344e3a5bb097900ab93`. A later documentation-only commit is the same candidate **only if** every hash below still matches (`git rev-parse <sha>:<path>`).

| Path | Git object |
|---|---|
| `src` | `75641a6caf460a71798edc1a843aa0cc78f2ed36` |
| `public` | `527a3bf347ec0d9cefbe59749d7049725c74d7ec` |
| `firebase` | `0e3d5ca04c55a7cb0893f39120bb3101a13c8004` |
| `firebase/firestore.rules` | `d1f256a58992936361906ccd9e6aeb5812fea16b` |
| `public/_headers` | `9f8e1448e4549ffe0f026a60bf3ec4c2cbae4f54` |
| `public/robots.txt` | `4ab4500d09d7ae7d98cc962835e549ce8867abd7` |
| `package.json` | `8a078bd5c883cb8fcae57804b85b34ac03af3b2b` |
| `package-lock.json` | `d8fcea1662c38bd618376a7730dd4d712e0915cb` |
| `firebase/package-lock.json` | `430f8569728fd64e841e512a85066b61652a2ad5` |

| Check | Result on 28 December |
|---|---|
| Preview | `https://9d16a78f.moin-mutton-mart-site.pages.dev/`, deployment `9d16a78f-dc2e-447a-b9ab-c18bc79dca9b`. All 90 served files are byte-identical to a clean local build. |
| Clean install, `astro check`, Vitest | Exit 0; 0 errors, 0 warnings, 0 hints; 183/183 |
| Chromium, Firefox smoke, WebKit smoke | 160/160, 3/3, 3/3 |
| Firestore Rules, SDK transactions | 28/28, 12/12 |
| `npm audit` | Root 0. `firebase/` emulator tooling 13 moderate and 1 low; not shipped, not forced. |
| CI on `e5ef986`, second attempt | 51587826350, 51587826446, 51587826470, 51587826412: success |
| Laboratory run 52325630366 | Mobile home LCP 1657 ms (limit 1800), CLS 0.0058, TBT 44 ms, transfer 363,728 B. Desktop LCP 407 ms. Lighthouse accessibility 100. axe: 0 violations. These are lab values, not field data. |
| Production-shaped build (five variables set, dummy key and app ID) | 159 of 160 Chromium tests pass. The other one asserts the unconfigured admin page, so it does not apply. One photo test timed out under machine load and passed when run again. On a wrong host the build stayed disconnected and made no external request. No real key was used. |

**Rollback pair (replaces "None" above).** `cad4cc3` makes no Firebase calls, so it cannot conflict with any Rules or data. It rebuilds from git; the HTML matches the live page except for one generated Astro island ID. It is not fit for customers, and its deployment may be deleted after H05. Use the app order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md), "Rollback by layer".

## Update, 29 December 2026: separate refinement candidate

The candidate frozen on 28 December is unchanged and stays the reference. A visual refinement was approved by the owner and merged to `main` as `32898d4` (#138); see [../qa/STOREFRONT-REFINEMENT-2026-12-29.md](../qa/STOREFRONT-REFINEMENT-2026-12-29.md). It is **not** the release candidate until this packet records the new subtree hashes, after the "Mutton with bone" photo change is reviewed. `firebase/` and `public/_headers` are identical to the frozen candidate. Production verdict: **NO-GO**.

## Update, 29 December 2026: new release candidate

This replaces the 28 December candidate. It contains the approved refinement (#138) and the owner-confirmed "Mutton with bone" photo (#139). Tested commit: `3536f99669e6f10542d6c055e90bd94d1dc09ff4`, tree `a471dd01bab1339cbbd0d9f4cda7d032b2c35c20`. A later documentation-only commit is the same candidate **only if** every hash below still matches.

| Path | Git object |
|---|---|
| `src` | `bf907cc839b939a1b0736be6fc19f1a7f14b72db` |
| `public` | `b838e781ba6bf8bc956244b7626bce851a412137` |
| `firebase` | `0e3d5ca04c55a7cb0893f39120bb3101a13c8004` |
| `firebase/firestore.rules` | `d1f256a58992936361906ccd9e6aeb5812fea16b` |
| `public/_headers` | `9f8e1448e4549ffe0f026a60bf3ec4c2cbae4f54` |
| `public/robots.txt` | `4ab4500d09d7ae7d98cc962835e549ce8867abd7` |
| `package.json` | `8a078bd5c883cb8fcae57804b85b34ac03af3b2b` |
| `package-lock.json` | `d8fcea1662c38bd618376a7730dd4d712e0915cb` |
| `firebase/package-lock.json` | `430f8569728fd64e841e512a85066b61652a2ad5` |

| Check | Result on 29 December |
|---|---|
| CI on `3536f99` | 52496349408 (check, unit, build, full Chromium), 52496349428 (Rules), 52496349442 (security), 52496349415 (unused code): success |
| CI on #139 head `f8dc0b5` (identical tree) | All 11 checks pass, including the SDK emulator, Firefox and WebKit smoke, and the three laboratories |
| Mobile home LCP (limit 1800 ms) | 1653 to 1658 ms in six of six laboratory runs. Laboratory values, not field data. |
| Not repeated | The production-shaped build was last run in full on 28 December |

Public observations on 29 December: `moinmuttonmart.in` uses Cloudflare name servers and answers HTTP with a redirect to HTTPS, which times out. The domain is not attached to the Pages project. Anonymous reads of `public/catalogue` and `public/campaigns` return 403. The only Production deployment is `09954dd3` (`cad4cc3`).

The owner instructed on 29 December to merge and complete the steps to go live. H01 (console inventory) is the next step and was waiting for console access when this was written.

## Update, 31 December 2026: new release candidate

This replaces `3536f99`. The owner approved it in writing on 31 December: correct NFA-01 and NFA-02, merge, and freeze the result without another question, if every mandatory check passes.

**Candidate:** the squash-merge commit of #147. **The freeze takes effect** when all required checks pass on #147 and on that commit. The description of #147 records the commit, the CI runs and the checked preview. The candidate is valid **only if** every hash below matches (`git rev-parse <sha>:<path>`). A later documentation-only commit is the same candidate under the same condition.

| Path | Git object | Against `3536f99` |
|---|---|---|
| `src` | `f7b239ae7da5e88017f6453a728822603f8f77d8` | Changed |
| `public` | `0dc253e56cf8ed81d4efd21b8dcb510f0e6273fc` | Changed |
| `firebase` | `e2b7c51573a39d3e8009b8d155ceff79c56c0e01` | Changed: test tools only |
| `firebase/firestore.rules` | `d1f256a58992936361906ccd9e6aeb5812fea16b` | Same |
| `public/_headers` | `464ec91332507efa507654db5b38e601b904db73` | Changed: rules for `/cuts/` |
| `public/robots.txt` | `4ab4500d09d7ae7d98cc962835e549ce8867abd7` | Same |
| `package.json` | `8a078bd5c883cb8fcae57804b85b34ac03af3b2b` | Same |
| `package-lock.json` | `d8fcea1662c38bd618376a7730dd4d712e0915cb` | Same |
| `firebase/package-lock.json` | `ec1060d37e0f3eb0a4836860fc526eae549edac4` | Changed: test tools only |

**Not repeated:** the production-shaped build was last run in full for #146. H05 must check it again with the real variables.

**Production verdict: NO-GO** until H01 to H10 are done. The freeze gives no permission for any of them.

## Update, 1 January 2027: candidate deployed

`015de9f3f7678a6e9929d8d80b770cd6b6078970` is the current production deployment on `pages.dev`, with the hashes of 31 December and the real variables. This completes the check that the 31 December update left for H05. Evidence: [PART-2-LEDGER.md](PART-2-LEDGER.md), observations of 1 January (H05). The rollback branch for `cad4cc3` is now `backup/production-cad4cc3`.

**Launch verdict: still NO-GO** until H10 and the later steps are done.
