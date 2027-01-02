# MMM-UI-RC-01: corrective UI release, 2 January 2027

Priority corrective release before launch, on `impl/mobile-premium-ui`. Base: `main` at `50a978a`. Production stays at `015de9f` (deployment `8c89f131`) and was not changed. This register is the only progress record of the release.

Status words: PASS, FAIL, BLOCKED, NOT RUN, DEFERRED WITH APPROVAL. "PASS" means that a named automated test or a rendered screen proved it in Chromium emulation. It never means a real phone or a real screen reader.

## Findings

"Before" is the build of `50a978a`. "After" is this branch. Same browser, sizes and data.

| ID | Cause | Change | Evidence | Status |
| --- | --- | --- | --- | --- |
| NAV-01, NAV-02 | `#cut-range` was the search box at the top of the page, so Shop, Home and Quick order ended at the same place | Four items: Home, Cuts, Basket, Contact. `#cut-range` is the "Choose your cuts" heading with the category row | `bottom-nav.spec.ts`: each destination from the top, the middle and the end of the page | PASS |
| NAV-03 | The script disabled Basket at zero items | Basket always opens. Empty: "Your basket is empty" and "Browse cuts", which goes to the cuts | `bottom-nav.spec.ts`, `catalogue.spec.ts`, `privacy.spec.ts` | PASS |
| NAV-04 | `aria-current` was fixed in the HTML | The bar follows the page and the open basket. Always exactly one current item | `bottom-nav.spec.ts` | PASS |
| NAV-05 | Quick order only cleared the filters | Removed. The search field and the "All" category do the same work | `premium-counter.spec.ts` | PASS |
| NAV-06 | Shop-front icon for Contact | Chat icon | contact sheet | PASS |
| NAV-07, NAV-09 | The raised centre item and 22 px icons moved the labels | 56 px bar plus the safe area, 24 px icons, 12 px labels on one line, targets at least 48 × 48 px | `bottom-nav.spec.ts` | PASS |
| NAV-08 | Basket in the header and in the bar | Phones and tablets: bar only. Desktop: header, and the tray after the hero as the owner decided before | `premium-experience.spec.ts`, `desktop-tray.spec.ts` | PASS |
| ADD-01 | Hidden text kept its flex gap | The text is out of the layout on phones. Plus centred within 0.5 px, 48 × 48 px | `corrective-release.spec.ts` | PASS |
| ADD-02, ADD-03 | One weak brightness rule | One finish and one interaction block: rest, hover (precise pointers only), press, focus ring, disabled, forced colours | `premium-controls.spec.ts`, `corrective-release.spec.ts` | PASS |
| ADD-04 | **Not reproduced.** Each button already had the name "Add" plus the product | Names kept; a test now protects them | `corrective-release.spec.ts` | PASS |
| ICO-01, ICO-02, ICO-05 | Three drawing styles and several colours | Initial icon evidence: Phosphor was superseded by Signature Hardware at 86420f7; the owner rejected its fine-detail rendering. See the Precision correction below. | `icons-and-halal.test.ts`, `premium-controls.spec.ts`, [contact sheet](mobile-premium-ui/icons-and-seal.webp) | PASS |
| ICO-03 | Cooking pan as the halal icon | The halal mark | same | PASS |
| ICO-04 | Arrow without a function on each photo | Removed. A small arrow after the product name shows that the name and the photo open the details | `corrective-release.spec.ts` | PASS |
| ICO-06 | WhatsApp and Instagram links had words but no icon | The two brand shapes (Simple Icons 15, see `THIRD_PARTY_NOTICES.md`) in the green and gold of the shop, in the same icon component | `icons-and-halal.test.ts`, `storefront-refinement.spec.ts` | PASS; the brand owners' colour rules were not checked |
| FNT-01 | The fallback for the body font named only Arial, which Android and Linux do not have | Roboto and Liberation Sans added as local fallbacks | No test on an Android phone | NOT RUN |
| HAL-01, HAL-02 | No halal mark | Original seal of the shop: حلال and HALAL, green, cream and gold. No certifier, number, tick or approval claim. Used in the fact strip and once above "Visit the shop" | `corrective-release.spec.ts`, `icons-and-halal.test.ts` | PASS; wording and mark need the owner's approval |
| HAL-03 | Italic letters made "Halal" hard to read | Upright letters for all headings. The italic font file (49 KB) is removed | screens | PASS |
| SPC-01 | No spacing scale; rules repeated in two style files | One definition for each component, one scale: 4, 8, 12, 16, 24, 32, 48 | `spacing-scale.test.ts` | PASS |
| SPC-02, SPC-06 | Three headings together; loose section drawings | One heading, one status line, one category row, one heading for each group | `corrective-release.spec.ts` | PASS |
| SPC-03 | Instructions and rate text repeated | The instruction lines are removed. "Ask for today's rate" stays on each card in a quiet style: it is a business fact, and its space stops a page jump when rates arrive | screens, `first-view-density.spec.ts` | PASS |
| SPC-04 | Delivery text made one column taller | Four equal columns; the 4–5 km limit is one line below them | `corrective-release.spec.ts` | PASS |
| SPC-05 | Green, gold and maroon used for the same job | Dark surfaces: gold. Light surfaces: green. Oxblood: heritage and status only | screens | PASS |
| SPC-07 | The reserved height of the cut guide was larger than the guide at some widths | The guide sets its own height when it is ready; the action keeps one place on all cuts | `corrective-release.spec.ts`, `atlas.spec.ts` | PASS |
| CLM-01, CLM-02 | Owner statements of 2 January | Exact limits kept: hand-slaughtered by Muslims, in front of the owner, direct from the halal slaughter; free delivery within approx. 4–5 km | `shop.ts` | PASS; exact wording needs approval |
| H08-F1 | A −6 px margin put "Representative image" over Add on wide cards (Brain, Boneless chicken, Boti set) | The note is in the normal flow | `corrective-release.spec.ts` | PASS |
| H08, E5 remark | Add had no border in forced colours | Border added | `corrective-release.spec.ts` | PASS |

Found in this release when the real screens were examined, and corrected:

| ID | Cause | Change | Evidence | Status |
| --- | --- | --- | --- | --- |
| RC-01 | The desktop header had the defects of NAV-01 and NAV-04: "Home" was always current, "Shop" and "Cuts" were two words for one place, and Contact went to the footer but on phones to the shop details | Home, Cuts, Know your cuts, Contact: same words, places and current item as the bar | `bottom-nav.spec.ts` | PASS |
| RC-02 | In the details, "Add to basket" was below the screen at 1280 × 800 and cut off on phones | The action stays in view at the bottom of the sheet | `corrective-release.spec.ts`, screens | PASS |
| RC-03 | The sides of the square detail photo showed as two hard lines | The photo fades into its band | screens | PASS |
| RC-04 | At 200 % text the basket count was larger than its badge | The badge grows with its text | `corrective-release.spec.ts` | PASS |
| RC-05 | Only with rates shown: on a selected card at 390 px the price shared a row with the quantity control and broke inside the number. A fault of the new style files. No test uses rates, so only the four-state review found it | The price and its note have their own row, and a number never breaks | `corrective-release.spec.ts`, screens | PASS |
| RC-06 | "Home" went to `#top`, a place that the page did not name. Browsers go to the top, but the GitHub accessibility check correctly failed | The header has that name | `bottom-nav.spec.ts`: each link to a place on the page has its place | PASS |

At the same review, other faults of the new style files were found by the existing tests and corrected before the first commit: the place of a set unit, a three-line set label, Remove at 200 % text, the height of a selected card at 320 px, the reserved height of the contact section, "Representative image" against the rate at 320 px with 200 % text, and the card padding without JavaScript. The limits of those tests did not change.

## Decisions made for this release

Reversible. The owner can change each one at the review.

- O-M1: the bar has Home, Cuts, Basket and Contact, as the directive allows for the preview.
- O-M2: one phone button in the header; no second basket on phones and tablets.
- O-M3, O-M4, O-M5: the halal facts, "Farm fresh daily" and "Hygienic handling" were confirmed by the owner before this release. The exact text of the label and the note still needs approval.
- O-M6: seal option A (Naskh letters) is used. Options B and C are in [../design/halal-seal](../design/halal-seal).
- The directive has priority over the older prompt: no 400 ms tick before the quantity control, and only one compact [before and after picture](mobile-premium-ui/before-after.webp) in the repository.
- A barn stands for "Farm fresh daily". A green leaf is the common sign for vegetarian food.

## Results

Local, Chromium emulation, 2 January 2027. The complete suites run on the pull request: see its checks for the result on the last commit.

| Check | Result |
| --- | --- |
| Each browser test file except `cross-browser` (GitHub only) | PASS. Seven tests failed first on the new code and pass after the corrections above |
| Four shop states (requests open or closed, rates shown or hidden) at 390 and 1280 px, made-up data, no request to another host | PASS after RC-05 |
| Journey: empty basket, browse, details, add, set and piece units, basket, pickup or delivery, at 320, 390, 900 and 1280 px | PASS |
| 200 % text and forced colours at 390 px | PASS |
| Full page at 320, 360, 390, 430, 768, 1024, 1280 and 1440 px | PASS |
| Real iPhone and Android, VoiceOver, TalkBack | NOT RUN. A person must do these |
| Field speed of real customers | NOT RUN. No data |

File sizes in bytes, same build command:

| File | Before | After |
| --- | --- | --- |
| First stylesheet | 25,672 | 20,723 |
| Deferred stylesheets (controls and cut guide) | 31,975 | 21,265 |
| Home page HTML | 61,628 | 60,864 |
| Home page HTML, compressed | 11,404 | 12,766 |
| Storefront script | 28,440 | 29,137 |
| Fonts | 192,404 | 142,256 |
| Halal mark and seal | 0 | 15,646 |

The compressed page is 1.4 KB larger because the icons are now drawn in the page itself. They need no request of their own.

Laboratory speed of the home page (GitHub, Lighthouse 13.6.0; before: run 52961608799, after: run 53212050394). These are not measurements of real customers.

| Measure | Limit | Before | After |
| --- | --- | --- | --- |
| Phone: largest paint | 1,800 ms | 1,656 ms | 1,655 ms |
| Phone: blocking time | 150 ms | 24 ms | 36 ms |
| Phone: layout shift | 0.02 | 0.005 | 0.002 |
| Desktop: largest paint | none | 405 ms | 386 ms |

A second, throttled sample in the same workflow was slower: 864 ms, before 696 ms. The two runs had different machines (benchmark 2,310 against 2,584 to 3,696). Nine alternating pairs on one computer gave a median of 1,924 ms after and 2,852 ms before, with a wide spread. Result: no sign that this version is slower; no claim that it is faster.

## Existing tests that changed

Each one described a part that this release replaces on purpose. No limit became weaker.

| Test | Change |
| --- | --- |
| `catalogue`, `privacy`, `resumed-draft-privacy`, `review-return-focus`, `accessibility` | New empty-basket text and button. Focus then goes to "Choose your cuts", not to the search field, so that the phone keyboard does not open |
| `premium-counter` | Basket is enabled at zero; Quick order removed; search field 48 px; groups found by `data-group` |
| `premium-controls` | Duotone and Quick order checks replaced by the check of the one icon family |
| `premium-experience` | One basket control for each screen size, with focus return |
| `storefront-refinement` | Quantity buttons 48 px (were 45); new place of the "All" category |
| `catalogue`, `payload`, `review-return-focus` | Names only: the "All" button now includes "18 cuts"; the WhatsApp link says "(opens in a new tab)" also when the scripts fail; the desktop tray opens the basket with "Review request" |
| `stepper-css-isolation` | Weight 600 in place of 700 (three weights in the new type scale). The value only proves that the deferred styles reach the basket |
| `desktop-tray`, `local-discovery` | Basket in place of Quick order; "Halal, hand-slaughtered" in place of "Fresh cuts" |

## Owner console: usability assessment (read only)

Method: source code, and the synthetic pictures of the signed-in console at 390 px that the emulator workflow makes (run 53197242389). Nobody signed in and nothing was saved. **A person has not tested the console on a phone, so its usability is not approved.** This release does not change the console.

| ID | Severity | Finding and steps | Recommended correction |
| --- | --- | --- | --- |
| ADM-01 | Medium | Daily rates are slow to enter. For each product: scroll to its card, Edit, then the rate field. 18 products need 18 openings over about five phone screens | A "Today's rates" list: name, unit and one number field in each row, with the same draft and the same save |
| ADM-02 | Medium | Nothing stops a typing error. Type 80 in place of 800 and save: only the range and the decimals are checked. "Changed only" shows the products, but not old and new rates together | Before the save, list old rate → new rate, and mark a large change. Warn; do not block |
| ADM-03 | Medium | "Accept customer requests" and "Show saved rates by default" open the shop to customers, but they look like ordinary checkboxes. They show the draft, not the live state, and have no confirmation of their own | Show "Live now: closed" beside each, and name the change in the list of ADM-02 |
| ADM-04 | Medium | A typed rate can stay hidden. If "Rate visibility" is "Ask for rate", the shop does not show the number, and that setting is in a closed panel below the field | Show "Customers see: ask for rate" beside the rate |
| ADM-05 | Low | The rate unit is on the card ("Rate basis: kg") but not at the field. The stock field of the same product uses grams | "Rate (₹ per kg)" |
| ADM-06 | Low | The label on the screen is "Rate (₹)", but the spoken name is "… rate in rupees". Voice control cannot find the field by its visible label (WCAG 2.5.3) | Start the spoken name with the visible label |
| ADM-07 | Low | The bar for saving uses about 125 px of a 844 px screen, and more of what is left when the keyboard is open. "Save changes" takes two lines | One line: state, Reload as an icon with a name, Save |
| ADM-08 | Low | The success message is at the top of the page; the Save button is at the bottom. Two small headings are 11 px | Repeat the result in the bar; 12 px minimum |

Good and to be kept: number keyboards, one clear name for each field, a warning before unsaved work is lost, clear conflict and uncertain-save states, a checked backup and restore, and focus that moves to the error.

Update, 2 January 2027: ADM-01 to ADM-08 are corrected and merged to `main` in #156. The rules are in [OWNER_CONSOLE.md](../OWNER_CONSOLE.md). The tests are `tests/owner-review.test.ts` and `tests/browser-emulator/owner.spec.ts`. The console icons are inline Moin Precision glyphs in `src/components/OwnerParts.tsx`. Not live before a production release.

## H08 after this release

H08 is **open**. E1 to E5 and M4 are done and stay valid for `015de9f` (#154). The owner reported M1 and M2 as PASS on 2 January 2027 for the version before #155; both must be repeated on the new candidate, and M3 still needs a sign-in on the daily rates phone.

If this release is approved for production, these parts of H08 need a new, targeted check. All other H08 evidence stays valid, because the catalogue, rates, order text, Rules and console do not change.

| H08 item | Repeat |
| --- | --- |
| E2 | Cards, details, search and focus on the live shop |
| E3 | Cards, details and basket lines with the two settings on, in the test browser only |
| E5 | Forced colours and laboratory speed |
| M1, M2 | All rows with the cards, the bottom bar, the basket, VoiceOver and TalkBack. Do them once, on the approved version |
| E1, E4, M3, M4 | No |

H09 and H11 stay blocked.


## Owner review correction — 2 January 2027

**Status: merged to `main` on 2 January 2027 (#155); see "Integration" below. Do not deploy without approval.**

- Replaced functional storefront artwork with the original Moin Precision 32-unit vector family, including complete normal/hover/press/selected assets and forced-colour masks. Existing WhatsApp and Instagram assets are unchanged. No stacked state artwork. Neutral Google directions/profile/review symbols do not imply a Google endorsement or rating. The Signature Hardware kit is preserved in Git history at 86420f7.
- Fixed desktop current/hover underline, maintained fixed header, increased functional icon scale, removed mobile dock active pill and desktop Basket radius mismatch, aligned FAQ chevrons, removed redundant external-link marks (accessible new-tab announcements retained), improved visit/contact icon spacing. Category selection uses filled shape and existing border/check, not underline.
- Added targeted browser regression tests and refreshed icon asset checks. Old evidence above describes the earlier candidate, not this head. Physical-device results supplied by the operator for the earlier candidate: M1/M2 PASS; mobile sign-out PASS. Recheck affected journeys on the approved candidate. Farm fresh daily and Hygienic handling confirmed by owner; chicken rate confirmation and butcher review remain pending.
- Production and catalogue unchanged; H09/H11 remain gated.

## Second visual review — 2 January 2027 (preview only)

Direct Chromium inspection at approximately 1363px width: home/hero, catalogue, selected category, interactive atlas with Biryani, detail modal, local basket and request, visit/contact, standalone guide, privacy and disconnected owner entry. Sticky menu and crisp functional glyphs retained. The normal desktop empty basket strip occupied a full row despite the header already offering Basket. The atlas recommendation star on an unselected button was too subtle compared to the map highlight.

- At 1024–1815px the empty bottom strip is removed; the header still opens the empty basket. A nonempty review strip remains, including on the hero. At 1816px and above the original floating pill remains; the phone dock remains available at all times. Desktop tray tests protect both arrangements.
- Suggested, unselected atlas buttons now have a warm-gold tint and a larger star; the selected cut remains oxblood with its tick and outline. The selector maintains a stable, legible label and value, and forced colours distinguish suggestions by border style. No recommendation mappings or cut facts changed.
- Added an actual-pixel review journey in Chromium at 390×844 and 1440×900, covering home, catalogue/search, detail, basket/request (no WhatsApp send), atlas suggestions, contact/FAQ/footer, standalone guide, privacy, 404 and the disconnected owner route. CI and resulting screenshots require review before approval. No real-device or authenticated-owner acceptance is implied.
- Repository access is via exact-head authenticated GitHub API rather than a local checkout; CI runs its normal clean checkout. The admin operations branch was not published at that time (since published and merged in #156); no duplicate implementation or live access change. Production remains frozen and all launch gates remain in place.

## Third owner correction — 2 January 2027 (preview only)
- Owner approved #155 for development integration, with final hover and header-weight corrections. Separate production deployment approval remains mandatory.
- Root cause identified in deployed browser: each first hover swapped a fingerprinted external SVG URL. The existing self-only image CSP intentionally prevents data-URI inlining. Do not relax CSP or preload dozens of speculative assets. Reuse the painted normal/selected vector for all transient pointer states; use filter/surface feedback, retain disabled artwork and forced-colour masks. Preserve distinct semantic selection. Archive transient artwork in the original kit.
- Remove 2px press movement that could change edge hit testing; retain recessed shadow. Avoid hover styling disabled controls; keep focus and reduced motion. Desktop nav text weight 500, underline unchanged. 
- Audit priorities: navigation stability and light weight, card/action legibility, FAQ alignment, basket and request actions, checkout notes, atlas selected versus suggested, contact/link feedback; the existing 36-state screenshot suite remains enabled. New sweep tests exercise enabled icon controls, menu links and summaries at desktop/mobile widths including both dialogs. Exact-head results pending CI.
- ADM-01–08 remain independent on the unpublished admin-operations branch. Do not recreate or overwrite unpublished owner work. Requested branch publication for isolated integration.
- Added restrained hover feedback for product photos and detail titles, selected category/fulfilment and quantity chips, search border, and unselected/selected/suggested atlas controls. Kept hit geometry stable; pressed feedback also works with reduced motion.

## Integration, 2 January 2027

- The hover sweep failed once at `d3370b7`: it compared 48.0000038 px with 48 px exactly. Only width and height now have a 0.005 px tolerance. Artwork, corner radius and font weight stay exact. At `adf3228` all checks passed, and #155 was merged to `main` as `61d8152` with the same tree.
- `main` at `3190aee` is the one candidate. Moin Precision is the only functional icon family; Signature Hardware and Phosphor are history.

### Line-by-line check of directive V4

The owner decided on 2 January 2027 that every item of the directive must be done before production. The check found these items, all corrected in #156:

| Item | Correction |
| --- | --- |
| Brand marks (section 08) | WhatsApp's rules say not to modify the colours of its logo. The WhatsApp and Instagram marks are now plain black or plain white. Google: text links only, with neutral symbols. Sources: [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md). |
| Privacy and 404 (section 17) | They had the old grey style and system fonts. They now use the colours, type, header and buttons of the shop. |
| Cards at 360 px (section 17) | The arrow after a cut name could stand alone on a line. It now stays with the last word. |
| Small text (part III, 5) | The three shop promises are 14 px from 375 px width. Nothing is smaller than 12 px. |
| Daily rates (ADM-01) | "Today's rates" at the top of the console goes to the first rate in one tap. |
| Visual review (section 17) | 320 to 1920 px, with search, no result, hover, press, focus, notes, delivery, request and the console states sign-in, access refused, review, saved, invalid, offline, not verified and conflict. Browser emulation with test data, not real devices. |
