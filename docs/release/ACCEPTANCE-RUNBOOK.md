# Release acceptance and controlled rollback — review only

This is an execution worksheet, not permission to deploy, write data, change DNS or activate indexing. Every external action requires its existing separate approval. Record evidence privately where it contains real owner identities, live data, configuration values or account screenshots; never put those in this public repository.

## 1. Immutable candidate record

Record the full development commit SHA, Git tree SHA, exact Rules blob SHA, package/lock blob SHAs, applicable workflow URLs/conclusions, preview URL and deployment ID, and the previous compatible app/Rules pair. Reconcile again after any change. Documentation-only changes may inherit unchanged runtime evidence only after exact blob comparison and applicable checks. Record the isolated mobile LCP and all existing strict budgets from QUALITY-RUNBOOK and BINDING-INTERPRETATION; preserve failures, not just a passing sample. No production readiness claim from lab-only data.

## 2. Read-only external preflight

| Check | Evidence required | Stop if |
|---|---|---|
| Cloudflare Pages | Existing production branch/deployment SHA, preview isolation, custom domains, exact environment variable names, DNS and mail record inventory, certificate, free plan, rollback deployment | Unexpected branch/project, missing backup, paid feature required |
| Firebase | Exact project/web app and host binding, Google provider, exact authorized domains, active owner membership via trusted console, deployed Rules revision, current catalogue/campaign revisions, Spark/no linked billing | Unknown project, unauthorized membership, unsupported Rules/data or incompatible units |
| Live data | Private read-only inventory of current document schema, offer IDs, rates/stock units, revision/audit state; approved current rates/stock from owner | Kidney charging unresolved, old leg stock in pieces not reviewed, missing required decisions |
| Content | Approved NAP, shop hours, delivery scope, genuine photos and business claims; approved privacy/terms | Unsubstantiated claim or misleading price/availability |
| Release | Explicit approval of exact candidate, separately approved operations, verified rollback pair and named operator | Any approval or essential verification missing |

Never copy values or private UID into the public evidence log. The five PUBLIC_FIREBASE_* names and environment separation are described in CATALOGUE-PREFLIGHT.md. The public Web SDK configuration is not an authorization boundary.

## 3. Physical acceptance worksheet (all pending until observed)

Use an approved isolated preview and synthetic data for write tests; never point a preview at production. Use actual Android and iPhone browsers, record OS/browser/version, viewport, network and exact tested SHA. Real owner login trial needs an approved environment and real owner participation. No actual WhatsApp send.

| Journey | Pass criteria |
|---|---|
| Android Chrome and iPhone Safari storefront | At 320–430 CSS px and larger text, content and dock do not cover controls; categories/search, detail sheet and return focus work; no clipped quantity labels |
| TalkBack / VoiceOver | Meaningful headings, labels, selected states, modal focus, stock/price announcements, error and recovery announcements; no trap |
| Basket/checkout | All confirmed weights/counts, duplicate prevention, edit/remove, unknown rate, availability change, retry and unpriced fallback; no false totals or stock reservation |
| WhatsApp compose | Correct shop destination and structured Roman Hinglish request, copy/call fallback; returning preserves allowed draft, no send or accepted-order claim |
| Slow network/offline | Truthful fallback, no stale priced confirmation; known sold-out item remains blocked; no offline queued owner writes |
| Owner device | Actual authorized Google login, unauthorized/revoked account denied, edit and save synthetic values, conflict, interrupted save and recovery, explicit signout |
| Performance | Record measured low-end Android/mobile-data behaviour and actual transfer; lab gate remains unchanged; field INP/CWV reported only when real field data exists |

Record pass/fail/unverified per journey, reproduction steps, relevant screenshots with sensitive information redacted, and remediation link. Do not pass an actual-device row from Playwright alone.

## 4. Authorized cutover sequence (not executed here)

> **Order superseded 12 December 2026.** The step order below conflicts with the canonical order in [LAUNCH-SEQUENCE.md](LAUNCH-SEQUENCE.md). Use that document for sequence and keep this one for detail. In particular (15 December 2026): the custom domain and HTTPS in step 5 below come **before** the owner trial in step 4, because the production build connects only on `https://moinmuttonmart.in`. Noindex stays and requests stay closed until their own later steps.


1. Freeze the approved candidate and capture previous app deployment, effective headers, deployed Rules source, verified private backup of catalogue/campaign state and revision/audit context. Confirm free-tier quota and rollback compatibility. A static deployment rollback alone cannot reverse Rules or data.
2. Agree on exact migration plan with owner/admin. Inspect existing data before any write; if a live system is taking requests, arrange a separately approved maintenance/hold strategy rather than assuming it is safe to overwrite. Review legacy leg stock unit conversion or reset explicitly; never reinterpret old pieces as grams. Preserve existing document revisions, audit history and owner memberships. Offline catalogue-review.json is not an import or seed payload.
3. Rehearse compatible Rules/data ordering on disposable demo/emulator with synthetic data: validate all 13 IDs, active membership, deny tests, transaction/audit, unknown-price and old-unit handling, failure/rollback. For an existing live catalogue, choose a reviewed migration with compatible intermediate states; do not replace it from a fixture. Bootstrap only if the verified document truly does not exist and explicit authorization covers it. Do not fabricate timestamps or operation IDs.
4. Under separate authorization only, apply the approved migration/Rules and exact environment settings, confirm reads/permissions and approved owner trial, then promote the reviewed application to the designated production target. Do not expose unintended previews to production. If current deployment/data/Rules are incompatible or uncertain, stop before mutation.
5. Under separate DNS authorization, preserve existing mail and other records, verify zone/custom domain/HTTPS, canonical redirect and actual edge headers. Keep noindex until a distinct indexing approval; validate production-only header and HTML change against preview/admin noindex and no-store. Do not change every preview's robots policy.
6. After each approved step perform read-only smoke checks and record evidence. No unsolicited messages or synthetic production writes. Any real owner save test requires explicit, reviewed values and operation approval. Confirm actual WhatsApp destination with compose only.

## 5. Stop/rollback procedure

Stop on authentication failure, permission regression, inconsistent catalogue revision/audit, incompatible units, unintended publication, incorrect environment, missing required headers, broken customer flow, unexpected quota/billing or unresolved data integrity. Do not retry an uncertain write with a new operation ID. Verify the prior operation and current server state before any subsequent mutation.

Under separate authorization, use the verified compatible previous app/Rules pair, not an arbitrary old SHA. Determine whether data changed since the backup; a rollback that would delete an audit or overwrite a newer revision is not acceptable. Prefer a compatible forward repair or reviewed audited correction when data changed; do not blindly restore backup or downgrade Rules. If DNS was changed, restore only approved affected records from the captured inventory, preserving unrelated mail. Confirm HTTPS, actual headers, indexing state, request fallback, membership and audit integrity after rollback. Document incident, actual outcome and next authorization; leave live requests in their last explicitly approved safe state.

## 6. Ongoing free-tier operations

Owner reviews current rates and stock and confirms actual availability before accepting requests. Developer checks usage/quotas, security advisories and failed saves; no automatic upgrade or paid billing. Public document reads are not confidential or guaranteed unlimited. Quota exhaustion must degrade to safe static contact/unpriced enquiry, not silently enable spending. After explicit indexing approval, verify canonical search metadata and external validators, then Search Console/Bing and GBP consistency. No ranking or field CWV promise.


## 7. Indexing-only release review — not authorized for activation

The review fixture [indexing-headers-review.txt](indexing-headers-review.txt) is outside public/ and dist. Never copy it into a build automatically. Cloudflare Pages documents absolute URL rules, inherited headers and explicit header removal via `! Header-Name` in its [header configuration](https://developers.cloudflare.com/pages/configuration/headers/#detach-a-header); it also documents preview noindex in [preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/#x-robots-tag-noindex-on-preview-deployments). Checked 2 December 2026. Keep the existing wildcard noindex rule: it protects any unexpected hostname and routes. This is an offline model, not proof of live Cloudflare behavior.

Only following separate indexing approval, review a dedicated production-only artifact with the two exact canonical-host exceptions appended after the existing header rules, the homepage meta changed from noindex,nofollow to index,follow, and all other metadata/security/cache directives unchanged. Do not deploy the indexing artifact to preview. Even if an alternate host somehow serves its HTML, the inherited noindex response must still protect it; verify this on the actual edge. Pages host/path matching ignores protocol and port, so verify HTTPS redirects and the apex custom domain independently. The `/index.html` alias must redirect to the canonical root or retain noindex; admin, privacy, unknown routes and all non-apex hosts retain noindex. Never detach noindex by path alone or from every canonical-host route. Admin no-store, CSP and all other current headers remain intact. Leave sitemap advertisement and submission to separate launch steps; no automatic changes to robots.txt, GBP, Search Console or Bing.

Run `npm test -- tests/indexing-release-plan.test.ts` plus normal build/browser gates. The test checks exact review scope and unchanged source defaults, not the provider's live matcher. Before activation capture current edge responses; after specifically authorized publication confirm canonical homepage HTML and effective HTTP indexing directives, redirects, preview/main pages.dev noindex, 404 status, sitemap, privacy/admin noindex/no-store and security headers. If any check fails, restore the prior approved noindex artifact under authorized rollback; do not loosen the wildcard. No search ranking or recrawl guarantee.
