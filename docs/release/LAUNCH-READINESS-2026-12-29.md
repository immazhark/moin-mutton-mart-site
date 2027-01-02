# Launch readiness, 29 December 2026 (updated 31 December 2026)

Answers the independent audit (IA-01 to IA-10), the final quality findings (FQA-01 to FQA-03), the owner decisions of 30 December and the final directives. #142 and #143 were merged to `main` on 29 December 2026 as `a424fc48a341fb53c27cd4d23dd24350870a3b21` and `b888a362b7531603f8dfaca2a64b09cea7dc0b08`; #144 as `56fdc984c357bec4c942731cea4b66914c0f69d9`. #146 implements the owner decisions, contains #145, which recorded them, and was merged on 30 December as `ea66e4c1652fd14fb63e53081912eb96f689ac35`. #147 corrects NFA-01 and NFA-02. Production is unchanged.

## Verdict

| | Verdict | Why |
|---|---|---|
| Engineering | **Complete; candidate frozen with the merge of #147** | The owner approved the correction, its merge and the freeze on 31 December, if every required check passes |
| Production | **NO-GO** | H01 has started with public and Cloudflare facts; the Firebase console is still to be read. There are no Firebase variables, no attached domain, no live rates and no real-device check |

## Audit findings

| ID | Result | Before | After | Test |
|---|---|---|---|---|
| IA-01 | Fixed | Gizzard result at 1,282 px in an 800 px high window, 1,062 px wide | At 315 px, directly under the search, 240 px wide | `premium-counter.spec.ts` |
| IA-02 | Fixed | The floating tray covered parts of buttons from 651 to 1815 px | Full-width bar up to 1815 px; the same floating tray from 1816 px, where the margin can hold it | `desktop-tray.spec.ts`: 11 widths, every 130 px of scroll, real click |
| IA-03 | Fixed | Focus went to the catalogue card | Focus returns to the guide link, also when the card is filtered out | `atlas.spec.ts` |
| IA-04 | Fixed | Hind leg shown, nothing selected | Hind leg shown and selected, not announced on load | `atlas.spec.ts` |
| IA-05 | Fixed. Boti contents and the three pictures: #146. Visible label on the three cards: #147 | The footer named only "concept artwork" | "Representative image" in the details of every product; the footer names product images and drawings | `atlas.spec.ts`, `product-photos.spec.ts` |
| IA-06 | Launch step H05 | Only `NODE_VERSION` is set | Not changed: needs approval | none |
| IA-07 | Done | Records described an unmerged branch | Corrected; candidate proposed below | none |
| IA-08 | Device: needs real phones | none | Phone check below | none |
| IA-09 | Deferred by the owner's directive | none | Directions link kept; a map is a separate, optional improvement | none |
| IA-10 | Decision at H08 | none | Header and 404 tests already existed: `security-headers`, `not-found-csp`, `payload` | existing |

The new tests on the old build: 14 fail, 2 pass (1816 and 1920 px, which were already clear). Pictures: [search](../qa/launch-audit/search-before-after.webp), [tray](../qa/launch-audit/tray-before-after.webp), [representative image](../qa/launch-audit/representative-image.webp).

**Known security limits (IA-10).** The full `/admin` policy only reports until Google sign-in is tested on the real domain. A 404 page has only the structural policy, because header rules match paths. Assess HSTS after the domain is attached.

**Laboratory error `NO_NAVSTART`.** Traces show the cause: the `Cross-Origin-Opener-Policy` header makes Chrome use a new process, and the recorder sometimes attaches too late. No measurement exists then. The laboratory now records again for this error only, at most three times, and logs it. A completed measurement is never repeated. The header and all limits are unchanged. In CI it happened once on this branch (`/privacy/`, mobile), then passed. The owner can ask to remove this.

## Findings of the audit of 30 December (#147)

| ID | Before (`ea66e4c`) | After | Test |
|---|---|---|---|
| NFA-01 | The liver set card named no parts, its picture shows liver and lungs only, and the details of every product said "Actual cuts and set contents can vary" | "Liver, heart, lungs and spleen" on the card and in the details, request, WhatsApp text and guide. The sentence is now "Appearance and proportions may vary. Ask the shop to confirm availability." | `product-photos.spec.ts`, `storefront-refinement.spec.ts`, `search-aliases.test.ts` |
| NFA-02 | On the cards of Brain, Boneless chicken and Boti set, only screen readers got the words "Representative image" | The words are visible on these three cards and on no other. The picture frames keep their size | `product-photos.spec.ts`: 13 widths from 320 to 1816 px, and text at 200% |

Local results and CI links are in the description of #147.

## Final quality findings

Only the three descriptions in the owner's directive were available; no separate FQA report was found. Engineering first reproduced all three on `main` at `b888a36`.

| ID | Decision | Before | After | Test |
|---|---|---|---|---|
| FQA-01 | Fixed | After a speciality cut was chosen, its name was off screen in 5 to 15 of 15 tries at each of six screen sizes, 320 to 1920 px wide, by up to 551 px. The drawing and the main list could do the same | 0 of 75 tries at each of the same six sizes, for the drawing, the main list and the speciality cuts | `atlas.spec.ts`: 5 screen sizes, tap and mouse |
| FQA-02 | Fixed | At 320 px, "1 set (4 pieces)" took 3 lines and "2 sets (4 pieces each)" took 4. Two or more sets also took 3 lines up to 908 px, and in the request window at every width | 2 lines at every width from 320 to 1100 px, in the card and in the request window. Same words, same 45 × 45 px buttons, no other product changed | `storefront-refinement.spec.ts`: 7 widths |
| FQA-03 | Fixed: customers saw no match while they typed | First match at 738 px (390 px wide, behind the bottom bar) and 771 px (320 px wide, off screen) | First match at 204 px (390 px wide) and 216 px (320 px wide), directly under the search box | `storefront-refinement.spec.ts`: 3 widths |

Pictures: [before and after](../qa/launch-audit/fqa-before-after.webp).

- **FQA-01 cause.** One click handler serves the drawing, the main list and the speciality list. It changed the details without checking that they were on screen. The page now moves only as far as needed, and not at all if the name is visible. Browsers also report a hover when the page moves under a resting mouse; the guide ignores that, so the chosen cut stays.
- **FQA-01, one more case (30 December).** The engineering check of the #146 preview found it: WebKit, 360 × 740 px, emulated touch. A tap on "Boti set" showed the right cut. After about 0.1 second the details changed to "Liver". The page had moved, and WebKit then reported a mouse hover at the tapped point, where another cut now was. The guide now ignores a hover at the tapped point. `main` (`56fdc98`) had the same defect. It is not known if a real iPhone did this; see phone check 7. The new test case fails on the earlier build and passes now.
- **FQA-03 order.** Below 900 px, while the search has text: search, matches, categories, then the hero and the rest. Nothing is hidden. Clearing the search restores the approved order. The Search key works as before.

## Verification

### Owner decisions (#146)

| Check, final code | Passed | Failed | Note |
|---|---|---|---|
| Unit tests | 197 | 0 | Includes sheep, boti and picture-map tests |
| Types | All | 0 | 0 errors, 0 warnings, 0 hints |
| Chromium, changed areas | 144 | 0 | The full suite runs in CI |
| WebKit, changed areas | 57 | 0 | Emulated, not an iPhone |
| Firefox, changed areas | 57 | 0 | |
| Guide tests after the last guide fix, in each of the three engines | 23 | 0 | The rows above and the production-shaped build are from before this small fix |
| Production-shaped build, full Chromium suite | 246 | 0 | 1 skipped: it applies only to a build without Firebase variables |

The three pictures were tested at 390 and 1440 px, in all three engines, from the card to the details, the basket thumbnail and the WhatsApp text: loaded, whole, not stretched, right product, right alternative text.

**First Chromium run: 124 passed, 4 failed.** Two causes. Both were corrected in the code, not in a limit:

| Finding | Limit | First run | Final |
|---|---|---|---|
| Home HTML, `payload.spec.ts` | 62,800 B | 62,845 B | 61,402 B. A caption that was in every card, but never shown, was removed |
| Growth of the Boti card when selected, at 320, 360 and 390 px | 20 px | 21 px | 19 px. The line "Stomach and intestines" is slightly tighter |

One older test read that hidden caption. It now checks the exact accessible name of all 18 picture buttons ("Product photo" or "Representative image").

Size: HTML 61,402 of 64,000 B; all home CSS 57,304 of 58,700 B; `/cuts/` 20,153 B, no script. The structured data has no species or product text, so it did not change.

CI, the mobile laboratory, the preview address and the check of the preview are in the description of #146.

### Independent checks

| Preview | Commit | What the auditor checked | Result |
|---|---|---|---|
| #141 | `1e4cc13` | All 56 items | IA-01 to IA-10 |
| `2650d89a` | `6e3736b`, the approved head of #142; same files as `a424fc4` | 1363, 1815, 1816 and 1920 px, and mobile-responsive 320 and 390 px: IA-01 to IA-05, Raan and Paya quantities, preparation-note spacing, guide focus return, image disclosure, WhatsApp message construction | Verified. FQA-01 to FQA-03 found |

These are browser checks. A responsive browser is **not** a real phone. The auditor has not seen the FQA fixes yet.

### FQA fixes

| Check | Passed | Failed | Note |
|---|---|---|---|
| New tests on the old build | 0 | 14 | Expected: they detect the findings |
| Chromium, search and category tests | 4 | 0 | The full suite runs in CI |
| Firefox, guide and quantity tests | 50 | 1 | "Cut atlas at 1280 px" took 37 s of 30 allowed, while the browser closed. Alone it passed in 10 s |
| WebKit, guide and quantity tests | 51 | 0 | |
| Firefox and WebKit, quantity tests after the last CSS correction | 22 | 0 | 11 in each |
| Types | All | 0 | 0 errors, 0 warnings, 0 hints |

The full Chromium suite, unit tests, laboratories, Rules and security checks run in CI; their links are in the pull request (#144). Size: HTML 62,505 of 64,000 B; all CSS 56,992 of 58,700 B.

### Mobile laboratory

The first version of #144 (`2b61391`) failed one check. The mobile laboratory measured an LCP of 1808 ms; the limit is 1800 ms. The measurement was valid, so it was **not** repeated.

| | |
|---|---|
| Cause | The photos of the first two product cards (17 KB) downloaded together with the headline font, before the first paint. The modelled LCP moves in steps of about 75 ms. In 23 CI runs since 14 December it was near 1655 ms 14 times, near 1731 ms 5 times and near 1806 ms 4 times |
| Fix | These two photos now start with the shop controls, directly after the paint. No picture, design or limit changed |
| Modelled LCP, one PC, before | 1663 to 1809 ms in 4 recordings |
| Modelled LCP, same PC, after | 1441 to 1635 ms in 6 recordings |
| First card photo, emulated slow phone | 3077 ms before, 3098 ms after: no real difference |
| Test | `payload.spec.ts`: fails on the old build. Photo and loading tests on the new build: Chromium 26, Firefox 5, WebKit 7, no failures |

The CI value of the final version is in the description of #144.

### #142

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

## 59-item register

Detail per item: [UI](../qa/STOREFRONT-REFINEMENT-2026-12-29.md), [PR and AT](../qa/PREMIUM-EXPERIENCE-2026-12-29.md). "Independently verified" means the auditor saw it work on the `1e4cc13` or `2650d89a` preview; all other results are engineering's own tests. The 56 original IDs are unchanged. The FQA items are added separately.

| Status | Items | Count |
|---|---|---|
| Engineering complete and independently verified | UI-01, 04, 05, 09, 12, 14, 17, 18, 19, 20, 21, 25, 27, 33, 34; PR-01, 02, 03, 07, 08, 13; AT-04, 06 | 23 |
| Engineering complete | UI-02, 03, 07, 08, 10, 11, 13, 23, 24, 26, 28, 29, 30, 31, 32; PR-04, 05, 06, 09, 10, 12; AT-08 | 22 |
| Engineering complete, device verification pending | UI-15, 16; PR-14; AT-05 | 4 |
| Engineering complete, live-data verification pending | UI-06 | 1 |
| Engineering complete for sheep, butcher verification pending | UI-22; AT-01, 02, 03, 07 | 5 |
| Deferred, **not implemented** | PR-11 | 1 |
| **Original items** | | **56** |
| Engineering complete, independent check pending | FQA-01, 02, 03 | 3 |
| **All tracked items** | | **59** |

| ID | Evidence, or what is left |
|---|---|
| UI-01, 02, 03 | Label, growth and image-frame tests, 320 to 1280 px |
| UI-04 | IA-02 fixed: `desktop-tray.spec.ts`; seen by the auditor on `2650d89a` |
| UI-05 | Note tests |
| UI-06 | Emulator tests. Real rates: H05 to H07 |
| UI-07 | Owner-confirmed photo |
| UI-08 | #146: approved temporary representative images for brain, boneless chicken and boti set; `product-photos.spec.ts`. Authentic photographs are a separate content task ([OWNER-DECISIONS.md](OWNER-DECISIONS.md), row 18) |
| UI-09, 10, 11, 12, 13, 14 | Delivery, footer, logo, selected card, finish and wording tests |
| UI-15 | Safe area on a real iPhone |
| UI-16 | IA-01 fixed; real phone keyboard |
| UI-17, 18 | WhatsApp label test; hero checked in pictures |
| UI-19 | IA-01 fixed; seen by the auditor on `2650d89a`. FQA-03 improves it further |
| UI-20, 21 | Gardan chosen by the owner; guide tests |
| UI-22 | #146: sheep drawing, regions and wording; the butcher's check is open |
| UI-23, 24, 25, 26, 27, 28 | Contact, footer, copy, FAQ and order checks |
| UI-29, 30, 31, 32, 33 | Contrast, targets, tokens, logo; banner removed |
| UI-34 | IA-03 fixed; seen by the auditor on `2650d89a` |
| PR-01, 02, 03, 04, 05, 06, 07 | `premium-experience.spec.ts` |
| PR-08, 09, 10, 13 | Link, contact, footer and button tests |
| PR-11 | Owner's directive of 29 December: directions link for launch, map optional later |
| PR-12 | Links share one listing ID. The owner should open them once |
| PR-14 | IA-02 fixed; real phones |
| AT-01, 02, 03, 07 | #146: sheep drawing and texts from sheep sources; `atlas.spec.ts`, `cuts.test.ts`. The butcher confirms cut lines, names, texts and dishes |
| AT-04, 06 | IA-03 and IA-04 fixed: `atlas.spec.ts`; seen by the auditor on `2650d89a` |
| AT-08 | Static `/cuts/` page: size, width and no-script tests. The auditor recorded it but did not test it again |
| AT-05 | Screen readers on real phones |
| FQA-01, 02, 03 | [Final quality findings](#final-quality-findings) |

## Owner decisions and remaining questions

The owner confirmed the following in the project conversation on 30 December 2026 (IST). Do not request these decisions again.

| Decision | Owner answer | Implemented in #146 |
|---|---|---|
| Species | Sheep, not goat | New original sheep drawing in the guide and on `/cuts/`, with its accessible name and the page description. New FAQ answer: "Our mutton is from sheep, not goat." The search word "sheep" finds every mutton product; "goat" finds nothing. Customers keep reading "mutton". No age and no lamb is claimed |
| Boti set | "Boti only the stomach intestines part" | "Stomach and intestines" is the second line of the product name: on the card, in the details, in the request and in the WhatsApp text. Guide, FAQ and search words agree. The picture of 29 December shows what appears to be lung, so it was replaced. Same product ID, selling unit and rate policy |
| Pictures of brain, boneless chicken and boti set | Three supplied AI-generated pictures, approved for **temporary** use | In cards, search results, details, basket thumbnails, request window and guide, through the one shared picture map. Label: "Representative image", visible on the cards since #147. Record: [IMAGE-PROVENANCE.md](../design/IMAGE-PROVENANCE.md) |
| Liver set | Liver, heart, lungs and spleen (9 December, confirmed again) | Not in #146. #147 names the four parts, because its photograph clearly shows liver and lungs only |

Before and after: [sheep drawing](../qa/butchers-atlas/sheep-before-after.webp), [product pictures](../qa/launch-audit/representative-images-before-after.webp).

| Remaining owner action | Status |
|---|---|
| Approve the merge of #146 into `main` (preview only) | Done, 30 December |
| Approve #147, its merge and the freeze of the result | Done, 31 December |
| Give read access to the Firebase console for H01 | Open. This is the next step |
| Open the Google profile, review and directions links once; confirm the correct listing | Pending |
| Supply authentic photographs of brain, boneless chicken and a boti set | Open **content task**, not a gate for the candidate. They replace the temporary pictures |

Photograph style: plain light surface, soft daylight, at least 1200 × 1200 px, no text or hands. Boti set: stomach and intestines only.

## Butcher check

The full text for each cut is on the site's `/cuts/` page. Mark each row right or wrong. "Seen elsewhere" names are from Islamabad and the UAE, **not Hyderabad**, and are not taken as the shop's names.

| Cut | Name on site | Seen elsewhere | Dish ideas on site | Support | Right? |
|---|---|---|---|---|---|
| Head | Siri | Siri | Nihari, siri ka salan | Name [4]; nihari [3]. The rest is ours | |
| Neck | Gardan (owner) | Gardan | Nihari, curry, shorba | Position [1]; cooking [6]. Dishes are ours | |
| Shoulder | Dasti | Dasti | Biryani, haleem, curry | Position [1]; cooking [2]; biryani, curry [5]. Haleem is ours | |
| Rack and ribs | Chanp | Chanp, Pasliyan | Grilled chops, mutton chanp | Position [1]; cooking [2]; chops [5] | |
| Loin | Puth | Puth | Kebabs, grilled chops | Position [1]; cooking [2][8]. Kebabs is ours | |
| Hind leg | Raan | Raan | Biryani, haleem, curry, raan roast | Position [1]; roasting [2]; slow cooking [8]; biryani, curry [5]; haleem [7] | |
| Breast | none | Seena | Curry, stew | Position [1]. The rest is ours | |
| Flank | none | Pallay | Curry, stew | Position [1]. The rest is ours | |
| Shanks | none | Pindli, Nalli | Nihari, shorba | Position [1]; cooking [6]; nihari [3]. Shorba is ours | |
| Trotters | Paya | Paya | Paya, nihari, paya shorba | [3][4] | |
| Liver | Kaleji | Kaleji | Kaleji fry, kaleji masala | Text [4]. Dishes are ours | |
| Kidney | Gurda | Gurda | Gurda fry, gurda masala | Name, masala [4]. Text is ours | |
| Brain | Bheja | Bheja | Bheja fry, bheja masala | Name, fry [4]. Text is ours | |
| Boti set | Stomach and intestines (owner) | Boti | Boti fry, boti curry | Cooking and dishes [9] | |

**Also confirm the ten cut lines on the new sheep drawing**, above all the line between shoulder and ribs: national standards differ by about one rib. Nobody has approved the drawing for the butcher.

General guidance, not shop practice: [1] [Canadian Food Inspection Agency, lamb cuts](https://inspection.canada.ca/en/food-labels/labelling/industry/meat-and-poultry-products/meat-cuts/lamb); [2] [University of Kentucky, lamb](https://afs.mgcafe.uky.edu/sheep/discovery/retail-cuts); [3] [Hyderabadi paya ki nihari](http://hyderabadicuisinerecipes.blogspot.com/2013/03/hyderabadi-paya-ki-nihari-lamb-trotters.html); [4] [Royal Desert Farm, UAE](https://royaldesertfarm.com/what-are-the-different-cuts-of-mutton-meat/) and [Nizami Farms, Islamabad](https://nizamifarms.com/blogs/guides/mutton-cuts-urdu-english); [5] [Meatigo](https://blogs.meatigo.com/?p=1236); [6] [FAO, meat cutting](https://www.fao.org/4/t0279e/T0279E05.htm); [7] [Bong Eats, haleem](https://www.bongeats.com/recipe/mutton-haleem); [8] [Meat & Livestock Australia, mutton](https://www.mla.com.au/globalassets/mla-corporate/extensions-training-and-tools/creative-commons/the-effect-of-cut-and-cooking-method-on-sheepmeat-eating-quality---cc.pdf); [9] [Licious, mutton boti fry](https://www.licious.in/blog/recipe/mutton-boti-fry-recipe) and [Pachakam, boti curry](https://www.pachakam.com/?p=8866). More: [BUTCHERS-ATLAS.md](../qa/BUTCHERS-ATLAS.md).

## Real phone check

One iPhone with Safari and one Android phone with Chrome. Use the preview below. Record device, versions, date, pass or fail for each phone. **Do not send the WhatsApp message.** The owner reported PASS for all 11 rows on both phones on 2 January 2027, for the version before #155; models and versions were not recorded. Repeat on candidate `3190aee`.

| # | Check | Pass when | iPhone | Android |
|---|---|---|---|---|
| 1 | Scroll to the end | The bottom bar hides nothing | | |
| 2 | Search "raan", then "gizzard", press Search | A match shows under the search box while you type. Search closes the keyboard and the match still shows | | |
| 3 | Add three cuts and Paya, use plus and minus | Amounts are right; kidney starts at 2; "2 sets (4 pieces each)" takes two lines | | |
| 4 | Reload the page | The basket is still there | | |
| 5 | Open the request, scroll it, type a note | It scrolls to the end; the keyboard does not cover the note | | |
| 6 | Check rates, stop at WhatsApp, go back | Same cuts, amounts and note; the basket is still there | | |
| 7 | Know your cuts: choose Kidney, then Boti set, below the details; tap View, close | The name and photo of each chosen cut come into view and stay; you return to the same place | | |
| 8 | Get directions, Instagram, Call (cancel it) | The right place opens | | |
| 9 | Turn the phone; set large text; try aeroplane mode | Readable; no old price | | |
| 10 | VoiceOver or TalkBack through 2 to 7 | Names, amounts and "selected" are spoken; focus enters each window and returns after closing | | |
| 11 | Look at Brain, Boneless chicken and Boti set: card, details, basket. Add a Boti set | Whole picture, not stretched; "Stomach and intestines" is easy to read | | |

## Google Maps

| Option | Key or billing | Effect | Advice |
|---|---|---|---|
| Directions link (now) | None | No contact with Google before a click | **Launch choice** |
| Share embed, loaded after a click | None | Needs the owner's embed HTML, `frame-src https://www.google.com` on `/`, and one privacy sentence | Best choice if a map is wanted |
| Share embed, loaded at once | None | Every visitor contacts Google | No |
| Maps Embed API | Key and a project with billing | Against the no-billing rule | No |

Sources: [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started), [share or embed](https://support.google.com/maps/answer/144361), [Embed API key](https://developers.google.com/maps/documentation/embed/get-api-key).

## Release candidate (frozen with the merge of #147)

The owner approved this freeze on 31 December. It takes effect only if every required check passes on #147 and on its merge commit. Record: [RC-PACKET-2.md](RC-PACKET-2.md), update of 31 December. It replaces `3536f99669e6f10542d6c055e90bd94d1dc09ff4`.

| | |
|---|---|
| Commit | The merge commit of #147. It qualifies only if its paths equal the table below |
| Replaces | The earlier proposals `a424fc4`, `56fdc98` and `ea66e4c`, which were never frozen |
| Security | No change to the website's dependencies, headers, `robots.txt`, live Firebase or Rules. Three packages in the isolated emulator tools are newer, because of new high-severity advisories: `tar` (30 December, #146), and `ws` and `js-yaml` (31 December, #147). CI runs the secret scan, Rules tests and SDK tests |
| Production now | `cad4cc3`, deployment `09954dd3-1976-4337-a785-c17d734c9202`, unchanged |

| Path | Git object | Against `56fdc98` | Against the frozen `3536f99` |
|---|---|---|---|
| `src` | `f7b239ae7da5e88017f6453a728822603f8f77d8` | Changed | Changed |
| `public` | `0dc253e56cf8ed81d4efd21b8dcb510f0e6273fc` | Changed: three pictures | Changed |
| `public/_headers` | `464ec91332507efa507654db5b38e601b904db73` | Same | Changed: rules for `/cuts/` added |
| `public/robots.txt` | `4ab4500d09d7ae7d98cc962835e549ce8867abd7` | Same | Same |
| `firebase` | `e2b7c51573a39d3e8009b8d155ceff79c56c0e01` | Changed: test tools only | Changed: test tools only |
| `firebase/firestore.rules` | `d1f256a58992936361906ccd9e6aeb5812fea16b` | Same | Same |
| `package.json` | `8a078bd5c883cb8fcae57804b85b34ac03af3b2b` | Same | Same |
| `package-lock.json` | `d8fcea1662c38bd618376a7730dd4d712e0915cb` | Same | Same |
| `firebase/package-lock.json` | `ec1060d37e0f3eb0a4836860fc526eae549edac4` | Changed: `tar` 8.0.4 to 8.1.12, `ws` 8.23.0 to 8.23.4, `js-yaml` 4.3.2 to 4.3.3 | Changed: the same |

- **Difference from `3536f99`:** the cut guide, the premium storefront work and the two set photographs (#141), the audit fixes (#142), the FQA fixes (#144) the owner decisions of 30 December (#146) and the correction #147.
- **Against `ea66e4c`:** only `src` and the lock file of the emulator test tools changed.
- **Rollback:** `3536f99` as the earlier candidate; `cad4cc3` (deployment `09954dd3-1976-4337-a785-c17d734c9202`) as described in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md).

## Launch order

Each step needs its own approval. Details: [PART-2-LEDGER.md](PART-2-LEDGER.md).

1. Done with the merge of #147: the new candidate is frozen.
2. **H01** look at Firebase, read only. **H02** backup, or proof that it is empty.
3. **H03** publish the Rules. **H04** first closed catalogue, only if the database is empty.
4. **H05** set the five variables and deploy, noindex kept. **H10** attach the domain.
5. **H06** owner sign-in and denied-access checks. **H07** owner enters rates and stock.
6. **H08** real phones, screen readers, `/admin` policy decision.
7. **H09** open requests. **H11** allow search engines.
