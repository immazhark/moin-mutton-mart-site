# Launch readiness, 29 December 2026

Answers the independent audit (IA-01 to IA-10) and the final directives. #142 was merged to `main` on 29 December 2026 as `a424fc48a341fb53c27cd4d23dd24350870a3b21`. **Proposal only:** the release candidate below is not frozen, and production is unchanged.

## Verdict

| | Verdict | Why |
|---|---|---|
| Engineering | **GO** for a release candidate | IA-01 to IA-05 are fixed and tested. No known open defect |
| Production | **NO-GO** | Owner steps H01 to H11 have not started: no Firebase variables, no attached domain, no live rates, no real-device check |

## Audit findings

| ID | Result | Before | After | Test |
|---|---|---|---|---|
| IA-01 | Fixed | Gizzard result at 1,282 px in an 800 px high window, 1,062 px wide | At 315 px, directly under the search, 240 px wide | `premium-counter.spec.ts` |
| IA-02 | Fixed | The floating tray covered parts of buttons from 651 to 1815 px | Full-width bar up to 1815 px; the same floating tray from 1816 px, where the margin can hold it | `desktop-tray.spec.ts`: 11 widths, every 130 px of scroll, real click |
| IA-03 | Fixed | Focus went to the catalogue card | Focus returns to the guide link, also when the card is filtered out | `atlas.spec.ts` |
| IA-04 | Fixed | Hind leg shown, nothing selected | Hind leg shown and selected, not announced on load | `atlas.spec.ts` |
| IA-05 | Wording fixed. Boti set contents and two photos: owner | The footer named only "concept artwork" | "Representative image" under every product picture; the footer names photos and drawings | `atlas.spec.ts` |
| IA-06 | Launch step H05 | Only `NODE_VERSION` is set | Not changed: needs approval | none |
| IA-07 | Done | Records described an unmerged branch | Corrected; candidate proposed below | none |
| IA-08 | Device: needs real phones | none | Phone check below | none |
| IA-09 | Deferred by the owner's directive | none | Directions link kept; a map is a separate, optional improvement | none |
| IA-10 | Decision at H08 | none | Header and 404 tests already existed: `security-headers`, `not-found-csp`, `payload` | existing |

The new tests on the old build: 14 fail, 2 pass (1816 and 1920 px, which were already clear). Pictures: [search](../qa/launch-audit/search-before-after.webp), [tray](../qa/launch-audit/tray-before-after.webp), [representative image](../qa/launch-audit/representative-image.webp).

**Known security limits (IA-10).** The full `/admin` policy only reports until Google sign-in is tested on the real domain. A 404 page has only the structural policy, because header rules match paths. Assess HSTS after the domain is attached.

**Laboratory error `NO_NAVSTART`.** Traces show the cause: the `Cross-Origin-Opener-Policy` header makes Chrome use a new process, and the recorder sometimes attaches too late. No measurement exists then. The laboratory now records again for this error only, at most three times, and logs it. A completed measurement is never repeated. The header and all limits are unchanged. In CI it happened once on this branch (`/privacy/`, mobile), then passed. The owner can ask to remove this.

## Verification

Runtime tested at `6a43ca5`. `src`, `public`, `firebase` and both lockfiles are identical on `main` at `a424fc4`; the whole tree of `a424fc4` equals the approved PR head `6e3736b`.

| Check | Passed | Failed | Not applicable |
|---|---|---|---|
| CI on PR head `6e3736b` | 11 | 0 | 0 |
| CI on `main` `a424fc4` | 4 | 0 | 0 |
| Unit tests | 195 | 0 | 0 |
| Chromium, full suite, normal build | 231 | 0 | 0 |
| Chromium, full suite, production-shaped build (dummy values) | 230 | 0 | 1 |
| Owner page tests, normal build | 2 | 0 | 1 |
| Owner page tests, production-shaped build | 2 | 0 | 1 |
| Firefox, target tests, first run | 81 | 4 | 0 |
| WebKit, target tests, first run | 84 | 1 | 0 |
| Firefox and WebKit, the failed tests repeated alone | 6 | 0 | 0 |

**Not applicable, explained.** One test checks that a build *without* Firebase variables shows "Owner access is not connected". It failed on the production-shaped build because that build has the variables. Each owner page test now states its build: `PLAYWRIGHT_BUILD=configured` selects the configured one. A new test covers the configured page: without JavaScript it explains itself and offers no sign-in. On a wrong host the configured build stays disconnected and makes no Firebase request.

**First failures, kept as evidence.**

| Engine | Test | Failure |
|---|---|---|
| Firefox | cut atlas at 1280 px; tray at 1920 px; local cut vocabulary; contact and footer at 1440 px | Each passed 30 seconds while the browser context was closing |
| WebKit | enquiry photo search | Result at 1,101 px, limit 900. The test assumed how far a browser scrolls a focused field. It now sets the scroll position itself |
| Both | the corrected search test, started while three other suites ran | WebKit: search field not ready after 5 seconds. Firefox: 30-second limit |

All of these passed when run alone. Other browser suites were running at the time of the time-outs. That fits a busy computer, but it is **not proven**: processor load was not recorded.

| Measure | Result |
|---|---|
| Types | 0 errors, 0 warnings, 0 hints |
| axe, home | 0 violations. The tool cannot judge contrast over photographs |
| Mobile laboratory, home | LCP 1733 ms (limit 1800), CLS 0.005 (0.02), TBT 44 ms (150) |
| Size | HTML 62,491 of 64,000 B; all CSS 56,380 of 58,700 B |
| `main` preview | 99 of 99 served files identical to the tested build; noindex on `/`, `/cuts/`, `/privacy/`, `/admin/` and a 404 page |
| WhatsApp | Message checked, **not sent** |

Laboratory values are not field data. Emulated WebKit is not an iPhone.

## 56-item register

Detail per item: [UI](../qa/STOREFRONT-REFINEMENT-2026-12-29.md), [PR and AT](../qa/PREMIUM-EXPERIENCE-2026-12-29.md). "Independently verified" means the auditor saw it work on the `1e4cc13` preview; all other results are engineering's own tests.

| Status | Items | Count |
|---|---|---|
| Engineering complete and independently verified | UI-01, 05, 09, 12, 14, 17, 18, 20, 21, 25, 27, 33; PR-01, 02, 03, 07, 08, 13 | 18 |
| Engineering complete | UI-02, 03, 04, 07, 10, 11, 13, 19, 23, 24, 26, 28, 29, 30, 31, 32, 34; PR-04, 05, 06, 09, 10, 12; AT-04, 06, 08 | 26 |
| Engineering complete, device verification pending | UI-15, 16; PR-14; AT-05 | 4 |
| Engineering complete, live-data verification pending | UI-06 | 1 |
| Owner approval pending | UI-08 | 1 |
| Butcher verification pending | UI-22; AT-01, 02, 03, 07 | 5 |
| Deferred, **not implemented** | PR-11 | 1 |
| **Total** | | **56** |

| ID | Evidence, or what is left |
|---|---|
| UI-01, 02, 03 | Label, growth and image-frame tests, 320 to 1280 px |
| UI-04 | IA-02 fixed: `desktop-tray.spec.ts` |
| UI-05 | Note tests |
| UI-06 | Emulator tests. Real rates: H05 to H07 |
| UI-07 | Owner-confirmed photo |
| UI-08 | Photos of brain and boneless chicken, or acceptance of the drawings |
| UI-09, 10, 11, 12, 13, 14 | Delivery, footer, logo, selected card, finish and wording tests |
| UI-15 | Safe area on a real iPhone |
| UI-16 | IA-01 fixed; real phone keyboard |
| UI-17, 18 | WhatsApp label test; hero checked in pictures |
| UI-19 | IA-01 fixed |
| UI-20, 21 | Gardan chosen by the owner; guide tests |
| UI-22 | Region check |
| UI-23, 24, 25, 26, 27, 28 | Contact, footer, copy, FAQ and order checks |
| UI-29, 30, 31, 32, 33 | Contrast, targets, tokens, logo; banner removed |
| UI-34 | IA-03 fixed |
| PR-01, 02, 03, 04, 05, 06, 07 | `premium-experience.spec.ts` |
| PR-08, 09, 10, 13 | Link, contact, footer and button tests |
| PR-11 | Owner's directive of 29 December: directions link for launch, map optional later |
| PR-12 | Links share one listing ID. The owner should open them once |
| PR-14 | IA-02 fixed; real phones |
| AT-01, 02, 03, 07 | Cut lines, names, text, dishes |
| AT-04, 06, 08 | IA-03 and IA-04 fixed; `atlas.spec.ts` |
| AT-05 | Screen readers on real phones |

## Owner questions

Already decided and not asked again: the liver set is liver, heart, lungs and spleen (9 December, [OWNER-DECISIONS.md](OWNER-DECISIONS.md)). Its photo clearly shows only liver and lungs, so "Representative image" stays until a photo of the complete set exists.

| # | Question | Recommended answer | If not answered |
|---|---|---|---|
| 1 | Is your mutton goat, sheep, or both? No record says. `/cuts/` says "Goat meat cuts" and the drawing is a goat | The true answer | The wording could be wrong |
| 2 | Exactly which parts are in one boti set? | Your own list | The site keeps "Ask the shop what is in it" |
| 3 | Brain and boneless chicken: photos now, or accept the drawings for launch? | Accept the drawings | The drawings stay |
| 4 | Do the Google profile, review and directions links open your listing? | Open each once | A wrong link could mislead customers |
| 5 | Do you approve freezing the candidate below? | Yes, after you view the preview | H05 stays blocked |

After each answer, engineering changes the wording, adds the photo or records the decision. Photo: your own product from above, plain light surface, daylight, at least 1200 × 1200 px, no text or hands. Brain: one piece. Boneless chicken: about 500 g.

## Butcher check

The full text for each cut is on the site's `/cuts/` page. Mark each row right or wrong. "Seen elsewhere" names are from Islamabad and the UAE, **not Hyderabad**, and are not taken as the shop's names.

| Cut | Name on site | Seen elsewhere | Dish ideas on site | Support | Right? |
|---|---|---|---|---|---|
| Head | Siri | Siri | Nihari, siri ka salan | Name [4]; nihari [3]. The rest is ours | |
| Neck | Gardan (owner) | Gardan | Nihari, curry, shorba | Text [1][2][6]. Dishes are ours | |
| Shoulder | Dasti | Dasti | Biryani, haleem, curry | Text [2][6]; biryani, curry [5]. Haleem is ours | |
| Rack and ribs | Chanp | Chanp, Pasliyan | Grilled chops, mutton chanp | [2][5][6] | |
| Loin | Puth | Puth | Kebabs, grilled chops | Text [1][2][6]. Kebabs is ours | |
| Hind leg | Raan | Raan | Biryani, haleem, curry, raan roast | Text [2][6]; biryani, curry [5]; haleem [7] | |
| Breast | none | Seena | Curry, stew | Text [1][2]. Dishes are ours | |
| Flank | none | Pallay | Curry, stew | Text [1]. Dishes are ours | |
| Shanks | none | Pindli, Nalli | Nihari, shorba | Text [1][2][6]; nihari [3]. Shorba is ours | |
| Trotters | Paya | Paya | Paya, nihari, paya shorba | [3][4] | |
| Liver | Kaleji | Kaleji | Kaleji fry, kaleji masala | Text [4]. Dishes are ours | |
| Kidney | Gurda | Gurda | Gurda fry, gurda masala | Name, masala [4]. Text is ours | |
| Brain | Bheja | Bheja | Bheja fry, bheja masala | Name, fry [4]. Text is ours | |

Also confirm the cut lines on the drawing. General guidance, not shop practice: [1] [Daily Star, goat](https://www.thedailystar.net/lifestyle/aappayon/know-your-goat-1452043); [2] [University of Kentucky, lamb](https://afs.mgcafe.uky.edu/sheep/discovery/retail-cuts); [3] [Hyderabadi paya ki nihari](http://hyderabadicuisinerecipes.blogspot.com/2013/03/hyderabadi-paya-ki-nihari-lamb-trotters.html); [4] [Royal Desert Farm, UAE](https://royaldesertfarm.com/what-are-the-different-cuts-of-mutton-meat/) and [Nizami Farms, Islamabad](https://nizamifarms.com/blogs/guides/mutton-cuts-urdu-english); [5] [Meatigo](https://blogs.meatigo.com/?p=1236); [6] [Alabama Extension, goat](https://www.aces.edu/blog/topics/animals-urban/goat-healthy-meat-option/); [7] [Bong Eats, haleem](https://www.bongeats.com/recipe/mutton-haleem). More: [BUTCHERS-ATLAS.md](../qa/BUTCHERS-ATLAS.md).

## Real phone check

One iPhone with Safari and one Android phone with Chrome. Use the preview below. Record device, versions, date, pass or fail for each phone. **Do not send the WhatsApp message.** Nothing here has been checked on a real phone yet.

| # | Check | Pass when | iPhone | Android |
|---|---|---|---|---|
| 1 | Scroll to the end | The bottom bar hides nothing | | |
| 2 | Search "raan", then "gizzard", press Search | The keyboard closes and the match shows | | |
| 3 | Add three cuts, use plus and minus | Amounts are right; kidney starts at 2 | | |
| 4 | Reload the page | The basket is still there | | |
| 5 | Open the request, scroll it, type a note | It scrolls to the end; the keyboard does not cover the note | | |
| 6 | Check rates, stop at WhatsApp, go back | Same cuts, amounts and note; the basket is still there | | |
| 7 | Know your cuts: choose a cut, tap View, close | You return to the same place | | |
| 8 | Get directions, Instagram, Call (cancel it) | The right place opens | | |
| 9 | Turn the phone; set large text; try aeroplane mode | Readable; no old price | | |
| 10 | VoiceOver or TalkBack through 2 to 7 | Names, amounts and "selected" are spoken; focus enters each window and returns after closing | | |

## Google Maps

| Option | Key or billing | Effect | Advice |
|---|---|---|---|
| Directions link (now) | None | No contact with Google before a click | **Launch choice** |
| Share embed, loaded after a click | None | Needs the owner's embed HTML, `frame-src https://www.google.com` on `/`, and one privacy sentence | Best choice if a map is wanted |
| Share embed, loaded at once | None | Every visitor contacts Google | No |
| Maps Embed API | Key and a project with billing | Against the no-billing rule | No |

Sources: [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started), [share or embed](https://support.google.com/maps/answer/144361), [Embed API key](https://developers.google.com/maps/documentation/embed/get-api-key).

## Proposed release candidate (not frozen)

Freezing needs the owner's explicit approval. `3536f99669e6f10542d6c055e90bd94d1dc09ff4` stays the frozen candidate until then.

| | |
|---|---|
| Commit | `a424fc48a341fb53c27cd4d23dd24350870a3b21` on `main` |
| Tree | `f0e55786dd7596a1cefa5b276894715bf21a5f67` |
| Preview | `https://7e8eb722.moin-mutton-mart-site.pages.dev/`, deployment `7e8eb722-9a5a-40cd-9a90-b2f8b61bd733`, built from `a424fc4` |
| CI | [development](https://github.com/immazhark/moin-mutton-mart-site/actions/runs/52559978306), [Rules](https://github.com/immazhark/moin-mutton-mart-site/actions/runs/52559978399), [secret scan](https://github.com/immazhark/moin-mutton-mart-site/actions/runs/52559978466), [unused code](https://github.com/immazhark/moin-mutton-mart-site/actions/runs/52559978369): all pass. The laboratories, SDK and browser smoke tests ran on the PR head, which has the same tree |
| Security | Secret scan, Rules tests and SDK tests pass; headers and noindex checked on the preview; no dependency change |
| Production now | `cad4cc3`, deployment `09954dd3-1976-4337-a785-c17d734c9202`, unchanged |

A later commit is the same candidate **only if** every hash below still matches.

| Path | Git object | Against the frozen `3536f99` |
|---|---|---|
| `src` | `4571f094256cb29a1ea85797e2b6aa370ee166a6` | Changed |
| `public` | `44cd4c786a3a755baf016a3676d7f73461d30870` | Changed |
| `public/_headers` | `464ec91332507efa507654db5b38e601b904db73` | Changed: rules for `/cuts/` added |
| `public/robots.txt` | `4ab4500d09d7ae7d98cc962835e549ce8867abd7` | Same |
| `firebase` | `0e3d5ca04c55a7cb0893f39120bb3101a13c8004` | Same |
| `firebase/firestore.rules` | `d1f256a58992936361906ccd9e6aeb5812fea16b` | Same |
| `package.json` | `8a078bd5c883cb8fcae57804b85b34ac03af3b2b` | Same |
| `package-lock.json` | `d8fcea1662c38bd618376a7730dd4d712e0915cb` | Same |
| `firebase/package-lock.json` | `430f8569728fd64e841e512a85066b61652a2ad5` | Same |

- **Difference:** the cut guide, the premium storefront work and the two set photographs (#141), and the audit fixes (#142).
- **Rollback:** `3536f99` as the earlier candidate; `cad4cc3` (deployment `09954dd3-1976-4337-a785-c17d734c9202`) as described in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md).

## Launch order

Each step needs its own approval. Details: [PART-2-LEDGER.md](PART-2-LEDGER.md).

1. The owner approves the freeze of the candidate above.
2. **H01** look at Firebase, read only. **H02** backup, or proof that it is empty.
3. **H03** publish the Rules. **H04** first closed catalogue, only if the database is empty.
4. **H05** set the five variables and deploy, noindex kept. **H10** attach the domain.
5. **H06** owner sign-in and denied-access checks. **H07** owner enters rates and stock.
6. **H08** real phones, screen readers, `/admin` policy decision.
7. **H09** open requests. **H11** allow search engines.
