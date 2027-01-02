# Implementation status

Current state only. Updated 2 January 2027. History is in [HANDOFF.md](HANDOFF.md); requirement matrix in [qa/DESIGN-IMPLEMENTATION.md](qa/DESIGN-IMPLEMENTATION.md); visual fidelity in [qa/FIDELITY-MATRIX.md](qa/FIDELITY-MATRIX.md); the 24 December audit register in [qa/CLOSEOUT-2026-12-24.md](qa/CLOSEOUT-2026-12-24.md).

**Read first:** [release/RC-PACKET-2.md](release/RC-PACKET-2.md) (frozen release candidate, updates of 31 December and 1 January at the end), [release/PART-2-LEDGER.md](release/PART-2-LEDGER.md) (H01 to H11), [release/LAUNCH-SEQUENCE.md](release/LAUNCH-SEQUENCE.md) (manual launch order), [release/OWNER-DECISIONS.md](release/OWNER-DECISIONS.md) (decided and outstanding).

## Verdict

**The release candidate is live on `https://moinmuttonmart.in`; not launched.** H01 to H05 (1 January 2027), H10, H06 and H07 (2 January 2027) are done: the Firestore Rules are published, the catalogue holds the 18 approved rates at revision 2, the five Production variables are set, and the site is live with noindex (`015de9f` at first, then `5657da2`, and `2997550` since 2 January). The domain passed the certificate, redirect, revision, noindex and closed-catalogue checks. Cloudflare's analytics script is off and `www` redirects to the apex. Requests are closed and prices hidden. One temporary administrator (the developer) can open the owner console; a signed-out visitor and a second Google account cannot. All 18 products are listed with "Confirm with shop" and unknown stock, and the site shows no rate. Indexing, notifications and spending are untouched. **H08, acceptance, is in progress.** The automated checks passed on the live domain on 2 January, and the `/admin/` policy stays report-only for the launch. Left: two real phones and one sign-in on a phone, in the ledger, "H08: what is left". Evidence and status: [release/PART-2-LEDGER.md](release/PART-2-LEDGER.md).

## Open for owner review

**Latest release: `2997550` (#159), live since 2 January 2027, 19:58 IST, approved by the owner.** Mutton red accents, a brighter owner console, and an eight-second limit on owner reads, so a stuck connection no longer locks Campaigns. Details: last entry of [HANDOFF.md](HANDOFF.md). The paragraph below is the release before it.

**Released candidate: `3190aee7a14ed0a96fa1095bdfb49a0f3697dfde` on `main`** (https://main.moin-mutton-mart-site.pages.dev). It holds the corrective storefront release (#155) and the owner console correction ADM-01 to ADM-08 (#156). It is in production since 2 January 2027, 18:41 IST, as `5657da2` (same site code, later documents), approved by the owner. Findings and decisions: [qa/MOBILE-PREMIUM-UI-RC-01.md](qa/MOBILE-PREMIUM-UI-RC-01.md). H09 and H11 stay blocked.

The storefront refinement (#138), the bone-in photo (#139) and the cut guide with the premium storefront work (#141) are merged to `main`, preview only. Audit fixes (#142) and final quality fixes (#144) are merged too. The owner decisions of 30 December (sheep guide, Boti set contents, three temporary representative images) are merged in #146. #147 corrects two findings of the independent audit of 30 December: the liver set names its four parts (NFA-01), and the three temporary pictures have a visible label (NFA-02). The verification results, the 59-item register, and the owner and butcher checks: [release/LAUNCH-READINESS-2026-12-29.md](release/LAUNCH-READINESS-2026-12-29.md).

## Where `main` stands

| Item | Value |
|---|---|
| Release candidate | `3190aee7a14ed0a96fa1095bdfb49a0f3697dfde` (#156), released as `5657da2cc0ec9f28d02ec7745c4d7d3d073a2d5c`, then `29975502370337efd34732bd89065c5765751893` (#159), which is in production. Before them: `015de9f3f7678a6e9929d8d80b770cd6b6078970` (#147), with the hashes in RC-PACKET-2, update of 31 December. Compare **subtree hashes**, not commit SHAs. |
| Runtime changes since the 15 December candidate `a80bcd1` | #126 desktop tray after the hero (UX-03), #132 atlas fetched after the load event, #133 LF line endings (blob bytes only), #134 COOP on storefront and privacy, #135 category accessible names, `domutils` override, overridden-declaration CSS removal. |
| Production | Cloudflare Pages deploys `feat/modern-market-storefront`, now at `2997550`: deployment `54259ce9-5e5f-4979-8a03-b5d5c4a3f68a`, 2 January 2027. For a rollback: `5657da2`, deployment `14180085-b2c7-479b-8b5e-637edc51a51b`; before that `015de9f`, deployment `8c89f131-3a01-415b-9f5e-8b6391d36699`. **A push to that branch goes live.** Merges to `main` build previews only. The earlier production commit is kept on `backup/production-cad4cc3`; do not delete either branch. Rollback: LAUNCH-SEQUENCE, "Rollback by layer". The owner decides whether Pages should follow `main` (OWNER-DECISIONS B1). |

## Completed (merged to `main`)

#111 to #125 as recorded in HANDOFF (obsidian storefront, LCP recovery, premium buttons and icons, delta audit response). Since then:

| PR | What |
|---|---|
| #126 | Desktop tray appears only after the hero (UX-03 option 3). Merged by the repository owner on 14 December 2026 (UTC). |
| #127, #130 | Launch documents: domain and TLS (H10) before owner sign-in (H06); evidence rules for Rules and empty-database claims. |
| #128 | `fetchpriority="low"` on the three phone category photos (mobile LCP 1730 → 1654 ms in CI). |
| #129 | Preview-server listen backlog 5 → 128; IST opening-hour edge tests. |
| #131 | One dead `:not()` removed (+20 B CSS headroom). |
| #132 | Cut atlas SVG fetched only after the page load event. |
| #133 | `* text=auto eol=lf`; HANDOFF.md is now valid UTF-8. |
| #134 | `Cross-Origin-Opener-Policy: same-origin` on `/`, `/index.html`, `/privacy`, `/privacy/*`; `/admin` keeps the default for the Google sign-in popup. Tray tests at 1280 and 1920 px, hidden-tray focus, breakpoint resize, bfcache re-sync. |
| #135 | Desktop Lighthouse `label-content-name-mismatch` fixed (category buttons named by their visible text); `domutils` 4.1.2 override for new high advisories (root audit 0; `main` verify was failing on them); 566 B of overridden CSS declarations removed (computed style identical). |

## Verified (28 December 2026)

Every gate was run again on the unchanged runtime and passed: Vitest 183/183, Chromium 160/160, Firefox and WebKit smoke 3/3 each, Rules 28/28, SDK 12/12, all `main` workflows, mobile lab LCP 1657 ms. A production-shaped build was also tested. Details: RC-PACKET-2, update of 28 December. The table below is the 24 December record.

## Verified (24 December 2026)

| Check | Result |
|---|---|
| Local, clean worktree | Vitest 183/183. `astro check` 0 errors, 0 warnings, 0 hints. Playwright Chromium full suite 160/160. Firestore Rules 28/28 and SDK transactions 12/12 in the local emulator (Java 21), including the atomic 18-offer save with audit and extra audit. |
| CI | See RC-PACKET-2, update of 24 December. |
| Budgets | Initial CSS 30,620 of 31,000 B (380 B free). Total raw CSS 58,101 of 58,700 B (599 B free). HTML 62,190 of 64,000 B. No cap changed. |
| Dependencies | Root `npm audit` 0 (with the `domutils` override). `firebase/` 13 moderate and 1 low in emulator-only tooling; the fix is `firebase-tools` 16 (major), not forced. |
| Accessibility evidence | axe: 0 violations on home, privacy, unconfigured admin, 404 and review states. axe "incomplete" colour-contrast items are text over photographs and SVG: covered by rendered-pixel contrast tests (`rendered-gradient-contrast`, `detail-control-contrast`); the atlas coin numerals are 9.62:1. |

## Pending

### Engineering

None that is independently executable. Items that need approval or an external step first:

| Item | Status |
|---|---|
| Price age (CONV-02) | Options A to D in [qa/DELTA-AUDIT-RESPONSE.md](qa/DELTA-AUDIT-RESPONSE.md); recommendation C (owner console only). Owner choice. |
| `/admin` CSP enforcement (PL-CSP) | Decided on 2 January: report-only for the launch, enforcement as a separate task after it. The present text would stop the owner console from starting. Details: ledger, "Post-launch task". |
| Desktop label spacing (H08-F1) | Corrected in #155; live after the next production release. |
| `firebase-tools` 16 | Separate PR once its emulator behaviour is verified against the Rules and SDK suites. |
| Further mobile LCP margin | Hero re-encode or font trimming change files; needs approval. |

### Owner and external (full list in [release/PART-2-LEDGER.md](release/PART-2-LEDGER.md) and [release/OWNER-DECISIONS.md](release/OWNER-DECISIONS.md) part B)

The three chicken rates again on the day when requests open (H09); the owner's own administrator account at handover; whether Pages should follow `main`; real-device and screen-reader checks; FSSAI number, reviews, holiday hours, Urdu cut names; authentic photographs of a boti set, brain and boneless chicken, which now have temporary pictures; product names against the price sheet; indexing approval; the thumbnail work on local branch `feat/sell-all-photographed-products` (commit `6bdadff`, commit or discard).

### Not verified by anyone yet

Real phones on the new candidate (the owner reported PASS on the earlier version, 2 January); sign-in on the phone that will be used for the daily rates; real desktops; forced-colours mode on a real device (emulated on 2 January); a real back-forward-cache restore. Headers and fail-closed behaviour on `pages.dev`, and the real domain, were verified on 1 January; the `www` redirect, a real Google sign-in and a real save on 2 January.

## Closed gates (unchanged)

Still closed: any further DNS or certificate change, any further production deployment, Rules or data change, any further membership change, indexing, customer notification and paid service. H03, H04, H05 and the domain attachment of H10 were each approved and done once on 1 January 2027, and the last two H10 settings, the temporary administrator membership (H06) and the one catalogue save (H07) on 2 January. Preview builds never touch production Firebase.

## Notes for the next agent

- **Branches:** `main`, `feat/modern-market-storefront` (production, at the candidate) and `backup/production-cad4cc3` (earlier production, rollback reference). Local-only `feat/sell-all-photographed-products` holds the 320 px thumbnail work at `6bdadff` (its `../moin-rc` worktree was removed on 24 December). `docs/qa/EXECUTION-2026-12-15.md` in the main checkout is an untracked draft from another session; its numbers are not authoritative.
- **OneDrive breaks `npm ci`.** Work in a worktree outside OneDrive (for example `C:\Users\khana\work\<name>`), then `npm ci --ignore-scripts`.
- **Local browser tests:** build, then serve with `python tests/support/serve-preview.py <port> dist` (not `astro preview`). Restart the server after every build. `pw.local.config.mjs` (untracked) points Playwright at port 4399.
- **Local emulator:** Java 21 is installed. `npm ci --ignore-scripts --prefix firebase`; Rules: `npm test` in `firebase/`; SDK: `./firebase/node_modules/.bin/firebase emulators:exec --config firebase/firebase.json --project demo-moin-security --only firestore 'npm run test:emulator'`. The browser-emulator runner needs Bash symlinks and runs in CI only.
- **Computed-style comparisons:** wait for `networkidle` and the atlas SVG before reading styles; the atlas is fetched after the load event (#132) and changes the DOM.
- **Production CSP is `style-src 'self'`.** Inline `<style>` blocks are blocked.
- **Rules:** the approved boards are the visual source of truth; no unapproved design direction; update the matrix and handoff at each phase boundary.
