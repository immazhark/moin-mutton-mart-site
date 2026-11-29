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
