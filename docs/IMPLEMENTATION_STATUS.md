# Implementation status

25 November 2026 — B + C direction approved by user.

Completed in implementation branch:
- Original logo retained; original static demo archived outside deployed assets.
- Astro/React/TypeScript scaffold, pinned dependencies, lockfile and build scripts.
- Charcoal/gold header, clean white catalogue, maroon category controls, green add/review/WhatsApp actions.
- All 13 range entries, weight/count/set steppers, item removal and empty state.
- Native modal review with optional item preferences, order note, fulfilment preference, copy/call alternatives and encoded WhatsApp compose link.
- Bounded 24-hour selection persistence; no notes, contact details, addresses or prices saved.
- Integer-paise estimate helper, unknown-price handling, unit/increment/bounds checks; no prices enabled in UI.
- Preview noindex, privacy notice, honest unavailable owner-management page.

Verification: 11 unit tests pass; Astro check and static build pass. Browser journeys written for 320/360/390/430/1280px but NOT verified: system Chromium target is missing; replacement browser download fails with HTTP 403. Astro dev/preview process exits unexpectedly in this runtime; built files can be served using Python. No claim of completed visual/accessibility/performance acceptance.

Next: run mobile/browser tests in a working browser environment; complete strict catalogue schema; Firebase emulator rules, transactional audited saves and secure owner editor. Global price-display mode must be included in the validated/audited backend contract; it is not implemented by hiding price fields in the UI alone.

Pending owner inputs: approved real photos, actual rates, exact selling/charging units and quantity bounds, chicken weight basis, hours, delivery terms, exact map pin, owner admin identity and preferred language.

No Firebase service provisioned, no live database writes, no deployment, no DNS changes, no billing enabled. Product images are explicitly marked placeholders; all rates and availability need shop confirmation. Current quantity steps are proposed enquiry preferences, requiring owner approval before launch.

## 25 November 2026 — premium redesign, slice 1 (branch feat/premium-counter-redesign)

Implemented and unit-tested: compact brand/location header; "Choose your cuts" with search and category chips; 2-column product grid with illustrative "Photo to come" tiles; immediate steppers; single bottom basket bar; review sheet (Back/Escape/focus/scroll-lock) with per-line cut input, pickup/delivery/not-sure, collapsed note, copy and call fallbacks; Lucide SVG icons; new WhatsApp message contract with sanitised customer text and a link-length guard; basket retention is now a fixed 24 h from the first item (no sliding expiry). 18 unit tests, astro check and build pass. Visually inspected at 390 x 844 in an emulated desktop browser only (first product row is inside the first viewport).

Not done / fixture-only: owner editor, Firebase rules/audit/conflict handling, quantity-option and manual-stock model, real photos, approved cut chips (none supplied, so `cuts` is empty), Manrope font (system sans for now), official WhatsApp brand asset (Lucide message icon used), PWA manifest, SEO facts. Playwright e2e spec rewritten but not run (its config uses port 4321, which was occupied locally). 320/360/430, 200% text, screen reader and physical devices unverified.

## 26 November 2026 — catalogue contract and Firestore rules (branch feat/premium-counter-redesign)

Added: strict catalogue schema (`src/lib/catalogue/schema.ts`), generated `firestore.rules` (`npm run rules:gen`, drift-checked with `--check`), `firebase.json`, and 35 Firestore-emulator rules tests (`npm run test:rules`, needs Java 17+; the emulator is local, no Firebase project is provisioned).
Rules enforce: public single-document read, no listing; writes only by active `admins/{uid}` members; atomic batch of catalogue update (revision + 1, server time) + immutable audit snapshot; field/bounds validation against the trusted product list; per-offer price/availability timestamps that move only when the value does.
Known limit: Rules allow ~1000 expressions per rule evaluation, so offer validation is split across the catalogue update and the audit create. One save may reprice all 13 offers and change availability on 7 (tested); heavier edits must be split into two saves. Re-test after adding products.
Not done: owner editor UI, client save code, admin provisioning, real Firebase project, production deploy. Production rules behaviour is not verified beyond the emulator.

## 26 November 2026 — owner-supplied facts and media
Owner: Mohammed Moin Qureshi. WhatsApp/call: +91 81437 30054. Open all 7 days, 9 AM to 9 PM (shown in the "Visit the shop" section).
Photos from the owner's media folder, optimised to WebP in `public/images`: shopfront, plus product photos for Boneless mutton, Mutton leg piece and Liver only (the only cuts unmistakable from the photos). Other products keep the "Photo to come" tile. 21 further photos (carcass, ribs, loin, shoulder cuts, signage) and 5 videos are unused pending the owner naming the cuts. Signage in the photos shows a second number (9347055856) and a street address; neither is used until the owner confirms them. Visually checked at 390 px only.

## 26 November 2026 — premium visual pass
Dark kohl/gold identity taken from the shop's logo over warm stone; Instrument Serif (display) + Manrope (body), self-hosted via fontsource (no CDN). New hero with live open/closed status from the owner's hours (`src/lib/hours.ts`, tested), sticky search + underline category tabs, photo-led cards (gold-framed tile where no photo yet), pill actions, floating basket bar, restyled review sheet, dark visit/footer. Pine green kept only for the WhatsApp send button. Viewed at 390 px only; the Playwright e2e spec was not re-run after the redesign; 320/430/desktop, 200% text and contrast audit still outstanding.

## 26 November 2026 — verification and hero photography
`npm run build && npm run test:e2e`: 15 Playwright tests pass in Chromium (request journey with no horizontal overflow at 320/360/390/430/1280 px; axe WCAG 2.0/2.1 A+AA on home, privacy and owner pages at 320/390/1280 px, plus the open review sheet). Fixed one real finding (brand link's accessible name did not contain its visible text). E2E uses a dependency-free static server (`scripts/serve.mjs`, port 4377). Hero now uses one of the owner's own photographs (decorative). Not covered: Firefox/WebKit, physical devices, screen-reader walkthrough, 200% text zoom, performance budget.

## 26 November 2026 — design critique pass (Impeccable)
Removed template tells: the status pill above the headline (now a quiet line under the actions), per-item "Ask for today's rate" repetition (one note remains), identical card grid with stock icons, and all-pill controls. The range is now a hairline-ruled rate-card list (photo or serif monogram, name, unit, one action), which shows about twice as many items per screen on a phone. Squarer 10 px controls, hairline search, themed selection/caret/scrollbar, 1.5 px icon stroke, one hero reveal. The Impeccable detector reports no findings on `src`. PRODUCT.md/DESIGN.md not yet written (Impeccable `init` would capture them). Monograms are placeholders until owner photos arrive.

## 26 November 2026 — temporary placeholder imagery
Every product without its own photo now has a stand-in: gold line illustrations (kidney, brain, head, paya, chicken) in `public/images/placeholders`, and approximate owner photos tagged "Sample" for Mutton with bone, Boti set and Liver set. Defined in the `samples` map in `src/data/products.ts`; adding a real photo to `photos` overrides the stand-in automatically. All stand-ins are temporary until the owner supplies each cut's photograph.

## 26 November 2026 — hardening and performance
Build-time hash-based CSP (Astro `security.csp`, meta tag) plus Firebase Hosting headers in `firebase.json` (nosniff, frame denial, referrer/permissions policy, HSTS, immutable asset caching); the e2e server applies the same headers and a test fails on any CSP violation, console error or 404 (it already caught a font blocked by the CSP: fixed with `font-src 'self' data:`). Favicon, apple-touch icon, web manifest and a 404 page added; header logo is now a 4 KB WebP; shop photo lazy-loaded at 480 px. Measured in Chromium on emulated slow 4G + 4x CPU at 390 px: FCP 0.8 s, LCP 1.4 s, CLS about 0, about 0.5 MB transferred. Lighthouse itself was not run (installing it was declined by the environment). `public/og.jpg` is ready, but no og:image tag is set until the real domain is confirmed (`site` in `astro.config.mjs` is an unconfirmed placeholder). Add Firebase endpoints to the CSP `connect-src` when the owner editor ships.
