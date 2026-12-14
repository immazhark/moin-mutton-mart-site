# Implementation status

Current state only. Updated 15 December 2026. History is in [HANDOFF.md](HANDOFF.md); requirement matrix in [qa/DESIGN-IMPLEMENTATION.md](qa/DESIGN-IMPLEMENTATION.md); visual fidelity in [qa/FIDELITY-MATRIX.md](qa/FIDELITY-MATRIX.md).

**Read first:** [release/RC-PACKET-2.md](release/RC-PACKET-2.md) (release candidate), [release/LAUNCH-SEQUENCE.md](release/LAUNCH-SEQUENCE.md) (manual launch order), [release/OWNER-DECISIONS.md](release/OWNER-DECISIONS.md) (decided and outstanding), [qa/DELTA-AUDIT-RESPONSE.md](qa/DELTA-AUDIT-RESPONSE.md) (evidence for the 12 December audit response).

## Verdict

**Code-ready, not launch-ready.** Nothing has been deployed to production. DNS, Firebase Rules and data, membership, indexing, notifications and spending are all untouched and closed. What remains is owner decisions, owner-entered business data and real-device checks. No authorized engineering task is waiting.

## Where `main` stands

| Item | Value |
|---|---|
| Runtime last changed | `a80bcd1dc4b47e854c970997ec7bfbef516530c3` (#131). Later commits are documents only. |
| Runtime identity | `src` `9c3ad47322b8a52413063ef30bd1d047a948138b`, `public` `c45be72a365a463802abc037aa1036372910ae66`, `firebase` `0e3d5ca04c55a7cb0893f39120bb3101a13c8004`. Re-check with `git rev-parse <sha>:src` before any deployment. |
| Workflows | The four `main` workflows (development verification, Firestore emulator, repository security scan, unused-code audit) passed on `a80bcd1`. Immutable preview of that SHA: `https://4e50d48b.moin-mutton-mart-site.pages.dev` (HTML and assets byte-identical to a local build; noindex served). |
| Production branch | Cloudflare Pages deploys `feat/modern-market-storefront`, an ancestor of `main`. The owner has not decided whether Pages should follow `main`. Do not delete that branch. |

## Completed (merged to `main`)

| PR | What |
|---|---|
| #111 | Mobile LCP recovery and the obsidian storefront (header, photo hero, trust strip, category tiles, dock and tray). |
| #112 | The `sdk` check runs on every PR so docs-only PRs are not blocked. |
| #113 | Repository cleanup: stale documents, a dead workflow and unreferenced screenshots removed. |
| #114 | css-what 8.1.0 override for the svgo chain; root `npm audit` 0. |
| #115 | Phone header search pill no longer overlaps the location line. |
| #116 to #119 | UX-01 evidence, focus-sweep spec, verification close-out, CONV-01 reconciliation. |
| #120, #121 | Delta audit response: RC packet 2, launch sequence, owner decisions, stronger focus sweep with a negative control, search aliases (Siri, tilli, phepse), document-link test. |
| #122 | 430 px viewed by eye (home, add state, 404). |
| #123 | **Button and icon finish** (owner-approved sheet): layered gradient depth and a 2 px press sink on primary, add, gold-bar, stepper, chip, secondary and header buttons; gold duotone icons; the Quick-order medallion keeps its board position. The contrast check now measures each gradient stop. New `tests/e2e/premium-controls.spec.ts`. |
| #124 | RC packet 2 runtime update for #123. |
| #125, #127 | Handoff refresh; launch inventory 404 correction and the 13 December verification snapshot. |
| #128 | **Mobile LCP fix:** `fetchpriority="low"` on the three phone category photos, so Chrome does not boost them ahead of the display font. CI LCP 1730 → 1654 ms. Cause and replay in [qa/AUDIT-SNAPSHOT-2026-12-15.md](qa/AUDIT-SNAPSHOT-2026-12-15.md). |
| #129 | Local preview server listen backlog 5 → 128 (the cause of the local `ECONNREFUSED` flake on Windows); IST opening-hour edge tests. |
| #130 | Launch documents: domain and TLS before owner sign-in; evidence rules for Rules and empty-database claims; canonical H01 to H11 order. |
| #131 | CSS: one dead `:not()` removed; +20 B headroom on both CSS budgets. |

## Verified (15 December 2026)

| Check | Result |
|---|---|
| CI on the #131 head | All 11 checks passed: verify, knip, secrets, Rules, SDK, Firefox and WebKit smoke, accessibility lab, desktop lab, mobile lab, Cloudflare preview. |
| Mobile LCP (CI lab, limit 1800 ms) | 1653 ms on #131, 1654 ms on #128 and on #126 with #128. Before the fix: median 1730 ms, range 1656 to 1805 ms over six runs. CLS 0.0058. |
| Local | Full Playwright suite 151/151 on the main build with the patched preview server (one run). Payload, density, premium and preload specs 53/53 on the #131 build. Hours unit tests 4/4. |
| Budgets | Initial CSS 30,885 B of 31,000 (115 B free; includes 451 B `no-js.css`). Total raw CSS 58,626 B of 58,700 (74 B free). HTML 62,260 B of 64,000. No cap changed on 15 December. Root `npm audit` 0. `firebase/` audit: 13 moderate in emulator-only dev tooling, no compatible fix, residual risk recorded in the 15 December snapshot. |
| Rules, SDK, emulator | Rules 28/28, SDK 12/12, browser-emulator 8/8 in CI. |

## Pending

### Engineering, needs a design or owner choice first

| Item | Options | Recommendation |
|---|---|---|
| Desktop tray covers part of the third category tile at 1440x900 (UX-03) | Option 3 is built in PR #126: all 11 checks pass, behaviour verified at 1024 to 1920 px (PR comment of 15 December). Needs design approval to merge. | Show the tray only after the visitor scrolls past the hero |
| Price age is not shown to customers (CONV-02) | A to D in the same document | Owner console shows each rate's age first |
| Repository-wide LF line endings | Add `* text=auto eol=lf`, or leave | Needs a decision; touches every checkout |
| Further mobile LCP margin | Re-encode the hero; trim font glyphs | Lower priority since #128 (146 ms margin); needs approval |
| CSS headroom | 74 B total, 115 B initial after #131. PR #126 needs about 37 B. | A dedupe pass over the cascade overrides in `dialogs.css` is possible but untested |

### Owner (full list in [OWNER-DECISIONS.md](release/OWNER-DECISIONS.md) part B)

Pages production branch; real rates and stock entered in the console; FSSAI number, reviews, holiday hours, Urdu cut names; real photos (mutton with bone, liver set, boti, brain, boneless chicken); product names against the price sheet; `/admin` CSP enforcement window and an isolated Firebase test project; real-device and screen-reader checks, including the new button finish on a phone; customer questions, AI-crawler policy, `llms.txt`; the `../moin-rc` thumbnail work (commit or discard).

### Not verified by anyone yet

Real phones and desktops; screen readers; Firefox and WebKit beyond CI smoke; forced-colours mode by eye; owner-console, basket-sheet and product-detail states at 430 px; production Cloudflare behaviour; a real Google sign-in.

## Closed gates (unchanged)

No production promotion, DNS or certificate change, live Rules publish or data seed, owner membership, indexing, customer notification or paid service. Preview builds never touch production Firebase.

## Notes for the next agent

- **Branches:** `main` and `feat/modern-market-storefront` (production). Local-only leftovers from earlier sessions: `docs/delta-audit-response`, `docs/rc2-exact-sha`, `fix/mobile-header-search-overlap`, `feat/sell-all-photographed-products`. Worktree `../moin-rc` holds uncommitted thumbnail work on the last one; leave it for the owner. Deleted-branch SHAs are in [DELTA-AUDIT-RESPONSE.md](qa/DELTA-AUDIT-RESPONSE.md).
- **OneDrive breaks `npm ci`.** The project folder syncs to OneDrive and `npm ci` fails there with ENOTEMPTY. Create worktrees outside OneDrive (for example `C:\Users\khana\work\<name>`), then run `npm ci --ignore-scripts`.
- **Local browser tests:** build, then serve with `python tests/support/serve-preview.py <port> dist`. Do not use `astro preview`: it omits the `Link` headers that three payload tests read. Since #129 the server's listen backlog is 128; the earlier `ECONNREFUSED` flake on Windows came from the default of 5. Restart the server after every build, because it caches the stylesheet name. `pw.local.config.mjs` (untracked) points Playwright at a server on port 4399.
- **`docs/HANDOFF.md` contains one non-UTF-8 byte** (a Windows-1252 dash). Append to it in binary mode; reading it as UTF-8 fails.
- **Production CSP is `style-src 'self'`.** Inline `<style>` blocks are blocked; styles must live in stylesheets.
- **Rules:** the approved boards are the visual source of truth; make no unapproved design direction; update the matrix and handoff at each phase boundary.
