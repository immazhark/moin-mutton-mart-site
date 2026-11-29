# Visual fidelity matrix (vs docs/design/approved)

Status as of 29 Nov 2026 on `feat/design-fidelity-reconcile`. Evidence = rendered 390x844 @2x Chromium screenshot vs board crop. No pixel-equality claim.

| # | Board screen | Status | Remaining deviations / next task |
|---|---|---|---|
| A1 | Home | Partial | Hero is split copy/photo, not full-bleed cinematic; no "Featured Cuts" block; low-res hero crop (105x144 source); header lacks menu/bell/basket icons. Rows compacted (~89px). |
| A2 | Category/Listing | Partial | No per-department banner screen, no filter chips (Cut/Weight/Prep) — only supported by real catalogue data; 10 of 13 rows use line illustrations, not photos. |
| A3 | Product detail | Improved | Weight/quantity pills (1-4 steps, limit-aware, keyboard-safe) + e2e. Remaining: hero image is a low-res crop, no carousel, no preparation chips (needs owner-approved cut names). |
| A4 | Cart | Improved | Compact lines (thumb, name, stepper in one row, ~145px vs ~220px), full-width WhatsApp action. Remaining: fulfilment cards, collapsed prep field. No fabricated fee/total. |
| B1 | Review order | Partial | As A4. |
| B2 | Order confirmed | Partial | Truthful post-handoff notice ("only sent when you press send; shop has not confirmed") with e2e; edits clear it. Remaining: dedicated confirmation visual (no tracking steps, no confirmed-order claim). |
| B3 | Owner inventory | Partial | Console exists behind Firebase; live-catalogue/editor work is on `backup/premium-counter-local-f7bf934`, not yet ported. No fabricated sales tiles. |
| B4 | Campaigns | Not started | Needs schema + rules + tests in emulator. |

Blockers: genuine product photography; real rate bases; stakeholder acceptance.
Port pending: 9 commits on origin/backup/premium-counter-local-f7bf934 (15 merge conflicts; re-implement in Astro shell).
