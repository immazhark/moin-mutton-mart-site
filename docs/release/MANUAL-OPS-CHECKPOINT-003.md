# Manual operations checkpoint 003 — engineering response (E03, E10, E13, E18)

Status: review plus one data correction. Nothing here changes production, DNS, live Rules, live data, membership, GBP permissions, publication, indexing, notifications or billing. No customer message was sent.

Input: owner checkpoint of 9 December 2026 (M02, M06, M11, M12). Base: `origin/feat/premium-counter-redesign` at 318122b. Catalogue rows were compared with `OWNER-PRICE-SHEET.md` and `products.ts` on PR #106 (`feat/sell-all-photographed-products`, not yet merged). Rates are never stored in the repository. The owner enters them in the console.

## 1. Engineering result

| Item | Result |
|---|---|
| Street address | **Fixed.** The site said "X Road, beside Al Ameen Hotel, Mozampura, Mallepally, New Mallepally". GBP says "Beside Al Ameen Hotel, Mallepally X Road". The site now uses the GBP form in the visible address and in the JSON-LD `streetAddress`. City, state and PIN were already equal. |
| Name, hours, primary phone, Instagram | Already equal to the checkpoint. Hours are 09:00–21:00 on all seven days, and the JSON-LD hours are generated from the same schedule. |
| Structured data | One `Store` node. It has no rating, no review, no coordinates and no price range. `sameAs` holds only the Instagram URL. A new test pins `sameAs`. |
| WhatsApp destination | `wa.me/918143730054`, equal to the primary phone. Message format is covered by `tests/order.test.ts` and `unicode.test.ts`. No message was sent. |
| Photographs | No stock or synthetic product image is in the product list. Products without an owner photograph show the labelled illustration. See section 4. |
| Indexing | Unchanged. The site stays `noindex`. |

## 2. Link verification (read-only HTTP requests, 9 December 2026)

| Link | Observed |
|---|---|
| `https://g.page/r/CWqhACwWfIT_ECE/review` | Redirects to a Google Maps place page with the review dialog open. Place token `0x3bcb9790c896c06b:0xff847c162c00a16a`. |
| `https://maps.app.goo.gl/pPSioxT4mY2cRuAN9` (site map link) | Redirects to the Google Maps place "Moin Mutton Mart" with the **same** place token. The two links point to one place. |
| `https://www.instagram.com/moin_mutton_mart/` | HTTP 200. Instagram can serve a 200 behind a login wall, so this proves only that the URL resolves. The owner must confirm that the profile is the official one. |
| `https://moinmuttonmart.in/` | HTTP 200. |

The review link is not shown on the site. See decision D3.

## 3. Business facts: site against checkpoint

| Fact | On the site | Status |
|---|---|---|
| Primary GBP category, Chicken & Mutton Shop | Not stated. JSON-LD type is `Store`. | Acceptable. schema.org has no closer type. |
| Secondary phone +91 9347055856 | Not on the site or in JSON-LD | Decision D1 |
| Cash and UPI accepted | Not stated. The site says "There is no payment on this website." | Decision D2 |
| Delivery and in-store pickup | Both stated, with the condition "free within approx. 4–5 km; farther: ask about Rapido" | Match. GBP lacks the radius. See O4. |
| Kerbside pickup unavailable, parking available, wheelchair features unavailable | Not stated | No claim made. Nothing to fix. |
| Zero reviews | No rating or review markup anywhere | Match |
| Google review URL | Not on the site | Decision D3 |

## 4. Catalogue and photograph reconciliation

The checkpoint counts 19 master products. The repository has 18 after #106, because the owner removed Desi chicken on 8 December. See O1.

| GBP name (checkpoint) | Repository product | Unit and constraint | Photograph in repository |
|---|---|---|---|
| Bone-in mutton | `mutton-bone` "Mutton with bone" | kg, 500 g steps, up to 10 kg | **None.** Illustration shown. |
| Kaleji set | Unclear. See O2. | `liver`: kg, 250 g steps. `liver-set`: set. | `liver`: yes. `liver-set`: **none**. |
| Boti set | `boti` | set, 1 to 10 | **None** |
| Bheja | `brain` | piece, 1 to 10 | **None** |
| Boneless chicken | `boneless-chicken` | unit unconfirmed, ask only | **None** |
| Desi chicken | Retired, not in the product list | n/a | n/a |

The five missing photographs equal the outstanding list, minus Desi chicken. The duplicate bone-in photograph exists only in GBP. The site has no bone-in photograph. Do not add a placeholder photograph to close any of these gaps.

Rates (8 December sheet, integer paise, entered by the owner in the console): bone-in mutton 100000/kg, boneless 120000/kg, leg and shoulder 110000/kg, chops, neck and loin 100000/kg, mince 120000/kg (same as boneless, owner instruction), liver 62000/kg, liver set 22000, kidney 3500 per piece with a minimum of 2, boti 22000/set, brain 13000, head 22000, paya 28000/set. Skinless 210, live 170 and boneless chicken 420 have **no confirmed unit** and stay "Ask for rate". Do not enter a unit-bearing price for chicken in GBP either.

## 5. Owner-dependent items (not engineering defects)

| # | Item | Needed from |
|---|---|---|
| O1 | Is Desi chicken retired (repository, owner note of 8 December) or still sold (this checkpoint lists its photo as outstanding)? If still sold, it needs a product, a photograph and a Rules change. The Rules still allow it only as an unpriced "ask". | Owner |
| O2 | Which product is the GBP "Kaleji set": the per-kg liver (`liver`) or the Liver set (`liver-set`)? | Owner |
| O3 | Chicken charging unit for skinless, live and boneless: per kg or per bird. | Owner |
| O4 | GBP says "Free Home Delivery" with no radius. The site says free within about 4–5 km. Add the radius to the GBP description so the two agree. | Owner, GBP |
| O5 | Explicit acceptance of the custom cutting and bulk order services. The site says bulk orders are possible and that the shop confirms a preferred cut. It does not promise custom cutting. | Owner |
| O6 | Five missing original photographs (section 4). | Owner |
| O7 | Confirm +91 8143730054 has WhatsApp. This is the number every request message goes to. No test message was sent. | Owner |
| O8 | Google approval of the two phone numbers (support case 6-9974000042116). WhatsApp profile setup stays deferred. | Owner, Google |
| O9 | Confirm the Instagram profile is the official one. | Owner |
| O10 | GBP ownership handover and the pending account-manager invitation. | Owner |
| O11 | Published GBP business description: keep it within the claims the site already makes. | Owner |

## 6. Decisions that change the site (none made here)

- **D1** Show the secondary number, or add it to JSON-LD? Both change visible or machine-readable contact data. Wait for Google's phone approval so GBP and site agree.
- **D2** State "Cash and UPI accepted"? A schema `paymentAccepted` value must match visible text. This needs one visible line, and the initial CSS has almost no headroom.
- **D3** Add a "Review us on Google" link? There are zero reviews. Never offer anything for a review, and never filter who is asked.

## 7. Remaining launch blockers (unchanged gates)

Owner inputs O1–O11, owner rate entry in the console, the Firestore setup in MANUAL-OPS-CHECKPOINT-002, real-device checks, FSSAI details, holiday-hours exceptions, deploy, DNS and indexing approvals, and PR #106's mobile LCP gate (1802.8, 1805.9 and 1804.0 ms against 1800 ms in three of four CI runs).

## 8. Evidence

On base 318122b plus this change: `tests/shop-discovery.test.ts` passes (4). The Chromium spec `local-discovery.spec.ts` passes (3), including the visible address and the JSON-LD address. The full suite runs in CI on the exact head. GBP content and its review status come from the owner, not from the repository. Nothing in GBP was read or changed.
