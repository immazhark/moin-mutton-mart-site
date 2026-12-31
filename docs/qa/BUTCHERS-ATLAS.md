# Know your cuts: the interactive cut guide (29 December 2026)

Merged to `main` as `1e4cc13` (#141), preview only. Butcher's checklist: [../release/LAUNCH-READINESS-2026-12-29.md](../release/LAUNCH-READINESS-2026-12-29.md). It replaces the seven-zone "Browse by cut" drawing. It is **not** part of the release candidate `3536f99`. Production, DNS, Firebase, indexing and billing are unchanged.

## What it is

- **Home page:** an original sheep drawing with ten regions, ten numbered buttons, five speciality cuts, a dish selector and one information panel.
- **`/cuts/`:** the same content as a static page without scripts. The home page loads its guide from this page, so each fact has one source: `src/data/cuts.ts`.
- **Products:** "View" opens the existing product detail. The guide has no price, stock, basket or product model of its own.

## Research

The owner confirmed on 30 December 2026 that the mutton is **sheep, not goat**. The first version of the guide used goat sources; they are in this file at `56fdc98`. These are the sheep sources that replace them.

| Source | Used for |
|---|---|
| [Canadian Food Inspection Agency, lamb cuts](https://inspection.canada.ca/en/food-labels/labelling/industry/meat-and-poultry-products/meat-cuts/lamb) | Names and positions of neck, shoulder, rack, loin, leg, breast, flank and shank. 13 ribs; the feet come off at the knee and the hock. Sheep meat that is not lamb is called mutton |
| [University of Kentucky, wholesale cuts](https://afs.mgcafe.uky.edu/sheep/discovery/wholesale-cuts) and [retail cuts](https://afs.mgcafe.uky.edu/sheep/discovery/retail-cuts) | Cooking methods for shoulder, rack, loin and leg. The loin starts behind the last rib |
| [FAO, meat cutting](https://www.fao.org/4/t0279e/T0279E05.htm) | Lamb: flank, breast and foreleg come off first, then shoulder, ribs, loin and legs. Neck is braised or stewed, shanks are braised or simmered |
| [Meat & Livestock Australia, sheepmeat eating quality](https://www.mla.com.au/globalassets/mla-corporate/extensions-training-and-tools/creative-commons/the-effect-of-cut-and-cooking-method-on-sheepmeat-eating-quality---cc.pdf) | Mutton, not lamb: the loin grills well, roasted leg muscles were unsatisfactory, hard-working muscles need slow, moist cooking |
| [Wikibooks, Lamb and mutton](https://en.wikibooks.org/wiki/Cookbook:Lamb) | The loin is tender and lean; the shank is tough and usually braised |
| [Kansas State, lamb processing](https://bookstore.ksre.ksu.edu/download/lamb-processing-options-for-consumers_MF3397) | The same main cuts |
| [Sheep 101](https://sheep101.info/sheepandgoats.html) | How a sheep looks different from a goat: wool, and a tail that hangs down |
| [Asian Age, Telangana dishes](https://www.asianage.com/dining/telangana-s-fiery-delights-815), [Licious, mutton boti fry](https://www.licious.in/blog/recipe/mutton-boti-fry-recipe), [Pachakam](https://www.pachakam.com/?p=8866) | Boti as intestines and stomach; cleaned, pressure-cooked, then fried; boti curry |
| [Sanjeev Kapoor, Hyderabadi dum gosht biryani](https://www.sanjeevkapoor.com/Recipe/hyderabadi-dum-gosht-biryani-8898076) | Bone-in mutton for dum biryani. No cut is named |
| [Hyderabadi paya ki nihari](http://hyderabadicuisinerecipes.blogspot.com/2013/03/hyderabadi-paya-ki-nihari-lamb-trotters.html) | Trotters, head bones and shanks in nihari |
| [Wikipedia, Hyderabadi haleem](https://en.wikipedia.org/wiki/Hyderabadi_haleem) | Slow cooking to a paste. No cut is named |

Not available: the Canadian cut pictures return an error, so only the written definitions were read. The text of the USDA cut standard could not be extracted.

**Our drawing against these sources.** Same order and position: neck, shoulder, rack and ribs, loin, leg, breast below the shoulder and ribs, flank below the loin. Three points are ours. The hind shank is part of "Shanks", not of the leg. The head and the trotters are named. The line between shoulder and ribs is a middle value: national standards differ by about one rib.

**Text changed for sheep.** Hind leg: slow cooking and pressure cooking now come before roasting. Boti set: stomach and intestines only, with a cooking method and dish ideas. The other texts agree with the sheep sources and did not change.

**Our inference, not a sourced statement:** the cuts suggested for haleem, kebabs, stew and mutton curry; neck for nihari; the dish names for head, kidney and brain; breast and flank as a curry cut; the character and cooking of head, liver, kidney and brain; slow cooking for breast and flank.

The page now calls these "Dish ideas" and "Our suggestions, not fixed rules."

## What is proven and what is not

| ID | Artwork and interface | Supported by a source | Open: butcher or owner |
|---|---|---|---|
| AT-01 Sheep anatomy and region map | Complete: original artwork, ten regions | Order and position of eight regions (Canada, FAO, Kentucky) | The shop's own cut lines. The map is **not** validated by a butcher |
| AT-02 English and local names | Complete | English region names | Names for breast, flank and shanks. The owner confirmed Gardan |
| AT-03 Education and cooking | Complete | Neck, shoulder, ribs, loin, leg and shanks; trotters and shanks in nihari and paya; boti | Head, liver, kidney, brain, breast and flank text; every other dish idea |
| AT-04 Hover, click, pinned cut | Complete in three engines | not applicable | none |
| AT-05 Touch, keyboard, no scripts | Complete in three engines (tap is emulated) | not applicable | Real phones and screen readers |
| AT-06 Product links | Complete: every link opens an existing product; no second price, stock or basket | not applicable | That each region is the product the shop sells, for example Chanp for rack and ribs |
| AT-07 Dish selector | Complete | Only some nihari and paya matches | The other dish matches |
| AT-08 Provenance, speed, widths | Complete | not applicable | none |

"Complete" covers the drawing and the interface. It does not mean that a butcher has confirmed the content.

## Region map

| No. | Region | Local name | Product |
|---|---|---|---|
| 1 | Head | Siri | `head` |
| 2 | Neck | Gardan | `neck` |
| 3 | Shoulder | Dasti | `shoulder` |
| 4 | Rack and ribs | Chanp | `chops` |
| 5 | Loin | Puth | `loin` |
| 6 | Hind leg | Raan | `leg` |
| 7 | Breast | none approved | learning only |
| 8 | Flank | none approved | learning only |
| 9 | Shanks | none approved | learning only |
| 10 | Trotters | Paya (product name) | `paya` |

Speciality cuts, not on the drawing: liver (Kaleji), liver set, kidney (Gurda), brain (Bheja), boti set. Gurda and Bheja are in the shop's own FAQ; Siri comes from the owner's directive and the existing search terms. Boneless mutton and mince are not regions; they appear only as dish suggestions.

## Design

Three treatments of the same original drawing were rendered: gold outline on obsidian, ivory silhouette on obsidian, and an ivory chart with oxblood lines. The ivory silhouette was chosen: its regions separate best at phone size (divider contrast 14.3:1), and oxblood is clear as the selected colour. The four reference images were used for principles only; nothing was traced.

- Hover previews a cut. A click, tap or key press pins it. Leaving the drawing returns to the pinned cut.
- The panel reserves the height of the longest cut, so the page does not move.
- On phones the drawing shows numbers and the panel follows the ten buttons.
- The drawing is one labelled image for assistive technology. The buttons beside it give the same access by keyboard and touch.
- Marks that do not depend on colour: a thick outline for the pinned button, and a star for a suggested cut.

**Sheep drawing, 30 December.** The same ivory treatment, layout and controls; only the animal changed. It has a fleece with a scalloped edge, a bare face and bare legs, ears to the side and a tail that hangs down. It has no horns and no beard. It is original artwork: nothing was traced. [Before and after](butchers-atlas/sheep-before-after.webp).

## Checks

These are the results for `4ae6e0e`, with the first drawing. Later changes: [PREMIUM-EXPERIENCE-2026-12-29.md](PREMIUM-EXPERIENCE-2026-12-29.md). Results for the sheep drawing: [LAUNCH-READINESS-2026-12-29.md](../release/LAUNCH-READINESS-2026-12-29.md).

| Check | Result |
|---|---|
| Unit tests | 189/189, including `tests/cuts.test.ts` (product links, local names, dish mapping, no price or stock wording) |
| Chromium, local | Full suite 192/192. After a final 2 px button change: atlas, keyboard sweep and payload tests 36/36 |
| Firefox and WebKit, local | Atlas and smoke tests: WebKit 16/16; Firefox 15/16, where one button measured 43.99998 px. Buttons enlarged from 44 to 46 px, then the six size tests passed in both. An earlier Firefox run timed out while the full Chromium suite was running; it did not recur alone |
| axe-core 4.14.1, home section and `/cuts/`, 390 and 1280 px | 0 violations. axe could not judge the names on the drawing; calculated contrast is 5.3:1 or more |
| Widths 320 to 1280 px | No overflow; every control at least 44 px; drawing keeps its proportions |
| Home HTML | 62,452 of 64,000 B (before: 62,588) |
| Home CSS with the guide loaded | 57,468 of 58,700 B (before: 58,101). No limit changed |
| `/cuts/` | HTML 16,344 B; CSS 7,977 of 12,000 B; no script |
| Reserved height | First CI run: 102 px short at 390 px against a limit of 100. The reserved height was corrected; the limit was not changed |
| Loading | The guide loads after the load event and only within one screen of the section |
| Real iPhone, real Android, VoiceOver, TalkBack | **UNVERIFIED** |

Pictures: [directions](butchers-atlas/directions.webp), [desktop](butchers-atlas/desktop-1280.webp), [phone](butchers-atlas/mobile-390.webp), [hover and dish](butchers-atlas/desktop-hover-and-dish.webp), [static page](butchers-atlas/cuts-page.webp), [final version at three widths](butchers-atlas/final-widths.webp).

## Owner decisions

1. The butcher confirms the ten regions and their cut lines.
2. The butcher confirms the text and dish ideas listed above as our inference.
3. Local names for breast, flank and shanks, if wanted. Candidates such as Seena and Nalli are not shown.
4. Closed on 30 December. The boti set is stomach and intestines only. The liver set is liver, heart, lungs and spleen. Its approved photograph clearly shows liver and lungs only, so the card, the details, the request and the WhatsApp text name all four parts.
