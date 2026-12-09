# Local discovery and release checklist

Date: 28 November 2026. Phase 5. Canonical host is https://moinmuttonmart.in; no DNS change or indexing authorization is implied.

## Public facts and pending facts

| Field | State / treatment |
|---|---|
| Name, neighbourhood, city, region, country | Moin Mutton Mart; Mallepally, Hyderabad, Telangana, India. Confirmed public locality from architecture; visible and schema consistent. |
| Primary contact | +91 81437 30054; same recipient as WhatsApp request module. |
| Instagram | Owner-supplied URL in architecture; linked visibly and in sameAs. Profile ownership not independently verified. |
| Exact address, postal code, pin, GBP | Owner confirms live GBP 29 November 2026 and supplied screenshot/address and [listing](https://maps.app.goo.gl/pPSioxT4mY2cRuAN9). Beside Al Ameen Hotel, Mallepally X Road, Hyderabad (GBP form confirmed 9 December 2026; earlier site text "X Road, beside Al Ameen Hotel, Mozampura, Mallepally, New Mallepally" retired), Telangana 500001. Actual coordinates, entrance position, listing ownership and external link resolution not independently checked. |
| Opening hours and holidays | [NEEDS CLIENT INPUT] Real weekly intervals and dated exceptions, timezone Asia/Kolkata; unknown, call to confirm. Synthetic hours tests are not real business hours. |
| Delivery, pickup, charging basis, cut choices, prices, photos | [NEEDS CLIENT INPUT] Use previously supplied facts when available, confirm unresolved items. No fake details. |
| Reviews and claims | No rating, review, certification, hygiene/sourcing/halal/licence claims unless substantiated and approved. |

## Engineering and launch gate

- Typed public facts in src/data/shop.ts; one known business graph on home, linked stable IDs, canonical URLs on public home and privacy, no schema on private admin. Address and postal code now reflect the owner-supplied listing; hasMap uses the shared URL. External link resolution and schema eligibility remain unverified. No Offer schema until visible real price, currency and availability are verified.
- Static markup works without JavaScript. Readable FAQ and phone/map/social contacts below product range; no embedded map/network overhead. Use supplied logo as social preview, not fake storefront photo. Canonical social image URL targets approved domain; validate actual URL and WhatsApp/social unfurl only after launch routing. Preserve original logo file and optimized browser variants.
- robots.txt intentionally allows crawl so search bots can read noindex; all preview HTML and static response headers remain noindex,nofollow. robots.txt is not access control. Admin auth remains enforced by Rules. Sitemap XML is a staged canonical candidate, home only, no admin/preview URLs, no fabricated lastmod; not advertised or submitted. Privacy remains noindex under current policy. Future release must isolate production metadata and HTTP headers from all preview builds and keep admin noindex/no-store. Do not simply remove wildcard noindex on every deployment.
- Once authorized: verify owner GBP and exact NAP, category/service choices, hours and special hours, photos, real review link, WhatsApp Business catalogue and approved delivery facts; match all site/social/local profile fields. Real review requests may be honest and ungated, never incentivized or fabricated. No external account changes performed.
- Validate schema with Schema Markup Validator and Google Rich Results Test on approved public content; distinguish parse/shape CI from external eligibility. Confirm canonical host/redirects and 200/404, noindex on previews/admin, correct robots/sitemap on only approved canonical production, actual headers, then Search Console and Bing ownership/sitemap; IndexNow only after verified launch and approved keys. No hreflang until approved languages and native review. No ranking promise.
- Crawler policy: wildcard allow preserves prior implicit behavior. Search/assistant retrieval and training controls are distinct. Owner's training-crawler choice remains open; do not silently set a different policy. Before launch, recheck current official token names and document explicit decisions for search, user-requested retrieval and training (Googlebot/Bingbot, OAI-SearchBot/ChatGPT-User/GPTBot, Claude-SearchBot/Claude-User/ClaudeBot, PerplexityBot, Google-Extended, CCBot as applicable). No blanket block preventing noindex from being seen. No llms.txt experiment: optional and unproven, not needed for Google AI visibility. Reconsider only if a real use case arises.
- Publish only when existing Part E evidence and owner launch approval are satisfied. No GBP verification, external submissions, production write, domain cutover, actual WhatsApp send or paid service during Phase 5.

## Research

Current official sources reviewed 28 November 2026:
- Google LocalBusiness: https://developers.google.com/search/docs/appearance/structured-data/local-business
- Canonicals: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Noindex: https://developers.google.com/search/docs/crawling-indexing/block-indexing
- Sitemap: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- AI features and website: https://developers.google.com/search/docs/appearance/ai-features ; https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- GBP representation: https://support.google.com/business/answer/3038177 ; verification https://support.google.com/business/answer/7107242 ; special hours https://support.google.com/business/answer/6303076
- Google crawler tokens: https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers
- OpenAI crawler settings: https://developers.openai.com/api/docs/bots

Evidence: see docs/HANDOFF.md and docs/qa/DESIGN-IMPLEMENTATION.md. Existing noindex deliberately prevents search launch; ordinary crawlability, visible facts and metadata are foundations only, not current ranking or indexing.


## 30 November 2026 — approved trust messaging and search intent

Project owner direction renews original owner-flyer wording: Fresh, Halal, Hygienic, Farm Fresh Daily, Free Home Delivery and Bulk Orders (functions/events). These are business-supplied claims, not independently audited certification or food-safety findings. Public UI now uses a generic Arabic/English halal wordmark, not an accredited certification mark; no “certified”, FSSAI mark, licence number, guaranteed safety, delivery time or unrestricted delivery promise. Fast, safe and reliable is expressed as a service aim. Free delivery explicitly requires confirmation of area and minimum order; these conditions remain unknown. Farm/sourcing evidence and hygiene procedures should be documented before production sign-off. No new terms inferred from competitors.

Search intent research (qualitative, no keyword-volume figures): halal meat shop / halal mutton / halal chicken near me; fresh mutton shop in Mallepally; fresh chicken and boneless mutton in Hyderabad; hygienic fresh cuts; paya, boti, liver and desi chicken; home delivery / free home delivery eligibility; bulk meat for weddings, functions and events; today’s mutton and chicken rate. Use factual visible HTML, clear FAQs, consistent title/description/OG and Store description, address and approved map. No keyword stuffing, false product offers, reviews, fake service areas, meta-keyword tag or invented ranking guarantee. Existing noindex, canonical and launch gates remain. No external profile updates or submission.

Research: https://hydmeathub.com/ ; https://marrowfresh.com/faq ; https://www.godavaricuts.com/ ; https://halalcut.in/ ; https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ; https://developers.google.com/search/docs/appearance/structured-data/local-business ; https://fssai.gov.in/food-law/regulations/amendments/advertising-claims . Competitor examples establish relevant themes, not Moin's delivery promises or search volumes.

Local catalogue search now supports kaleji, gurda, bheja, trotters, desi murgi, country chicken and bone-in mutton as synonyms for existing product IDs. A visible FAQ explains organ-cut vocabulary. No additional stock, preparation, origin or certification claim. References: https://hydmeathub.com/collections/mutton and https://zimme.in/halal-meat-home-delivery-in-hyderabad-fresh-hygienic-trusted-meat-at-your-doorstep/ .


## 1 December 2026 — owner-provided rate board (photo dated 30 November)

The photographed shop sign supplied by the project owner has been read visually; this is a dated business-data input, not a live catalogue, a stock confirmation or permission to seed production. Store the original photo outside public Git. Preserve all 13 product IDs. Values below are rupees; Firestore uses integer paise. Do not publish fixture values or assume stock.

| ID | Rate INR | Board charging basis | Reconciliation |
|---|---:|---|---|
| mutton-bone | 1000 | kg | weight request; confirm step/max |
| boneless | 1200 | kg | weight request; confirm step/max |
| leg | 1100 | kg | current request unit piece; confirm whether request by grams or whole leg, no per-piece estimate |
| liver | 620 | kg | weight request; confirm step/max |
| liver-set | 220 | set | set contents not supplied |
| kidney | 350 | 12 pieces | current unit piece; confirm whether sold only in packs of 12 or individual pieces also; no per-piece rounding or invented rates |
| boti | 220 | set | set contents not supplied |
| brain | 130 | rupees, unit not printed | confirm per piece |
| head | 220 | rupees, unit not printed | confirm per piece |
| paya | 280 | 4 pieces | existing 4-piece set |
| live-chicken | unknown | kg | current request unit piece; confirm live/cleaned weight and request preference |
| skinless | unknown | kg | confirm chargeable weight basis |
| desi | unknown | kg | current request unit piece; confirm live/cleaned weight and request preference |

Both printed contacts match existing shop handover; free home delivery and functions order supply are printed, but area/minimum/timing not specified. Unknown chicken rates should remain null/ask-rate. Existing global publication gate requires approved metadata for all products; test a compatible per-product publication lock if owner chooses to launch with unresolved chicken charging details. No rate changes to src/data/products.ts or production data in this documentation-only checkpoint. Confirm remaining owner inputs, revise quantity metadata and stored draft compatibility, test integer-paise calculations, explicit unknown/ask state, stock units, owner editor and rules, then seed exact approved values via authorized trusted-console operation. Do not store current rates in static SEO Offer or customer source bundle.


## 1 December 2026 — further owner confirmations (supersede unresolved entries above)

- Leg: ₹1,100/kg, never ₹1,100 per whole leg. Request weight metadata must be reconciled before enabling estimates; do not convert old piece drafts to grams silently.
- Kidney: minimum two pieces; more subject to availability, no commercial maximum specified. Board ₹350/12 pieces does not confirm a pair rate or proportional charging, nor whether odd quantities are permitted. Keep price unconfirmed for arbitrary selections until a charging rule is supplied; implement a bounded technical request limit with bulk contact fallback, not an invented stock ceiling.
- Brain ₹130/piece and boti ₹220/set confirmed. Head ₹220 charging basis still unconfirmed. Other board rates unchanged.
- Chicken: all three daily prices intentionally ask-rate for now, not missing owner input or a reason to block launch. Weight calculation basis remains unconfirmed; never manufacture estimates. A targeted explicit ask-only publication path for unresolved basis must preserve backend validation, reject a priced offer and pass tests before activation.
- Regular opening hours 9 AM–9 PM daily (Asia/Kolkata); no holiday exceptions supplied. Free delivery approximately 4–5 km; farther addresses may be arranged via Rapido, with any charges and timing confirmed directly. No minimum order or exact boundary supplied. No implied Rapido integration or automatic booking.
- User requires premium app-like mobile-first refinement to continue alongside launch readiness. No compromise on approved B+C, accessibility, performance, security, real rendered evidence or existing production gates. Prepare a tested immutable release candidate and staged production runbook; promotion, DNS, live Firebase Rules/data, indexing and public launch remain explicit approval gates. No production changes authorized by preparation alone.


## 1 December 2026 — owner clarification during implementation

- Leg requests: weight in 500 g steps, charged at ₹1,100/kg. Frozen old piece-based customer drafts must be discarded, never numerically converted to grams.
- Kidneys: minimum two; any higher whole-number request subject to availability. No commercial maximum supplied. The existing 20-piece request cap is removed in favour of the shared scale of numeric safety limits; no stock promise. Kidney charging/rate remains unconfirmed; do not derive a pair or per-piece price from ₹350/12.
- Head: ₹220 per whole head confirmed. Brain ₹130/piece, boti ₹220/set and other explicitly recorded board bases remain confirmed.
- Before any separately authorized live unit migration, review/reset existing leg stock in the trusted catalogue; old piece counts must not be treated as grams. No production Rules/data or owner-account action performed here. Owner backups and pending saves now need recorded request units; legacy unit-bearing stock under changed metadata is refused for review.
