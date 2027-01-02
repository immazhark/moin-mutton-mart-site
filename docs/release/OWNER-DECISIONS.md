# Owner decisions (consolidated, updated 2 January 2027)

One place for what the owner has decided. Sources are the owner's own messages, recorded in [HANDOFF.md](../HANDOFF.md), [OWNER-PRICE-SHEET.md](OWNER-PRICE-SHEET.md), [LOCAL-DISCOVERY.md](../LOCAL-DISCOVERY.md) and the deleted checkpoint 003, recovered at a pinned commit: [MANUAL-OPS-CHECKPOINT-003.md (deleted in #113)](https://github.com/immazhark/moin-mutton-mart-site/blob/690bebc23f00317bf0d9257a5e6753ab817f2f55/docs/release/MANUAL-OPS-CHECKPOINT-003.md), section 9. Resolved decisions below are **closed**. Do not reopen them. Live rates are never stored in the repository; the dated December figures in OWNER-PRICE-SHEET.md and `catalogue-review.json` are history and must not be used as current rates.

## A. Resolved decisions

| Topic | Decision | Date | Where it shows |
|---|---|---|---|
| Mutton species | Sheep, not goat. Do not infer age or claim lamb. Customers keep reading "mutton". | 30 Dec | Sheep drawing in the guide and on `/cuts/`, its accessible name and description, one FAQ answer, the search word "sheep" (#146) |
| Boti set contents | Stomach (tripe) and intestines only; not lungs, liver or other organs. Selling unit and rate policy unchanged. | 30 Dec | "Stomach and intestines" on the card, details, request and WhatsApp text; guide, FAQ and search words; new picture (#146) |
| Representative images | Three supplied AI-generated pictures (brain, boneless chicken, corrected boti set) are approved for **temporary** use until authentic photographs exist. | 30 Dec | Every place that shows a product picture, with the label "Representative image" on the three cards (#147); record in [IMAGE-PROVENANCE.md](../design/IMAGE-PROVENANCE.md) (#146) |
| Merge of #146 | Approved in advance: engineering merges #146 into `main` one time, when every check in the owner's directive passes. **Not** approved: a freeze, production, DNS, live Firebase, indexing, costs or a real message. | 30 Dec | [LAUNCH-READINESS-2026-12-29.md](LAUNCH-READINESS-2026-12-29.md) |
| Correction #147, merge and freeze | Approved: commit the liver set and image label corrections, merge #147 when every required check passes, and freeze the result. Read-only inspection of Firebase (H01), Cloudflare and the domain is approved too. **Not** approved: live Rules or data, DNS, production, billing, sign-in settings, opening requests or indexing. | 31 Dec | [RC-PACKET-2.md](RC-PACKET-2.md), update of 31 December |
| H05, production configuration and deployment | Approved: the five Production variables, a backup branch for `cad4cc3`, and the exact candidate `015de9f` on the production branch without force. **Not** approved: DNS, custom domains, Firestore data, Rules, billing, owner membership or indexing. | 1 Jan | [PART-2-LEDGER.md](PART-2-LEDGER.md), H05 |
| H10, domain attachment | Approved and done by the owner: `moinmuttonmart.in` attached to Pages in place of the two apex A records. **Not** approved: requests, prices, indexing, owner membership, a new deployment, or any other setting without a separate approval. | 1 Jan | [PART-2-LEDGER.md](PART-2-LEDGER.md), H10 |
| H10, analytics script and `www` | Approved and done by the owner: Cloudflare Real User Measurements disabled for the domain; a proxied `www` record and one 301 redirect rule to the apex. **Not** approved: requests, prices, indexing, owner membership or a new deployment. | 2 Jan | [PART-2-LEDGER.md](PART-2-LEDGER.md), H10 |
| H06, administrator accounts | The developer's personal Google account is the **temporary** administrator during development and launch; its membership was approved and created. The dedicated business Google account gets its membership at the final owner handover. First verify that the owner's access works, then revoke the temporary one, unless continued maintenance access is agreed. Never commit e-mail addresses, UIDs or private screenshots. | 2 Jan | [PART-2-LEDGER.md](PART-2-LEDGER.md), H06 |
| H07, rates and listing | Approved and done: the 18 rates of 2 January, which replace every earlier figure; all 18 products listed, "Confirm with shop", stock unknown; one save through the owner console. It was accepted that a saved rate is public data although the site hides it. The rates themselves are not in this repository. **Not** approved: opening requests, showing rates, indexing or a new deployment. | 2 Jan | [PART-2-LEDGER.md](PART-2-LEDGER.md), H07 |
| H08, `/admin/` security policy | The stricter policy stays report-only for the launch; the enforced headers and the frozen release do not change. Enforcement is a separate hardening task after the launch. | 2 Jan | [PART-2-LEDGER.md](PART-2-LEDGER.md), PL-CSP |
| #155, corrective storefront release | Approved for `main` after the last corrections and the required checks. **Not** approved for production. | 2 Jan | #155 |
| H09, plan | Show rates and accept requests, when the shop opens. This is the plan, **not** the approval: that comes separately, after the three chicken rates are confirmed on the opening day. | 2 Jan | [PART-2-LEDGER.md](PART-2-LEDGER.md), H09 |
| Desi chicken | Removed. Not sold. | 8 and 9 Dec | 18 products; `desi` in `RETIRED_OFFER_IDS`; Rules keep it only as an unpriced "ask" |
| Liver set | "Mutton Liver Set (Kaleji, Dil & Phephda)": liver, heart, lungs and spleen (kaleji, dil, phepse or phephda, tilli). Sold per set at any weight. | 9 Dec, confirmed again 30 Dec | `liver-set` per set; "Liver, heart, lungs and spleen" on the card and in the details, request, WhatsApp text and guide (#147); FAQ; search words for each part |
| Liver only | Per kg, 250 g steps. | 8 Dec | `liver` |
| Kidney | Per piece. Minimum 2. Any higher whole number, subject to availability. 35 rupees a piece, 70 a pair. | 1 and 8 Dec | `kidney` piece, minimum 2; numeric cap is a safety cap, not stock |
| Chicken units | All three products are priced **per kg**. Live chicken is **ordered by the bird** but priced per kg; the shop confirms the weight. Skinless and boneless chicken sell in 500 g steps. | 9 Dec | `live-chicken` piece, basis kg; others g, basis kg |
| Chicken rates | Change daily. The owner enters them in the admin console. No web rate API. A saved rate stays on the site until the owner changes it or selects "Ask for rate". Publication blocks a chicken product that has neither. | 9 Dec | Owner console; no automatic expiry |
| Payment | Cash and UPI accepted. No payment on the website. | 9 Dec | Visible line and `paymentAccepted: "Cash, UPI"` |
| Delivery | Free in general within about 4 to 5 km (already on the Google profile). Farther addresses, and large orders, are agreed with the shop: free, or by Rapido, with charges and timing confirmed first. No fixed promise of free delivery beyond 4 to 5 km. | 1 and 9 Dec | Promise line and the delivery FAQ |
| Leg | Requested in 500 g steps. | 1 Dec | `leg` |
| Head | 220 rupees per whole head. | 1 Dec | `head` piece, basis piece |
| Brain, boti, paya | Brain 130 per piece, boti 220 per set, paya 280 per set. | 1 and 8 Dec | `brain`, `boti`, `paya` |
| Mince | Priced the same as boneless mutton (owner instruction). | 8 Dec | OWNER-PRICE-SHEET |
| Hours | 9 AM to 9 PM, all seven days. No holiday exceptions supplied. | 1 Dec | Typed hours, visit panel, structured data |
| Address | "Beside Al Ameen Hotel, Mallepally X Road" (Google profile form). | 9 Dec | Visible address and structured data |
| Phones | Primary +91 81437 30054 (WhatsApp). Secondary +91 93470 55856 shown for calls and contact. | 9 Dec | Call buttons; both in structured data |
| Google links | Review link and map link added. No rating or review markup. | 9 Dec | Visible link; `hasMap`, `sameAs` |
| Photographs | Five approved photos (head, paya, kidney, skinless, live chicken) added 8 Dec. Illustrations stay labelled where no photograph exists. | 8 Dec | Product photo map |
| Brand | New logo. | 8 Dec | Header and social card |
| Mobile LCP at #106 | Owner accepted merging with the mobile LCP gate at 1802.8, 1805.9 and 1804.0 ms against the 1800 ms limit in three of four CI runs. No budget was changed. | 9 Dec | Limit stays 1800 ms |
| Header and hero shape | No rounded large panels; backgrounds run edge to edge. | recorded in project memory | Hero and banners |
| Hero fonts | Fraunces italic is deferred rather than pinned to one optical size. | 11 Dec | `docs/qa/evidence/fraunces-opsz-pin-comparison.png` |
| First product on wide screens | On screens 640 px and wider the first product card need not be above the fold. Phones keep the rule. | 11 Dec | Budgets and tests |
| Button and icon finish | Owner found the icons not premium and the buttons ordinary; approved the static state sheet and told engineering to build it. Layered gradient depth, 2 px press sink, gold duotone icons. Shipped in #123. | 13 Dec | Primary, add, stepper, chip, secondary, header and gold-bar buttons; sprite icons |
| Total CSS budget | Owner delegated the call ("whatever you deem appropriate"). Total raw CSS cap raised from 57,000 to 58,700 B (measured 58,646 B). The 31,000 B initial-CSS cap is unchanged. | 13 Dec | `tests/support/payload.ts`; reversible by trimming chip and secondary-button depth (about 600 B) |
| Desktop tray (UX-03) | Option 3: the desktop tray appears only after the visitor scrolls past the hero. PR #126 merged by the repository owner on 14 December 2026 (UTC). | 14 Dec | `.app-bottom[data-hero]`; `tests/e2e/desktop-tray.spec.ts` |

### Conflict found and resolved while consolidating

HANDOFF's "Checkpoint 003 owner answers" line says "live chicken is still a piece (weight or birds is open)" and "the site keeps Ask for rate". Checkpoint 003 section 9, which is later and more specific, closes both: live chicken is ordered by the bird and priced per kg, and a saved rate stays visible. This document follows checkpoint 003 section 9. The HANDOFF line records an interim state.

## B. Outstanding owner decisions only

Engineering cannot decide these. None blocks unblocked engineering work.

| # | Decision | Needed for |
|---|---|---|
| 1 | Pages production branch (`feat/modern-market-storefront` today). If it becomes `main`, decide whether automatic production deployments stay on: each merge to `main` would then go live. | Promotion |
| 2 | Closed on 2 January: the 18 rates are saved (part A, H07). Still to do on the day when requests open: confirm the three chicken rates again. | H09 |
| 3 | FSSAI number, reviews, holiday hours, Urdu cut names. | Content claims |
| 4 | Closed on 30 December: the three representative images are approved for temporary use (part A). | None |
| 5 | Product names against the price sheet: "Liver only" against "Mutton liver (Kaleji)"; "Paya" against "Trotters (Paya)"; "Mutton leg piece" against "Mutton leg (Raan)". Align or keep. | Wording only |
| 6 | Closed: 35 a piece, so 70 for the minimum of two (part A). | None |
| 7 | Rates for chicken liver, gizzards and leg pieces (shown only in the enquiry gallery). | Optional |
| 8 | Custom cutting and bulk services: explicit acceptance of the wording. | Claims (O5) |
| 9 | Confirm the Instagram profile is the official one; Google approval of the two phone numbers; Google profile ownership handover and description (O8 to O11). | Profile |
| 10 | `/admin` CSP: closed on 2 January, report-only for the launch (part A). Still open: an isolated Firebase test project for owner-console checks. | Post-launch task PL-CSP |
| 11 | Real-device and screen-reader checks, including the new button and icon finish on a phone and in forced-colours mode. | Acceptance |
| 12 | Price-age presentation (CONV-02): options A to D in [DELTA-AUDIT-RESPONSE.md](../qa/DELTA-AUDIT-RESPONSE.md), recommendation C (owner console only). The desktop tray part of this row was resolved on 14 December (part A). | Design approval |
| 13 | Genuine customer questions; AI-crawler policy; `llms.txt`. | Content and SEO |
| 14 | Mobile LCP margin: 1653 to 1654 ms in CI after #128 (limit 1800 ms). After #142: LCP 1733 ms in one CI run, and 2,320 B of total CSS free. Hero re-encode and font trimming remain optional LCP levers that change files, so they need approval. | Performance (lower priority) |
| 15 | The 320 px thumbnail work, preserved on local branch `feat/sell-all-photographed-products` at `6bdadff` (24 December; the `../moin-rc` worktree was removed): commit or discard. The five WebP files are byte-identical to files already on `main` (`public/art/products/batch-01/`); the only unique work is a 9-line `Counter.astro` refactor (thumbnail sources by `import.meta.glob`). Backed up as a verified Git bundle (see [../qa/CLOSEOUT-2026-12-24.md](../qa/CLOSEOUT-2026-12-24.md), "Thumbnail backup"); not pushed, because the repository is public and every pushed branch gets a Cloudflare preview. Not in the release candidate. | Housekeeping |
| 16 | Closed on 2 January: the domain is attached and H10 is done (part A). | None |
| 17 | Closed: "Farm fresh daily" and "Hygienic handling" are confirmed by the owner, and phones show the delivery limit. | None |
| 18 | **Content task:** authentic photographs of brain, boneless chicken and a boti set (stomach and intestines), to replace the temporary images. Steps: [IMAGE-PROVENANCE.md](../design/IMAGE-PROVENANCE.md), "When an authentic photograph arrives". | Content; not a gate for the candidate |
| 19 | Final owner handover: membership for the business Google account, a check that it works, then the temporary administrator: revoke, or agree on maintenance access. Each membership change needs its own approval. | Handover |

## New images reported on 28 December 2026

Provenance is as stated in the owner's 28 December audit. On 29 December the owner supplied the files and engineering viewed them. The three original photographs behind the bone-in image were not in the supplied folder, so its enhancement was not compared with them; its use rests on the owner's confirmation.

| File | Provenance | Status |
|---|---|---|
| Fresh Mutton Bone Cuts on Ivory Background.png | AI-enhanced from three owner photographs | **Used.** On 29 December the owner confirmed it ("that is the correct image"). It replaces the `mutton-bone` concept illustration. |
| Intricate Fresh Mutton Brain Close-Up.png | Fully generated | Not used. Generated meat is not shown as the shop's product. A real photograph is needed. |
| Raw Intestines Coiled on Ivory.png | Fully generated | Not used. It does not show the contents of the boti set. |
| Honeycomb Tripe Mound.png | Fully generated | Not used. Tripe is not intestines, and the shop has no confirmed tripe product. |

Later on 29 December the owner approved `mutton-boti-set.webp` and `mutton-liver-set.webp` (AI-enhanced versions of supplied reference photographs). They replace the `boti` and `liver-set` illustrations. Record: [IMAGE-PROVENANCE.md](../design/IMAGE-PROVENANCE.md).

**Changed on 30 December.** The owner supplied three new pictures and approved their temporary use: brain, boneless chicken and a boti set with stomach and intestines only. The generated files in the table above stay unused. The boti picture of 29 December was removed, because it shows what appears to be lung. The liver set picture stays.

## Refinement review, 29 December 2026

Outstanding, from [../qa/STOREFRONT-REFINEMENT-2026-12-29.md](../qa/STOREFRONT-REFINEMENT-2026-12-29.md). The preview was approved and merged on 29 December (#138, `32898d4`); the other rows stay open.

| Decision | Why it matters |
|---|---|
| Butcher confirms the ten regions of the **sheep** drawing, the texts and the dish suggestions of the cut guide. | See [../qa/BUTCHERS-ATLAS.md](../qa/BUTCHERS-ATLAS.md). |
| Google map inside the contact section. | Needs the owner's "Embed a map" HTML, approval to allow `https://www.google.com` frames on the home page, and one privacy sentence. Until then Get directions opens Google Maps. See [../qa/PREMIUM-EXPERIENCE-2026-12-29.md](../qa/PREMIUM-EXPERIENCE-2026-12-29.md). |

The cooking-inspiration photograph question is closed: the owner's 29 December directive removes that banner.

Row 17 above: the delivery distance now shows on phones, so that part of the row is resolved. The owner confirmed on 29 December that "Farm fresh daily" and "Hygienic handling" are both true, and chose the spelling **Gardan** for mutton neck.

## Corrective UI release, 2 January 2027

Confirmed by the owner: each animal is slaughtered by hand by Muslims, in front of the owner, and the meat comes directly from the halal slaughter. The site may say this, but never "certified".

| Decision still needed | Proposal on the preview |
|---|---|
| Exact wording of the halal label and note | "Halal, hand-slaughtered". "Every animal is slaughtered by hand by Muslims, in front of our owner. Our meat comes directly from the halal slaughter." |
| Halal mark of the shop | Option A, Naskh letters. Options B and C: [../design/halal-seal](../design/halal-seal) |
| Bottom bar and header | Home, Cuts, Basket, Contact; one phone button in the header |
| Look of the release | The preview of the pull request. Register: [../qa/MOBILE-PREMIUM-UI-RC-01.md](../qa/MOBILE-PREMIUM-UI-RC-01.md) |
