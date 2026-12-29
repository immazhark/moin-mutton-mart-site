# Premium storefront experience, 29 December 2026

Owner-directed work on `feat/butchers-atlas` (PR #141). **Preview proposal only.** It does not replace the release candidate `3536f99` in [../release/RC-PACKET-2.md](../release/RC-PACKET-2.md) and does not authorize production.

"Before" is the preview of `4ae6e0e`. "After" is this branch. Same browser and window sizes.

## Closure register

| ID | Status | Result | Evidence |
|---|---|---|---|
| PR-01 Remove separate from the note | PASS | Remove was centred over the open note and covered 16 px of the input. It now stays above the note: 31 px clear of the input at 390 and 1440 px | [request](premium-experience/request.webp); `premium-experience.spec.ts`, baskets of 1, 3, 7, 10 and 18 |
| PR-02 Request dialog | PASS | 640 px wide on larger screens, 24 px side padding, 52 px photos, more room between rows. Focus runs quantity, Remove, note | same |
| PR-03 Service icons | PASS | Four original duotone icons: chop with check, farmhouse, glove, scooter. 40 px on desktop, 28 px on phones. The delivery limit shows at every width | [icons](premium-experience/icons.webp) |
| PR-04 Header Call | PASS | It had no hover style. It now has rest, hover, press and focus states | [states](premium-experience/states.webp) |
| PR-05 Explore Our Cuts | PASS | Same, plus the layered gold finish and an arrow that moves 3 px | [states](premium-experience/states.webp) |
| PR-06 Interaction system | PASS | One block in `dialogs.css`: 180 ms, precise pointers only, 2 px press, no size change, none with reduced motion | test "answer hover, press and keyboard focus" |
| PR-07 Cooking banner | PASS | Section, photo and styles removed. "More cuts to enquire about" and "Choosing quantities & cuts" stay | test "the retired banner is gone" |
| PR-08 External links | PASS | Every web link opens a new tab with `noopener noreferrer`, a drawn arrow in the contact section and footer, and the spoken text "(opens in a new tab)". Internal, phone and photo links are unchanged | tests "web links open a new tab", "a contact link leaves the page and its basket in place" |
| PR-09 Contact hierarchy | PASS | Shop photo, facts with icons, one main action, two secondary, four supporting links | [contact](premium-experience/contact.webp) |
| PR-10 Footer | PASS | Obsidian signature with the shop's own tagline, Explore, Visit and Contact, and a short legal line. No history is claimed | [footer](premium-experience/footer.webp), [directions](premium-experience/directions.webp) |
| PR-11 Map | **BLOCKED** | See "Map" below. Get directions is the fallback, also without scripts. No request reaches Google before a click | test "Google is never contacted" |
| PR-12 Google links | PASS | Profile, review and map links lead to the same listing (customer ID `0xff847c162c00a16a`). No ratings or reviews are shown | `shop.ts` |
| PR-13 Button hierarchy | PASS | Primary green or gold, secondary outlined, supporting links, Remove with its own tint | [states](premium-experience/states.webp) |
| PR-14 Page-wide check | PASS in emulation | 320 to 1920 px without overflow. Real devices **UNVERIFIED** | `premium-experience.spec.ts` |
| AT-01 Anatomy | PASS; butcher confirmation open | Original drawing, ten regions | [BUTCHERS-ATLAS.md](BUTCHERS-ATLAS.md) |
| AT-02 Labels and names | PASS | Adds Siri, Gurda and Bheja, and the note "Illustrative guide. Actual cuts can vary." | `cuts.test.ts` |
| AT-03 Education | PASS | More dish suggestions; the liver set now lists liver, heart, lungs and spleen, as the shop's own FAQ says | `cuts.ts` |
| AT-04 to AT-08 | PASS | Unchanged: hover, pin, touch, keyboard, no scripts, product links, dish selector, deferred loading | `atlas.spec.ts` |

UI-01 to UI-34 keep their results in [STOREFRONT-REFINEMENT-2026-12-29.md](STOREFRONT-REFINEMENT-2026-12-29.md); their tests still run.

## Map

The pin is verified, but the map itself is not enabled. It needs three things, in this order:

1. The owner opens the listing in Google Maps, chooses Share, then "Embed a map", and sends the HTML. Engineering does not guess it.
2. Approval of one security change on `/`: `frame-src 'none'` becomes `frame-src https://www.google.com`.
3. Approval of one privacy sentence: opening the map connects the visitor to Google.

It would then load only after a click. No key, billing or Places API is needed for that share HTML.

## Design

Three footer directions were rendered with the same content. Concierge was chosen: it keeps the obsidian and gold identity, and the pattern stays quieter than the engraver version. The contemporary version lost the link to the hero and header. Three icon treatments were also drawn (duotone, thin engraved line, filled); the thin line faded at 28 px and the filled version hid the detail.

Reference: [W3C technique G201](https://www.w3.org/WAI/WCAG22/Techniques/general/G201) for announcing new tabs.

## Checks

| Check | Result |
|---|---|
| Unit | 189/189 |
| Type check | 0 errors, 0 warnings, 0 hints |
| Chromium, full suite | 209/209 on the final build |
| Firefox, new and smoke tests | 22/22 before the last layout fix; CI repeats the smoke tests |
| WebKit, new and smoke tests | 21/22, then the failing test 5/5 after the fix below |
| axe-core 4.14.1, home and request dialog, 390 and 1280 px | Request dialog 0. Home: 1 rule, on the header basket and the dock basket, whose names do not start with the visible count. The previous preview gives the same result; not changed here |
| 200% text at 320, 390 and 1280 px | No overflow or clipped links. At 320 px Remove moves below the note, 14 px clear |
| Forced colours, reduced motion | Controls keep their borders; transitions are 0 s |
| Home HTML | 62,437 of 64,000 B (before 62,452) |
| Home CSS with the guide | 58,620 of 58,700 B (before 57,468) |
| Initial CSS, with the no-script file | 28,782 of 31,000 B (before 30,313) |
| Mobile lab, home, five attempts on `8c96894` | LCP 1654 to 1732 of 1800 ms, CLS 0.0052 of 0.02, TBT 0 to 98 of 150 ms. Before, one run: 1655 ms, 0.0055, 46 ms |
| Mobile lab job | 3 attempts passed. Attempts 3 and 4 failed on a Lighthouse trace error (`NO_NAVSTART`) on `/privacy/`, which did not change; older branches had the same error |
| Desktop lab, home, one run | LCP 407 ms (before 442), CLS 0.0022, TBT 0 ms |
| Home transfer, mobile lab | 361 KiB (before 359) |
| Computed-style comparison of 54 conditions | **Not repeated.** This change alters those styles on purpose; the full suite and the before and after images were used instead |
| Real iPhone, real Android, VoiceOver, TalkBack | **UNVERIFIED** |

No limit was changed. The total CSS allowance has 80 B left, so the next visual addition must remove something first.

**Found by the tests and fixed in the product:** contact rows moved by a few pixels when the section was first painted (WebKit showed it); the contact section was 1,025 px high at 768 px; the new links were 21 px high without scripts; the Remove button measured 43.99998 px.

**Tests changed on purpose:** the banner tests are removed and replaced by an absence test. Link names follow the new labels. The footer clearance test scrolls again while it waits, because sections above can still settle; its limit is unchanged.
