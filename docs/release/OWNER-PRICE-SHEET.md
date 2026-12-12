# Owner price sheet (for the manual launch)

Source: rate sheet the owner sent on 8 December 2026. Nothing here is published. The owner enters each rate in the live owner console; rates are never hard-coded in the site. `docs/release/catalogue-review.json` carries the same figures for offline review only (status: review-only-not-authorized-for-upload).

Rates are integer paise. Charging basis is what the rate is per.

| Product id | Name | Owner rate | Paise | Basis | Customer shows |
|---|---|---|---|---|---|
| mutton-bone | Mutton with bone | 1,000 / kg | 100000 | kg | rate |
| boneless | Boneless mutton | 1,200 / kg | 120000 | kg | rate |
| leg | Mutton leg (Raan) | 1,100 / kg | 110000 | kg | rate |
| shoulder | Mutton shoulder (Dasti) | 1,100 / kg | 110000 | kg | rate |
| chops | Mutton chops (Chanp) | 1,000 / kg | 100000 | kg | rate |
| neck | Mutton neck (Garden) | 1,000 / kg | 100000 | kg | rate |
| loin | Mutton loin (Puth) | 1,000 / kg | 100000 | kg | rate |
| mince | Mutton mince (Keema) | 1,200 / kg (same as boneless, owner instruction) | 120000 | kg | rate |
| liver | Mutton liver (Kaleji) | 620 / kg | 62000 | kg | rate |
| liver-set | Liver set | 220 | 22000 | set | rate |
| kidney | Kidney (Gurda) | 35 per piece (70 a pair) | 3500 | piece, minimum 2 | rate |
| boti | Boti set | 220 | 22000 | set | rate |
| brain | Brain (Bheja) | 130 | 13000 | piece | rate |
| head | Head (Siri) | 220 | 22000 | piece | rate |
| paya | Trotters (Paya) | 280 | 28000 | set | rate |
| skinless | Skinless chicken | 210 per kg, changes daily (owner, 9 December) | enter each day in the console | kg | rate or Ask for rate |
| live-chicken | Live chicken | 170 per kg, changes daily (owner, 9 December) | enter each day in the console | kg, ordered by the bird | rate or Ask for rate |
| boneless-chicken | Boneless chicken | 420 per kg, changes daily (owner, 9 December) | enter each day in the console | kg | rate or Ask for rate |

Not sold or not confirmed: Desi chicken (removed), chicken liver, chicken gizzards, chicken leg pieces (no rate). Gizzards and leg pieces show only in the enquiry photo gallery.

## Open questions for the owner

1. Chicken is per kg and the owner changes the rates daily in the console (answered 9 December). Live chicken is ordered by the bird. The rate stays visible until the owner changes it or selects "Ask for rate".
2. Rates for chicken liver, gizzards and leg pieces.
3. Kidney: confirm the pair price (70) is simply two pieces at 35.

## Launch order (manual, owner-controlled)

> **Order superseded 12 December 2026.** The step order below conflicts with the canonical order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md). Use that document for sequence The order below holds only when a catalogue document already exists (Path B there). An empty database needs the seed step first (Path A).


1. Publish the updated Firestore Rules (adds the six new products, kidney and chicken rates, and the `auditExtra` document). The app must not go live before this, or saving would be refused.
2. Deploy the app.
3. In the owner console, open each product, enter the rate above, enable it, set availability, then save. The first save after this release writes the six new products and an `auditExtra` document in the same batch.
4. Check the public page shows the rates and the unit hints.
