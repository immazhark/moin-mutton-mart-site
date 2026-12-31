# Premium storefront experience, 29 December 2026

Owner-directed work on `feat/butchers-atlas` (PR #141), **merged to `main` as `1e4cc13`**, preview only. Audit fixes and current status: [../release/LAUNCH-READINESS-2026-12-29.md](../release/LAUNCH-READINESS-2026-12-29.md). It does not replace the release candidate `3536f99` in [../release/RC-PACKET-2.md](../release/RC-PACKET-2.md) and does not authorize production.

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
| PR-11 Map | **DEFERRED** (first recorded as BLOCKED) | On 29 December the owner chose the directions link for launch. A map is optional later; see "Map" below. Get directions also works without scripts. No request reaches Google before a click | test "Google is never contacted" |
| PR-12 Google links | PASS | Profile, review and map links lead to the same listing (customer ID `0xff847c162c00a16a`). No ratings or reviews are shown | `shop.ts` |
| PR-13 Button hierarchy | PASS | Primary green or gold, secondary outlined, supporting links, Remove with its own tint | [states](premium-experience/states.webp) |
| PR-14 Page-wide check | PASS in emulation | 320 to 1920 px without overflow. Real devices **UNVERIFIED** | `premium-experience.spec.ts` |
| AT-01, AT-02, AT-03, AT-07 | Artwork and interface PASS, for sheep since 30 December (#146); content **awaits the butcher** | Per-item split of what is drawn, sourced and still open | [BUTCHERS-ATLAS.md](BUTCHERS-ATLAS.md), "What is proven and what is not" |
| AT-04, AT-05, AT-06, AT-08 | PASS in emulation | Hover, pin, tap, keyboard, no scripts, product links, loading, widths. Real devices **UNVERIFIED** | `atlas.spec.ts`, `cuts.test.ts` |

UI-01 to UI-34 keep their results in [STOREFRONT-REFINEMENT-2026-12-29.md](STOREFRONT-REFINEMENT-2026-12-29.md) and their tests still run, except where later work replaced them:

| ID | Now |
|---|---|
| UI-07 | The "Mutton with bone" illustration was replaced by the owner's photograph (#139) |
| UI-08 | Implemented on 30 December (#146): liver set has an owner-approved photograph; boti set, brain and boneless chicken have approved temporary representative images, with a visible label since #147. Authentic photographs are a separate content task |
| UI-20 | Closed: the owner chose "Gardan" |
| UI-21, UI-22 | The old drawing was replaced by the cut guide, and on 30 December by a sheep drawing (#146). See AT-01 to AT-08; the butcher's confirmation is still open |
| UI-23, UI-24 | Replaced by PR-09 and PR-10 |
| UI-33 | Closed: the cooking photograph and its section were removed (PR-07) |
| UI-15, UI-16 | Real iPhone and real keyboards still **UNVERIFIED** |

## Map

The pin is verified, but the map itself is not enabled. It needs three things, in this order:

1. The owner opens the listing in Google Maps, chooses Share, then "Embed a map", and sends the HTML. Engineering does not guess it.
2. Approval of one security change on `/`: `frame-src 'none'` becomes `frame-src https://www.google.com`.
3. Approval of one privacy sentence: opening the map connects the visitor to Google.

It would then load only after a click. No key, billing or Places API is needed for that share HTML.

## Design

Three footer directions were rendered with the same content. Concierge was chosen: it keeps the obsidian and gold identity, and the pattern stays quieter than the engraver version. The contemporary version lost the link to the hero and header. Three icon treatments were also drawn (duotone, thin engraved line, filled); the thin line faded at 28 px and the filled version hid the detail.

Reference: [W3C technique G201](https://www.w3.org/WAI/WCAG22/Techniques/general/G201) for announcing new tabs.

## Independent verification, 29 December 2026

This section replaces the earlier check results for this branch.

| Check | Result |
|---|---|
| Unit; type check | 189/189; 0 errors, 0 warnings, 0 hints |
| Chromium, full suite | 215/215 on the final build |
| Firefox and WebKit | Previous build `1a93709`: Firefox 86/86, WebKit 86/86. Final build: result and every repeat are in the description of PR #141. Several browsers at once overload the computer and cause 30-second timeouts; such tests are repeated alone |
| axe-core 4.14.1 with the label-in-name rule, home, product details, request dialog and `/cuts/`, 390 and 1280 px | 0 violations. axe could not judge some contrast over photographs |
| Home CSS with the guide | 55,754 of 58,700 B (before 58,620): **2,946 B free**, before 80 B. No limit changed |
| Initial CSS, with the no-script file | 26,557 of 31,000 B (before 28,782) |
| Home HTML | 62,368 of 64,000 B |
| `/cuts/` | CSS 8,272 of 12,000 B; no script |
| Real iPhone, real Android, VoiceOver, TalkBack | **UNVERIFIED**. All phone results are emulation |

### Basket names (fixed)

The visible text of both basket controls is now inside the spoken name, in the same order. Header: "Your request, 2 items". Dock: "Basket, 2 items". In the dock the word now comes before the count in the page source, and CSS keeps the picture the same: 0 changed pixels in the header and the dock at 390 and 1280 px. A test checks 0, 1 and 2 items and opens the request with the keyboard from both.

### CSS removed

107 declarations that never took effect, 23 empty rules and 5 unused variables. They were found by testing each declaration in 75 page states: first frame, no scripts, hover, press, focus, 200% text and forced colours. Two removals were wrong and were restored:

- The "Show all" button while a filter is on. The comparison below found it.
- **Live prices.** They lost their weight, colour, size and typeface. The states were tested only without live rates. The CI emulator job found it on `1a93709`, a preview that was never merged. The original and final CSS were then compared in 88 more conditions with prices, owner specials, restrictions, every request stage and the opening-hours states forced on: no visible difference except the note text below.

### Two faults found on the way (fixed)

- **Desktop tray could stay hidden.** When a busy page reported "over the hero" and "past the hero" together, the script used the older report. The fault is on `main` since #126. It failed one keyboard test in CI on `1a93709`. A new test fails on the old build and passes on the new one.
- **Basket note text shrank to 14 px after the cut guide loaded.** The guide and the basket used the same class name. The guide rule now applies to its own paragraph only. All 70 guide rules were checked: none matches outside the guide.

### Comparison of 54 conditions

Computed styles of about 48,450 element records in 54 combinations of width, state and preference:

| Comparison | Result |
|---|---|
| Before and after the CSS removal, with 63 more dialog conditions (117 in total) | No unintended difference. One line of guide text wraps differently because its words changed |
| `main` against the final build | No difference in header, search, basket strip, group headings, guides or range heading. The dock differs only by the `order` property described above. Product cards differ only in the approved stepper hover and in the pictures of liver set and boti set. Every other difference is a change listed in this register |
| Control: product cards changed on purpose | The method reported all 18 cards in all 54 conditions |

The cards of liver only, liver set and boti set were also measured in Chromium and WebKit at 320, 375, 390, 430, 768, 1024, 1440 and 1920 px: same size as before, no overflow, both pictures loaded and undistorted.

### Lighthouse `NO_NAVSTART`: cause found

It is caused by the `Cross-Origin-Opener-Policy: same-origin` header, added on 24 December (#134) as a security control. It is not a page fault. The earlier note that "older branches had the same error" was wrong.

- Local runs of `/privacy/`: 5 of 5 failed with the header, 0 of 5 without it, same build.
- 109 CI laboratory jobs: 11 of 64 failed with the header, 0 of 45 without it. Every failure was on a page that sends the header.
- Lighthouse, Chrome and the runner image did not change in that period.

The header makes Chrome change process at the start of the page load. In failing traces the new process has no start mark; in good traces it has one. The header and the limits stay. Since #142 the laboratory records again for this error only, at most three times, and logs it.

### `/cuts/` review

Fifteen cuts, the same data as the home guide, links to existing products only. No price, stock or basket of its own. Works without scripts. Sends noindex, a strict content policy, and the same protection headers as the other pages. No overflow from 320 to 1440 px.

### Liver set and boti set photographs

Owner-approved on 29 December. The boti set photograph was replaced on 30 December (#146). Record: [IMAGE-PROVENANCE.md](../design/IMAGE-PROVENANCE.md). They replace the drawings on the card, details, basket, request, owner console and cut guide. Liver only keeps its own photograph. Products, units, search terms, rates (220 per set in the price sheet) and rules are unchanged.

The details area was hidden from screen readers, so the new descriptions would not have been read. It is now exposed; other product pictures there stay decorative because the heading names them. Both pictures are shown whole on wide cards instead of trimmed.

Pictures, before and after: [cards](speciality-photos/speciality.webp), [boti set](speciality-photos/boti-details.webp), [liver set](speciality-photos/liver-set-details.webp), [basket and request](speciality-photos/review-request.webp), [whole page](premium-experience/overview.webp).

### Tests changed on purpose

- Photo counts 14 to 16 and drawings 4 to 2. The owner console test uses Brain as the cut without a photograph.
- Three Chromium-only assumptions in older tests now fit all engines: Firefox reports 44 px as 43.99998; Safari skips links on Tab by default; each engine has its own distance for loading pictures early. The size limit stays 44 px and the picture must still load.

## Checks of the earlier previews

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
