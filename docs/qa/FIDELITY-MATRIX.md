# Visual fidelity matrix (vs docs/design/approved)

Status as of 29 Nov 2026 on `feat/design-fidelity-reconcile`. Evidence = rendered 390x844 @2x Chromium screenshot vs board crop. No pixel-equality claim.

| # | Board screen | Status | Remaining deviations / next task |
|---|---|---|---|
| A1 | Home | Partial | Hero is split copy/photo, not full-bleed cinematic; no "Featured Cuts" block; low-res hero crop (105x144 source); header lacks menu/bell/basket icons. Rows compacted (~89px). |
| A2 | Category/Listing | Partial | No per-department banner screen, no filter chips (Cut/Weight/Prep) — only supported by real catalogue data; 10 of 13 rows use line illustrations, not photos. |
| A3 | Product detail | Improved | Weight/quantity pills (1-4 steps, limit-aware, keyboard-safe) + e2e. Remaining: hero image is a low-res crop, no carousel, no preparation chips (needs owner-approved cut names). |
| A4 | Cart | Improved | Compact lines (thumb, name, stepper in one row, ~145px vs ~220px), full-width WhatsApp action. Fulfilment option cards with icons and factual one-liners (no fees or timings). Remaining: collapsed prep field. No fabricated fee/total. |
| B1 | Review order | Partial | As A4. |
| B2 | Order confirmed | Partial | Truthful post-handoff notice ("only sent when you press send; shop has not confirmed") with e2e; edits clear it. Remaining: dedicated confirmation visual (no tracking steps, no confirmed-order claim). |
| B3 | Owner inventory | Improved | Owner rows show a text state pill (Listed / Not listed / Sold out) with tinted cards; side-stripe borders removed (full borders + tints on status banners). Shared decorative cut illustrations added to inventory legends on isolated follow-up (verification pending); genuine thumbnails and tap-to-edit inventory row layout remain. Campaign workspace selector implemented and verified at 21af202. No fabricated sales tiles. Configured owner emulator CI 46248068983 passed; actual device acceptance remains pending. |
| B4 | Campaigns | In progress | Slice 1 done: `public/campaigns` + `campaignAudit` Firestore rules (admin-only, revision +1, atomic audit, <=3 specials, known product IDs, plain 1-60 char headline, no %/₹, no discount/price fields) with 5 emulator rules tests (mutation-checked). Slice 2 done: pure contract `campaigns.ts` (22 unit tests) + SDK `campaigns-firestore.ts` transactional save (saved/unchanged/already_committed/conflict; 3 SDK emulator tests). Slice 3 done: strict public REST decoder/reader (no SDK in customer bundle; 404 = none) + storefront "Today's special" (textContent only; shown only for enabled specials whose cut is listed, not sold out, and shop accepting requests) with 2 live emulator browser specs (CI: 5 passed). Slice 4 implemented and verified at 21af202: owner inventory/campaign workspace switch, up to three bounded specials, separate audited publication, conflict preservation, same-operation retry with scoped 2-hour session recovery. SDK/browser run 46248068983 (12 SDK and 5 configured browser tests) passed; lost acknowledgement, reload, failed membership recheck, retry and exact audited commit verified. Actual 390px configured screenshots inspected; headline focus and no horizontal overflow tested at 320/390/768px. Stakeholder acceptance and full visual comparison pending. Date window not in schema; no invented expiry. |

Blockers: genuine product photography; real rate bases; stakeholder acceptance.
Decision (29 Nov): the 9 local commits on origin/backup/premium-counter-local-f7bf934 are NOT ported. The visual branch already has its own audited live read, freshness, owner console, publication lock, rules and emulator tests; the backup is a competing duplicate (15 conflicts). Backup retained for reference only (seed script, hours helper).


A3 interaction follow-up: quantity-control DOM identity and focus during live refresh, including fallback if eligibility or trigger disappears; test-first 67af1bc. Exact-head verification pending.


A3: focus reconciliation verified at 9a43b3c; sold-out screenshot reviewed. Follow-up hides empty quantity group, announces availability and supports restock recovery. Exact-head verification pending.


B3: prior owner illustration and row rendering verified at 7d894bb; compact tap-to-edit draft rows implemented on isolated follow-up. Actual new screenshot, configured browser acceptance and genuine photos pending.

### 1 December 2026 — actual approved-board comparison

Retrieved both original 1448×1086 PNGs through accessibility artifact [15503717902](https://github.com/immazhark/moin-mutton-mart-site/actions/runs/46678574792/artifacts/15503717902). SHA-256: app 40baac0fd1428eabbac2d17661d5ebb44aee69081c78feb8e881188e7d5d40db; UX d907d154ecf4142128fafc6bcadaddcdcca4b0415f9bb9e4fc2fd77dddb20843. Inspected both authentic boards and actual 390px home/review captures. No screenshot or original art substituted.

| Screen | Current evidence and remaining delta |
|---|---|
| A1 Home | Palette, original logo, serif three-line hero, gold CTA, engraved category marks, green dock align. Split image has a sharp seam and low-resolution illustrative crop; board uses integrated cinematic hero. First product partially below fold due to factual trust/availability content. Improve density and blend without changing truthful claims or hero asset provenance. Menu, bell and profile not invented; Call and Contact remain real actions. |
| A2 Listing | Current same-page category and real search/selection instead of separate fictitious departments. Three approved product photos; other line marks and explicitly illustrative category assets retained; six additional photos enquiry-only. No unsupported cut/weight/prep filters or fabricated favourite accounts. |
| A3 Detail | Implemented real quantity pills, 800px detail image when approved, fallback art, constraints and keyboard focus; current actual detail screenshot comparison still required. No fictitious popular badges or product claims. |
| A4/B1 Cart/review | Actual 390px receipt has thumbnail, one-row stepper, explicit preparation field and fulfilment cards. Taller than board to keep touch targets, truthful request checking and no invented fees/totals. At 320px/200% #43 RED 46679070556 revealed hidden/clipped handoff focus after notice mutation; fix cecc012 pending exact green. |
| B2 Handoff | Truthful unpriced/ready enquiry and attempted chat state only, never fake order confirmation or tracking. Dedicated branded confirmation artwork is not approval to imply message sent; retain functional feedback. Actual post-handoff render still to inspect. |
| B3/B4 Owner/campaigns | Unconfigured screenshot is not configured dashboard evidence. Prior isolated configured journeys verify compact inventory, true draft counts, campaigns, conflict/retry; compare current configured captures separately. No fabricated order counts, kg sold, sales, discounts or campaign timing. |

Source-level conservative sRGB contrast checks for unresolved gradient nodes: hero kicker/headline/intro 5.61/6.46/7.71:1 against lightest modeled #63251c plus #e5bb771a overlay; hero CTA 9.35:1, caption 15.31:1, decorative seal 6.77:1 before opacity. Owner kicker/headline/intro 6.37/9.46/7.06:1 against #6b1722 plus #dbb16a16. Visit muted 5.77:1; review secondary #62594c on #fff4e1 6.32:1. These color pair bounds are not an automated contrast pass for every node; overlap, device, screen reader and configured manual review remain. #28's old Gloock preload, broad CSS, hidden illustration labels and floating blur not reintroduced: would overwrite verified visual, disclosure, reflow and payload choices. Preserve alternative history; targeted new improvements only. Do not award B3 or weighted visual scores without full evidence.


## 2 December — verified current development

#57 a64d453f integrates the narrow 320px storefront fix and retained 31KB initial CSS gate. All 11 checks passed; 153 unit, 125 Chromium; 1,651.6673 ms mobile lab LCP, CLS/TBT 0. Actual final 320/390 screenshots and both approved boards inspected (artifact 15570116352). No field/device/visual score or production-readiness claim. Root audit zero, isolated emulator CLI 13 moderate, zero high/critical. See [handoff](../HANDOFF.md) and [audit closure](AUDIT-CLOSURE.md) for remaining independent and external tasks.

A1 comparison: signature serif hero, maroon header/search, gold CTA, engraved three-category tiles and green dock match the approved visual direction. Widened copy and intrinsic spacing allow the first full card at 320/390. Low-resolution approved illustrative crop and actual logo are retained; no generated inventory, bell/profile, ratings or prices substituted. Owner and handoff mockup deviations remain intentional for truthful operation and privacy. No new arbitrary B3 rating.


## 2 December — configured and contrast continuation

#59 9aca774 passed all eleven checks, 156 unit/127 Chromium/12 SDK/8 configured; actual checkout overlap RED/GREEN resolved and corrected screenshot inspected (15575644818). #60/#61 preserved exact in #59. Root zero vulnerabilities, 13 moderate isolated CLI, zero high/critical. Mobile lab LCP 1654.7615 ms, CLS 0, TBT 27 ms, initial CSS 30311 B. Actual configured owner/campaign/handoff screenshots reviewed from synthetic artifact 15570213645. No actual login, device, field, visual score or live acceptance asserted. #63 initial gradient test run 46821900331 measured 24 text/background pairs across 320/390/1280, worst 6.3222:1; combined exact-head CI pending. See audit closure and handoff. No production or live action.


## 2 December — Impeccable + Taste refinement (candidate, not yet accepted)

User explicitly requested both installed design skills for polishing, not replacement. Design read: a fast neighbourhood meat counter with the approved B+C Hyderabadi heritage visual world; practical Operate/Persuade storefront. Impeccable context launcher unavailable (local Git DNS failure and no installed launcher in the runtime); read existing approved design direction and directives directly. PRODUCT.md/DESIGN.md absent, use project conventions rather than invent a competing system. Inspected both original approved boards and actual #57 390/1280, detail/review screenshots; #59 subsequent CSS is dialog-only, #64 transport, #68 headers. Current wide hero had a narrow floating artwork separated by empty dark space; desktop 4-column speciality override and cramped side-by-side label/action reduce scanability; card/category border+shadow duplication adds visual noise. Decision: preserve approved cream/maroon/gold/green, original logo, authentic photos, illustration labels, mobile first-cut geometry and all 13 IDs. Wide-only two-line hero, integrated 240px concept artwork with restrained edge blend, fuller text column before Add action on tablet/desktop, remove redundant card/category shadow, align 12px category/card corners, slightly relax hero tracking and line-height. No new dependencies, images, font assets, claims, JS or motion. No simulated prices or business semantics changes. Use existing exact performance/a11y/functional tests and new desktop first-row geometry regression; inspect actual fresh mobile/desktop artifacts, at most one batched correction then confirm. Do not claim polish verified until exact-head CI and actual visual review. Local Git DNS failed; authenticated API exact base used. Impeccable CLI detector/independent sub-agents unavailable, manual artifact/source critique only. All production and external acceptance gates remain unchanged.


## 10 December 2026 — new visual source of truth

Owner approved `DESIGN-BRIEF.md` (The Mallepally Counter) on 10 Dec 2026. It replaces the B+C boards as the visual source of truth for phases that restyle the storefront (hero, header, dock, rate board, dialogs, visit, footer). Phase 1: tokens, fonts, hero, header, dock. Rendered-comparison evidence to be added per phase; no fidelity claim until then.

### Phases 1-4 result (10 December 2026, branch feat/mallepally-counter-p1)

| Area | State | Evidence / discrepancy |
| --- | --- | --- |
| Tokens, fonts (Fraunces, Hanken, Nastaliq), metric fallbacks | Done | Initial CSS under the 31 KB gate; Fraunces preloaded; Nastaliq lazy |
| Hero (obsidian, lattice, star, tumbling-block rule, status pill) | Done | Headline text is the LCP element; pill uses Asia/Kolkata, unit-tested |
| Rate board retheme (ivory, oxblood, gold, square) | Done | Green kept only for WhatsApp actions |
| Cut atlas (seven zones, keyboard operable, pick card with Add and Details) | Done | `tests/e2e/atlas.spec.ts`; SVG lazy-loaded, rates and availability read from the live cards |
| Desktop header navigation | Done | Visible from 900 px |
| Desktop dock | Open | The floating dock still shows on desktop; hiding it needs a separate review of dock tests |
| Atlas inside the hero (desktop, 1024 px and up) | Done, simplified | Atlas moves into the hero beside the headline; no arch frame, no Raan pick card in the hero, no large price. Kept compact so the first cut stays above the dock at 1280x844 (repo rule). Phones keep it below the rate board |
| Reviews section | Open, owner-dependent | No real reviews or Google review count supplied; none invented |
| Urdu cut names | Open, owner-dependent | Only the hero line is Urdu; spellings need owner confirmation |
| Prototype photo set | Not imported | Repo's approved photos remain in use |
| Real-device and screen-reader checks | Open | Not run in this environment |

### Reference versus implementation (10 December 2026)

Screenshots at identical viewports: `docs/qa/evidence/reference-390.png`, `implementation-390.png`, `reference-1440.png`, `implementation-1440.png`.

Recorded discrepancies:
- Reference mobile first screen is hero plus atlas; ours is hero plus rate board (owner-approved: mobile first screen keeps the catalogue).
- Reference desktop hero is about 800 px tall with a large arch, a display-size headline and a Raan pick card with a price. Ours is a compact band, to keep the first cut above the dock. This is the largest visual gap. Closing it needs an owner waiver of the catalogue-in-first-view rule on desktop.
- Reference header has a nav with How it works and Reviews, a status pill and a "Your order" button. Ours has Rate board, Cut atlas, How it works (the existing "Before you order" section) and Find us, plus Call. Reviews waits for real review data from the owner.
- Reference shows the logo seal on the arch; ours does not.
- Reference hero shows an address line (Beside Al Ameen Hotel). Not used: the repo's confirmed locality text is used instead.

## Responsive and accessibility sweep (10 Dec 2026)

Build of commit 39af4b6, served locally. Method: Playwright, one page per width, then axe-core 4 with the wcag2a, wcag2aa, wcag21aa, wcag22aa and best-practice rule sets (injected with CSP bypass, outside the repo; no dependency added).

| Check | Result |
| --- | --- |
| Horizontal overflow at 320, 360, 390, 430, 768, 1024, 1440 and 1920 px | None at any width |
| Exactly one h1, no image without an alt attribute | Pass at all widths |
| axe-core violations at 390 px and 1440 px | 0 and 0 |
| Targets under 44 px | Atlas zones (SVG shapes, also reachable by keyboard and by the pick card) and the 40 px brand link. All pass the WCAG 2.2 minimum of 24 px. |

Screenshots kept in `docs/qa/evidence/sweep/` for 430, 1024 and 1920 px.

Open observations, not fixed in this pass:
- Desktop dock: fixed. From 1024 px the five-tab dock becomes a compact two-action order tray (Quick order, Basket) at the lower right, flush with the bottom edge; the basket bar stays above it. Navigation lives in the header.
- At 1920 px the hero copy and the atlas sat far apart. Fixed: from 1600 px the headline scales to 6.25 rem and the atlas column widens to 24 rem (see the updated 1920 screenshot).
- Not yet run: Lighthouse, real devices, screen readers, Safari and Firefox.

## Cross-browser and shape pass (10 Dec 2026)

Firefox and WebKit (Playwright builds, the closest stand-in for Safari available here) load the page with no page errors and no horizontal overflow at 390 and 1440 px. The atlas loads with all 7 zones, the hero font stack and open-hours pill render, and adding a cut updates the basket. WebKit logs one informational notice about a report-only policy header; it is not a page failure. Chromium and WebKit report identical computed styles for the checked controls. Screenshots: `docs/qa/evidence/sweep/firefox-*.png`, `webkit-*.png`, `sheet-390.png`. Real Safari on iOS and real Android devices are not covered.

Shape: the card stepper, basket line stepper, "Review request" button, request-sheet inputs, option cards and primary and secondary buttons are now square. Circles stay on icon buttons and badges.

## CI laboratory findings (10 Dec 2026)

PR #110 mobile laboratory failed the home page: LCP 2406 ms (limit 1800) and CLS 0.154 (limit 0.02). Two causes, both fixed:

- **CLS.** The hours script rewrote the status pill to a longer text, the pill wrapped under the CTA, and the page moved 41 px. `.hero-actions` is now a fixed grid on phones. Local CLS: 0.154 to about 0.005.
- **LCP.** Chrome counted the hero star (a CSS background image) as the largest paint. The star is now an inline SVG, so the headline is the only LCP element (404 ms locally).

Not caused by this work: `verify` fails on `npm audit` (css-what, css-select, svgo, astro chain). The offered fix downgrades astro. Owner decision needed.

## Reconciliation after PR #111 (11 Dec 2026)

Evidence: Chromium screenshots of the build at `4ac2ca2` at 320, 390 and 1440 px (home and product detail). I did not redo the side-by-side comparison with the approved boards, and I make no pixel-equality claim. The status labels in the table above are therefore unchanged. These rows describe a state that has moved on and need a fresh board comparison:

- **A1 Home:** the hero is now a full-bleed dark section with the photo bleeding to the right edge and square corners. The header shows search, basket and call controls. The "split copy/photo", "header lacks icons" and "low-res hero crop" notes are out of date. Still absent: a "Featured Cuts" block.
- **A3 Product detail:** the sheet now shows a full-width photo with a "Concept illustration" label, a rate or "Ask for today's rate" state, a preparation note, quantity pills and a full-width add button. It has no carousel and no preparation chips.
- **Trust strip (desktop):** the delivery text no longer wraps badly. The icon sits beside a two-line label.
- **Navigation:** the Home link no longer claims `aria-current`; the gold underline is visual only.

Next task for this matrix: compare 390x844 @2x screenshots with the board crops row by row, then update the Status column.

## UX-01 pass on main 2d79182 (12 Dec 2026)

Evidence: Chromium renders of the build at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Screenshots are not committed (repo bloat); regenerate from the build. Horizontal overflow: 0 px at all nine widths (VERIFIED by `scrollWidth - clientWidth`).

Viewed by eye: home at 320, 390 and 1440 px, and the UX concept board. That board is the mobile app-flow concept (basket, order confirmed, owner views), not a storefront layout. Not yet reviewed by eye: 360, 430, 768, 1024, 1280, 1920, the app concept board, product detail, basket, request sheet, empty and error states, owner console. No pixel-fidelity claim.

- **Defect fixed:** on phones the search pill overlapped the header location line ("Mallepally, Hyderabad"): location text bottom 49 px against search input top 48 px at 360-430 px, 65 against 61 at 320 px. Cause: `#cut-range{margin:-16px -16px 0}` from #111. Now `-10px`; gap is 5 px (360-430) and 2 px (320). Earlier handoff claim "location line not clipped at 320" was wrong.
- **Observed, not changed:** at 1440x900 the fixed "Quick order / Basket" tray covers the third category tile label ("Speciality cuts") in the first view. The trust strip first cell reads "Halal cuts" beside a faded "Fresh cuts". Both need an owner or design decision.

### UX-01 states pass (12 Dec 2026, build of main 526ca0c)

- **Product detail and request sheet** at 390 and 1440 px: no horizontal overflow, no console errors. The detail sheet shows photo with "Concept illustration" label, "Ask for today's rate", preparation note, quantity pills, full-width add. The request sheet shows selection, per-line cut input, pickup/delivery/not sure, note, and the "No payment here" statement. Viewed by eye; no defect found.
- **Modal layering (desktop):** with the request dialog open, `elementFromPoint` at both fixed trays returns the dialog, so the trays are not reachable behind it (VERIFIED).
- **Observed, not changed:** on desktop two fixed trays stack bottom-right ("1 item / Review request" above "Quick order / Basket"). Needs a design decision.
- **/admin (disconnected), /privacy, 404** at 320, 390 and 1440 px: overflow 0, one h1, no console errors; the 404 page returns status 404 on the local preview server. Cloudflare production behaviour is UNVERIFIED.
- **Not possible without owner:** configured owner-console states need a real Firebase project and owner sign-in. Blocker: owner supplies an isolated test project or runs the checks. Empty and error states of the catalogue were not captured.
- **Regression run (local, build of main 526ca0c):** Playwright 137/137 pass (2.6 min). Vitest 179/179 was run on the css-what trial tree; not rerun on 526ca0c.

## 13 December: control finish (#123)

Buttons and icons now use layered depth and gold duotone fills in place of flat fills. This is a finish on the approved boards' controls, not a new design direction: positions, labels, the Quick-order medallion and the square shape rule for large controls are unchanged. Circles stay on the stepper buttons and icon buttons. Evidence: 390 px viewed by eye; computed-style spec in CI. Not viewed: real devices, forced-colours.

## 29 December: storefront refinement (preview proposal)

Colours, type, logo, hero, category art, the five-item dock and the layered button finish stay as approved. Changed within the boards: selected cards keep a compact row with a square photo, the request strip and dock read as one region, basket notes are collapsed, the cut drawing has a named legend, and the footer is shorter. Large panels stay square and edge to edge. Evidence: [STOREFRONT-REFINEMENT-2026-12-29.md](STOREFRONT-REFINEMENT-2026-12-29.md). Awaiting owner approval; not checked on real devices.

## 29 December: Know your cuts (preview proposal)

The owner asked for the cut drawing to become a premium educational guide. Colours, type, button shapes and product photographs stay as approved. Changed: a new original goat drawing with ten regions, an information panel, a dish selector, and a static `/cuts/` page. See [BUTCHERS-ATLAS.md](BUTCHERS-ATLAS.md).

## 29 December: premium experience (preview proposal)

Colours, type, logo, hero, dock and product photographs stay as approved. Changed at the owner's direction: the cooking banner is gone, the four service icons are redrawn, every button has hover, press and focus states, and the contact section and footer have a new layout. See [PREMIUM-EXPERIENCE-2026-12-29.md](PREMIUM-EXPERIENCE-2026-12-29.md). Awaiting owner approval; not checked on real devices.

## 30 December: sheep drawing and representative images (preview proposal)

Colours, type, layout, frames and controls stay as approved. Changed: the guide shows a sheep in the same ivory treatment, because the owner confirmed that the mutton is sheep. Brain, Boneless chicken and Boti set show the owner's temporary representative images in the approved warm ivory style and frame. On phones, a selected Boti set or Liver set card keeps its contents on their own line under the name. Since #147, the three temporary pictures have a small plain-text label, "Representative image", in the existing brown text colour: below the picture up to 899 px, above Add from 900 px. It has no badge or icon, and the picture frames keep their size. See [BUTCHERS-ATLAS.md](BUTCHERS-ATLAS.md) and [IMAGE-PROVENANCE.md](../design/IMAGE-PROVENANCE.md). Not checked on real devices.

## 2 January 2027: corrective UI release (preview proposal)

Colours, crest, hero photograph, product photographs, serif and sans type, dark and ivory surfaces and full-width panels stay as approved. Changed by directive MMM-UI-RC-01: the bar has four items without a raised centre; one outline icon family replaces the drawn and duotone icons; headings use upright letters only; the halal mark is new; gold is the main action on dark surfaces and green on light ones. Register: [MOBILE-PREMIUM-UI-RC-01.md](MOBILE-PREMIUM-UI-RC-01.md). Awaiting owner approval; not checked on real devices.

## 2 January 2027: one candidate on main (#155, #156)

The corrective release and the owner console are on `main` at `3190aee`. Also changed: privacy and 404 pages in the shop's design, WhatsApp and Instagram marks in plain black or white. Details: [MOBILE-PREMIUM-UI-RC-01.md](MOBILE-PREMIUM-UI-RC-01.md), "Integration". Real devices on this candidate, field metrics and the butcher's check are still open.
