# Delta audit response — 12 December 2026

Response to Master Directive v2 (independent delta audit of #112 to #118). Evidence comes from a clean worktree of `main` at `c818f2f` plus this change, with the app built and served locally. CI is the lab for LCP; local runs do not reproduce it. Nothing here changes production, DNS, Firebase, live data, membership, indexing, notifications or spending.

## GIT-01: references broken by #113

A scan of every Markdown link, plus every `docs/…` path mention, found these references to documents that #113 deleted: `VISUAL-REVIEW-8.md` (in MASTER-EXECUTION-PROMPT, DESIGN-IMPLEMENTATION, RELEASE-EVIDENCE-9), `VISUAL-COMMERCE-RESET.md` (DESIGN-IMPLEMENTATION), and the deleted-file list in HANDOFF. All now link to the files at the pinned commit `690bebc` (the parent of #113), so the evidence is preserved and the link works. Other flagged paths are not from #113: `docs/IMPLEMENTATION_PLAN.md` names planned files that never existed, and `MOIN-SITE-DIRECTIVE.md` names six template documents that never existed. Both are left alone. The directive edit is a link correction only, recorded here. `tests/doc-links.test.ts` now fails the build when an active document links to a missing file (checked with a deliberate broken link).

## DOC-02: the claim "no FAQ exists" was wrong

`src/pages/index.astro` renders seven questions from `questions` in `src/data/shop.ts`, as native `<details>` elements. HANDOFF line 823 ("no FAQ or reviews") is corrected here: **a FAQ exists; reviews do not.** Checked against confirmed facts in [OWNER-DECISIONS.md](../release/OWNER-DECISIONS.md):

| Question | Verdict |
|---|---|
| Kaleji, gurda, bheja, paya | Matches. Liver set contents (liver, heart, lungs, spleen) match checkpoint 003. |
| Is the meat halal | Matches the owner flyer claim; it is a business claim, not a certification. Wording says so. |
| Bulk orders | Matches. Does not promise custom cutting. |
| Today's rate | Matches the rule that a rate shows only with a confirmed unit; the shop confirms final price and weight. |
| Preferred cut | Matches the request flow. |
| Pickup or delivery | Matches the 9 December delivery answer (free about 4 to 5 km; farther agreed, free or Rapido). |
| Is my order confirmed on WhatsApp | Matches. No payment on the site. |

No inaccuracy found. Not added, on purpose: any invented customer question; `FAQPage` structured data (the graph has none, and `shopGraph()` is pinned by tests). The FAQ is shop-authored. Genuine customer questions stay an owner input.

## A11Y-01: focus sweep

`tests/e2e/focus-sweep.spec.ts` now (1) tags every visible, non-inert tabbable element before sweeping and requires Tab to reach all of them, (2) requires the sweep to end by wrapping, not by a loop cap, (3) sweeps again with every `<details>` open, and (4) has a negative control that covers one control with an overlay and requires the sweep to report exactly that control as obscured. Result: 7/7 on Chromium.

Finding: the old test never swept the "More cuts to enquire about" gallery (two photo links and the "Ask about additional cuts" button), because it sits in a closed `<details>`. The new open-details pass covers it at 320, 390 and 1440 px. Closed `<details>` content keeps boxes in Chromium but is not tabbable, so the expected set excludes it.

**WCAG 3.3.8 (Accessible Authentication, minimum) for the owner console.** The console signs in with `signInWithPopup` and a Google provider, with `prompt: 'select_account'`. The repository has no password field, no one-time-code entry, no CAPTCHA and no puzzle (checked in `OwnerConsole.tsx`). The criterion is about cognitive function tests in the authentication process. This site adds none. The credential step happens on Google's own page, which the repository cannot test or change. Conclusion: no 3.3.8 failure in this code; Google's page is outside it. Not verified: a real Google sign-in, screen-reader use of the popup, and whether a 2-step prompt appears for the owner's account.

## UX-01: screenshots and board comparison

Viewed by eye this session on a build of this tree: 360, 1024, 1280 and 1440 px (top of page). Earlier sessions viewed 320, 390, 768 and 1920. **430 px was measured, then viewed on 12 December (build of `722d546`)**: no horizontal overflow, the dock sits flush (y 867 to 932), the header and search do not overlap, the selected card, stepper and "1 item / Review request" bar render correctly after an add, and the 404 page renders (its one console entry is the browser's own 404 report). No console errors on the home page. Owner-console, basket-sheet and product-detail states at 430 px were not viewed. No horizontal overflow at 360, 430, 1024, 1280 or 1440 px. No console errors after adding an item at 390 and 1440 px. Interactive states checked: add to basket (quantity stepper, selected card, tray stack).

Discrepancies, with evidence:

| # | Observation | Evidence |
|---|---|---|
| 1 | At 1440x900 the fixed tray covers the lower right of the third category tile, so "Speciality cuts" reads "Speciality cu". | Tray box 1076,815 to 1416,876; tile box 913,738 to 1264,909 (CSS pixels) |
| 2 | At 1024x768 the tray overlaps the "All" chip by about 7 px and the third tile's top edge. | Tray 660,683 to 1000,744; chip bottom at 690 |
| 3 | The trust strip first cell reads "Halal cuts" beside a faded "Fresh cuts" at 1024 and wider. | Screenshots at 1024, 1280, 1440 |
| 4 | With one item added, the "1 item / Review request" bar is 8 px narrower on each side than the tray below it. | Bar 1084 to 1408; tray 1076 to 1416 at 1440 |
| 5 | "Mutton with bone" still shows the labelled concept illustration. | Detail in a screenshot at 1440 |
| 6 | The mutton grid leaves two empty slots in its second row at 1440 (eight cards in five columns). | Screenshot at 1440 |

Items 1 to 4 and 6 need design or owner decisions. None is a regression of an approved board element. Nothing was changed.

## UX-03: desktop tray obstruction

Measured: there is one fixed element at 1024 and wider, `app-bottom`, 340 px wide, flush to the bottom with a 24 px inset from the right edge at 1024, 1280 and 1440. It covers whatever sits under it at the current scroll position. Only the first view is affected, because the content scrolls away from it. The focus sweep passes, so no focused control is hidden. Options, none implemented:

| Option | Effect | Cost and risk |
|---|---|---|
| 1. Keep as is | Overlap remains in the first view at 1024 to 1440 px | None. The obstruction is transient. |
| 2. Shorten the hero by about 100 px at 1024 px and wider | At 1440x900 the third tile ends at about 809, above the tray top at 815 | Contradicts the 11 December owner decision that the tall hero is by design. Needs approval. |
| 3. Show the tray only after the visitor scrolls past the hero | First view is clear. The header already has Basket and Call from 900 px. | A small observer script or a scroll-driven CSS rule. Tests for the tray's first-view presence change. Needs approval. |
| 4. Icon-only tray | About 120 px wide; fits in the 176 px right gutter at 1440 only | Still overlaps at 1280 and 1024. Changes the approved dock labels. |

Recommendation: option 3, as the smallest change that clears the first view without touching the hero or the dock labels. It needs the owner's approval of the visual change.

## PERF-01 and PERF-02: budgets recalculated

Measured on this tree by the actual tests (`payload.spec.ts` 16/16, `product-photos.spec.ts`; Vitest 182/182; `astro check` 0/0/0):

| Budget | Limit | Measured | Headroom |
|---|---|---|---|
| Initial CSS (`index` 30,505 B + `no-js.css` 451 B) | 31,000 B | 30,956 B | 44 B |
| Raw HTML | 62,800 B | 62,592 B | 208 B |
| HTML ceiling in the second HTML test | 63,000 B | 62,592 B | 408 B |

On the wire: HTML 10,962 B, main CSS 7,222 B, late `dialogs.css` 26,348 B raw. No budget was weakened.

CSS coverage across six widths (320 to 1920), with an add-to-basket click, a details click and a Tab press: 31 of the initial sheet's rules (about 2,240 B) were never applied. Almost all are `forced-colors`, `prefers-reduced-motion` and extreme-width rules, which must stay. The only candidates that are ordinary rules are the `.guide-copy` and `.quantity-guide[open]` rules, about 190 B. They belong to a closed `<details>` below the fold, so they could move to the late `dialogs.css` file. **Not applied:** the gain is 190 B of headroom, worth well under 1 ms of LCP (the earlier estimate is about 100 ms for 20 KB), and the late file can arrive after a fast first tap. Levers that need owner or design approval stay as before: re-encode the hero, trim font glyphs. Nothing in the approved photographs or typography was touched.

## SUP-01: css-what 8.1.0 with the svgo chain

`css-select@6.0.0` declares `css-what ^7.0.0`; the root override forces 8.1.0 under `astro > svgo@4.1.0`. Tested:

- svgo 4.1.0 optimised six SVGs (the four in the repository and two synthetic files with attribute, `:not()`, `:nth-of-type`, sibling-combinator, `@media`, `:is()`/`:where()` and `::before` selectors) on css-what 7.0.0 and on 8.1.0. **The output hashes are identical.**
- `css-what`'s `parse()` on 45 selectors: one difference. The invalid string `@media` parsed as a tag in 7.0.0 and throws "Empty sub-selector" in 8.1.0. That is stricter handling of invalid input only.
- The production build, `astro check` and all tests pass. Root `npm audit`: 0 vulnerabilities.

Residual risk: an SVG with a malformed selector could now make svgo throw instead of passing it through. None of the repository's SVGs do. Keep the override until svgo ships a release that depends on css-what 8.

Firebase tooling (`firebase/`, emulator tooling, never shipped): 13 moderate advisories (glob GHSA-c6wh-w8c3-cv3g and GHSA-3g3m-2fjr-6pw4, minimatch GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4, uuid GHSA-w5hq-g745-h8pq, @opentelemetry/core GHSA-8988-4f7v-96qf, and their dependants). `firebase-tools` 15.39.0 is the latest and still reports 13. The CI gate stays at `--audit-level=high`. This document does not record owner risk acceptance; none has been given.

## CONV-01: products, units, aliases, photographs

All 18 products in `src/data/products.ts` were compared with [OWNER-PRICE-SHEET.md](../release/OWNER-PRICE-SHEET.md) and [OWNER-DECISIONS.md](../release/OWNER-DECISIONS.md).

- IDs: 18, identical to the sheet. `desi` is retired. Gizzards, chicken leg pieces and chicken liver are not products.
- Charging bases: kg for mutton, liver and all three chicken products; set for liver set, boti and paya; piece for kidney, brain and head. All match.
- Constraints: leg 500 g steps (confirmed); kidney minimum 2 (confirmed); skinless and boneless chicken 500 g; live chicken per bird, up to 10; paya set "4 pieces" matches LOCAL-DISCOVERY. Other maximums and steps are provisional, as the source comment says.
- Photographs: 13 products have photographs and map to the correct product IDs (checked from `product-photos.ts`). Chicken gizzards and chicken leg pieces are enquiry-only. Five products have none: mutton with bone, liver set, boti, brain, boneless chicken. This matches the owner's outstanding list.
- **Gap found and fixed:** search did not find "Siri" (the owner's name for head on the price sheet) or "tilli" and "phepse" (owner-named parts of the liver set). Added as search aliases, test first (`tests/search-aliases.test.ts`). No product, unit or price changed.
- Names differ from the sheet in three places ("Liver only", "Paya", "Mutton leg piece"). Wording only; listed as an owner decision.

## CONV-02: price age against catalogue freshness

Two different clocks exist. `FRESH_FOR_MS` (60 s) measures how long ago the browser last read the catalogue from the server; it makes a stale read refresh before a request is built. `priceUpdatedAt` records when the owner last changed a rate; the server sets it on a price change. **The storefront does not show `priceUpdatedAt`.** A rate saved yesterday looks as current as one saved a minute ago. The owner's rule is that a saved rate stays until changed, with no automatic expiry. These options keep that rule. None is implemented.

| Option | What the customer sees | Notes |
|---|---|---|
| A. Show "Rate set <day> <time>" beside each rate | The true age, as a fact | No rule invented. Needs a place in the card and CSS headroom (44 B left). |
| B. Show a label only when the rate was set on an earlier day | "Rate from yesterday" | Needs the owner to approve the "earlier day" threshold; it is a display rule, not an expiry. |
| C. Owner console shows the age of each rate and warns when a rate is from an earlier day | Nothing changes for customers | Owner-only; helps with the daily chicken rate. Smallest change. |
| D. One-tap "rates confirmed today" in the console | A fresh time without a price change | Needs a data-model and Rules change. Highest cost. |

Recommendation: C first, then A if the owner wants customers to see the age.

## GIT-02: engineering tooling

Existing: seven workflows (verify, cross-browser, Firestore emulator, SDK emulator, release evidence, security scan, unused-code audit), `knip`, gitleaks, branch protection on `main`. Added: `tests/doc-links.test.ts`, because #113 broke document links without any check noticing. Not added: ESLint or Prettier (the project has no lint step beyond `astro check`, and a formatter would rewrite most files), Dependabot (opens PRs on the owner's repository; the root audit is 0 and the gate runs in CI), CODEOWNERS or a PR template (single maintainer). A local note: some editors write CRLF on Windows. `.gitattributes` fixes line endings for two files only; a repository-wide `* text=auto eol=lf` would prevent whole-file diffs. Not applied: it rewrites no content but touches every checkout, so it needs a decision.

## SEC-01: authorized domains

Corrected in [LAUNCH-SEQUENCE.md](../release/LAUNCH-SEQUENCE.md) and in section 2 of MANUAL-OPS-CHECKPOINT-002. The `moin-mutton-mart.firebaseapp.com` authentication handler and `moinmuttonmart.in` must stay. `localhost` and `web.app` are optional removals, one at a time, with a sign-in test after each. Firebase's documentation (checked 12 December 2026) says the redirect domain and the `continue_uri` page origin must both be authorized. Production Firebase stays isolated from every preview.

## Deleted branches: recoverable SHAs and differences

All four SHAs still resolve in the local object store. Lines below are lines present in the branch but not in `main`.

| Branch (deleted 12 Dec) | Tip | Commits not in `main` | Meaningful difference | Restore? |
|---|---|---|---|---|
| `perf/lcp-recovery` (PR #111 head) | `4ac2ca2` | 19 (squashed as `3f2f9ec`) | None. `main` has the whole tree plus #115 and the focus spec. The only differing source line is `global.css`, fixed later in #115. | No |
| `feat/obsidian-signature` (local) | `6722f0e` | 7 | Ends in a revert of the font-deferral commit. Older font files and a few CSS lines. `main` holds the final, owner-chosen deferral. | No |
| `feat/premium-counter-redesign` | `4ff26ef` | 30 | Earlier "Mallepally Counter" CSS (140 lines), its test spec, older header rules. Replaced by the Obsidian design. | No |
| `feat/mallepally-counter-p1` (local) | `d91ef83` | 43 | Earlier Phase 1 design: `index.astro`, CSS, atlas script, full-weight fonts (originals kept in `reference/fonts-original/`). | No |

Kept: `feat/sell-all-photographed-products` (tip `83a347a`, 31 commits not in `main`). Its content is in `main` except older `products.ts`, `shop.ts` and `_headers` versions. The worktree `../moin-rc` has **uncommitted** thumbnail work (five 320 px WebP files and a `Counter.astro` edit). `main` already serves 160 and 320 px thumbnails for those products, so that work is probably obsolete. It was not touched; the owner decides.

## Engineering still open

Items that need an owner or design decision are in [OWNER-DECISIONS.md](../release/OWNER-DECISIONS.md) part B. Engineering-only work left: none that is authorized and safe. Candidates if approved: tray option 3, price-age option C, repository-wide LF line endings, moving 190 B of `.guide-*` CSS to the late file.
