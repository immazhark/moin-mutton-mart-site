# Content checklist (owner inputs needed before launch)

Nothing below is invented; each item stays omitted or "ask the shop" until confirmed.

| Item | Needed from the owner | Where it goes | Today |
|---|---|---|---|
| Rates | Actual rate per product | Owner editor | Not set; none shown |
| Charging basis | Per kg, piece or set for every product, including how chicken is weighed | `pricingBasis` in `src/data/products.ts` | Unconfirmed (null) |
| Quantity options | Approve or change smallest / step / largest | `src/data/products.ts` defaults, then editor | Proposed |
| Cut names | Approved cut choices per product | `cuts` in `src/data/products.ts` | None (free text) |
| Photos | Name the cuts in the 21 unused photos and 5 videos | `public/images` + `photos` map | 3 products have own photos |
| Phone numbers | Which of +91 81437 30054 / 93470 55856 is correct | `SHOP_WHATSAPP`, call links, JSON-LD | Only 81437 30054 used |
| Address | Street address and exact map pin | Visit section, JSON-LD | "Mallepally, Hyderabad" only |
| Hours | Confirm 9 AM to 9 PM, 7 days | `src/lib/hours.ts` | Owner supplied |
| Delivery | Whether, where, fee, timing | Delivery wording, review sheet | "Fee and timing to be confirmed" |
| Domain | Real domain | `site` in `astro.config.mjs`, canonical, sitemap, robots, `og:image` | Placeholder; no canonical or sitemap yet |
| Admin identity | Google account(s) for the owner editor | `admins/<uid>` | None |
| Language | Preferred language(s) for the page | Copy | English only |

Do not add reviews, ratings or halal/certification claims unless the owner supplies proof to cite.
