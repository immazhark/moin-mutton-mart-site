# Storefront refinement, 29 December 2026

Owner-directed visual and usability refinement of the frozen 28 December candidate (`main` `1c4a988`). **Merged to `main` as `32898d4` (#138)**, preview only. Current status: [../release/LAUNCH-READINESS-2026-12-29.md](../release/LAUNCH-READINESS-2026-12-29.md). It does not replace the frozen baseline in [../release/RC-PACKET-2.md](../release/RC-PACKET-2.md), and it does not authorize production. Production verdict: **NO-GO** (unchanged).

"Before" is a local build of `1c4a988`. "After" is a local build of this branch. Both were measured on the same machine with Playwright 1.65.1.

## Measured change (Chromium, seven selected cuts)

| Measure | Before | After |
|---|---|---|
| Paya basket label against the plus button, 390 px | overlaps by 30 px | no overlap at 320 to 1280 px |
| Card growth when selected, 320 / 360 / 390 / 430 px | 46 to 52 px | at most 20 px (asserted) |
| Image frame when selected | 74 → 120 px high | constant and square |
| Basket strip plus dock height, 320 / 390 px | 182 / 136 px | 109 px |
| Basket line height, 390 / 320 px | 146 / 164 to 205 px | about 100 / 152 px |
| Page height, 320 / 390 / 1280 px | 6373 / 6064 / 5410 px | 6130 / 5802 / 5177 px |

| Contact section at 768 px | 757 px | 733 px |

At 200% text the strip, the quantity controls and the step numbers used to break or overlap. They now wrap or scale.

## Performance (Lighthouse 13.6.0)

| Profile | Measure | Before | After |
|---|---|---|---|
| Mobile, this machine, median of 3 | LCP / CLS / TBT | 2517 ms / 0 / 663 ms | 2601 ms / 0 / 496 ms |
| Mobile, this machine | Transfer | 355 KiB | 363 KiB |
| Desktop, this machine, 1 run | LCP / CLS / TBT | 663 ms / 0 / 0 ms | 620 ms / 0 / 14 ms |
| Mobile, CI laboratory, 1 run | LCP / CLS / TBT | about 1657 ms / 0.0058 / 44 ms | 1656 ms / 0.0055 / 67 ms |

This machine is slower and noisier than the CI laboratory, so only the CI values are compared with the budgets (LCP 1800 ms, CLS 0.02, TBT 150 ms). The 8 KiB comes mostly from the sharper mutton-with-bone illustration. The "after" runs were made on `6405fac`; the later change is CSS only and the CI laboratory runs again on it.

The first CI run also scored mobile accessibility 97, which no gate checks. Cause: the space reserved for the off-screen contact section was 16rem while the section is about 55rem, so its buttons overlapped the next section until it was scrolled into view. The mismatch already existed on `main`; the new layout exposed it. The reserved height now matches, and a test holds it.

## Register

The status of each item today is in one place: the [59-item register](../release/LAUNCH-READINESS-2026-12-29.md#59-item-register). The rows below keep the result of 29 December and say what replaced it.

Status words: **Fixed** (defect reproduced, then removed), **Improved** (design refinement), **Verified** (already correct, checked), **Owner** (needs the owner), **Closed** (replaced by a later decision). Tests are in `tests/e2e/storefront-refinement.spec.ts` unless named.

| ID | Status | Result | Check |
|---|---|---|---|
| UI-01 | Fixed | The unit detail "(4 pieces)" sits on its own line inside the control; the spoken text is unchanged. | Label geometry in catalogue and basket at 320, 360, 390, 430, 768, 1280 px, and all 18 cuts at 200% text |
| UI-02 | Fixed | The control sits beside the unit, under the name. | Growth at most 20 px |
| UI-03 | Fixed | The image frame is a fixed square. | Frame equal before and after |
| UI-04 | Fixed | One region: 52 px strip, 4 px gap, 53 px dock. The button inside the strip is 44 px. | Region at most 112 px, gap 4 to 8 px |
| UI-05 | Fixed | Preparation notes are collapsed; the row shows "Edit note: …" once saved. | Collapse, persistence, draft text |
| UI-06 | Verified | Rate states unchanged. No rate is shown in the preview. | `catalogue`, `quality` and unit suites; emulator suite |
| UI-07 | Improved + Owner | The labelled concept illustration is re-cropped from the approved board at native resolution (160×71 → 232×149). It is still an illustration. Superseded the same day by the owner-confirmed photo (OWNER-DECISIONS, "New images"). | None |
| UI-08 | Fixed with temporary images (30 December, #146; labels and liver set parts, #147) | Liver set has an owner-approved photograph, and its card names all four parts. Boti set, Brain and Boneless chicken have AI-generated representative images that the owner approved for temporary use. Their cards show the words "Representative image". | `product-photos`, card to WhatsApp text. Authentic photographs are a separate content task (OWNER-DECISIONS, row 18) |
| UI-09 | Fixed | "within approx. 4–5 km" shows wherever free delivery appears; the FAQ matches. | `first-view-density`, `local-discovery` |
| UI-10 | Fixed | Compact footer. Its last line used to end behind the dock. | Page end clears the dock |
| UI-11 | Fixed | Footer logo served at 1x, 2x and 3x. | Built `srcset` |
| UI-12 | Improved | 2 px forest edge drawn without layout change. | UI-02 test |
| UI-13 | Improved | Lighter shadows; the approved layered button finish is kept. | `premium-controls` |
| UI-14 | Improved | One statement per step; the no-payment and confirmation disclosures are kept. | `privacy`, `catalogue` |
| UI-15 | Fixed in emulation | Page padding follows the measured region height plus the safe area. | **Real iPhone UNVERIFIED** |
| UI-16 | Improved | The search key closes the keyboard and shows the matches. | Enter test. **Real keyboards UNVERIFIED** |
| UI-17 | Fixed | "Check rates and availability" has a tick. Only "Open WhatsApp to send request" and "Continue with unpriced enquiry" have the message icon. | Label, icon and destination test |
| UI-18 | Verified | Approved hero kept; the title is legible from 320 px. | Screenshots |
| UI-19 | Improved | Placeholder "Search cuts, e.g. Raan or Keema". The accessible name is unchanged. | Existing search tests |
| UI-20 | Closed (29 December) | The owner chose **Gardan**. The shop list, the cut guide, the search and the request text use it. When this register was written, the shop list still said "Garden". | `cuts.test.ts`, `atlas.spec.ts` |
| UI-21 | Fixed | Numbered, named buttons beside the drawing, linked both ways. | Legend test |
| UI-22 | Fixed for sheep (30 December, #146) + Owner | The drawing, regions and texts are now for sheep. They are not certified. | Butcher to confirm |
| UI-23 | Improved | Equal contact buttons in a grid: three per row from 640 px. | `accessibility` targets; contact section test |
| UI-24 | Improved | The footer keeps only essentials. | Screenshots |
| UI-25 | Improved | Two-sentence shop introduction. | `local-discovery` |
| UI-26 | Improved | Plain FAQ wording; visible text and structured data share one source. | `local-discovery` |
| UI-27 | Fixed | Filter order matches the page: Mutton, Speciality cuts, Chicken. Product IDs unchanged. | Unit suite |
| UI-28 | Improved | Shorter section gaps. | Page heights above |
| UI-29 | Verified | On `#193d30`: labels 8.2:1, current page 7.7:1, disabled 5.2:1. The current page also has a bar and `aria-current`. | Computed |
| UI-30 | Fixed | Instagram icon centred in a 44 px target. | Screenshots |
| UI-31 | Improved | Shared border, radius and shadow values. | Styles got smaller |
| UI-32 | Fixed | Header and footer use the same approved source file. | Built assets |
| UI-33 | Closed (29 December) | The cooking photograph, its section and its Pexels attribution were removed (PR-07). When this register was written, they were still on the page. | `premium-experience`: the retired banner is gone |
| UI-34 | Verified | Detail and add are separate controls; focus returns. | `premium-counter`, `review-return-focus` |

## Tests changed, and why

Labels changed on purpose, so existing tests now look for the new words. The note field is opened first through `tests/support/cut-note.ts`. In `detail-control-contrast` two selectors were removed because their text moved into the numbered step titles, which the same test measures; the delivery options were added. No threshold, budget or privacy assertion was relaxed.

## Not verified

Real iPhone, Android, VoiceOver and TalkBack; field performance; a configured Firebase project. Dock labels stop growing at 3.7% of the screen width so that five of them fit; full-size text for the same destinations is in the page.
