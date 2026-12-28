# Offline catalogue review and production configuration preflight

Status: review-only; no authority to upload, publish, open requests or promote.
Source: dated rate board (30 November 2026) and subsequent owner clarifications in ../LOCAL-DISCOVERY.md. The companion JSON is a normalized **offline test/review representation**, not an import file or Firestore wire payload. Keep it outside src/ and public/. Do not expose it via a static route or bundle.

> **Superseded in part, 28 December 2026.** The catalogue has 18 products, not 13. Kidney is confirmed at a per-piece basis, so there is no kidney lock, and `tests/offline-catalogue-review.test.ts` expects no publication blockers. The dated rates below remain history only.

## Data gate

- Verify the exact final code SHA, metadata, rules and every rate against the owner record. The nine numeric rates are dated, not freshly verified. Kidney is null pending a valid charging basis; the board's ₹350/12 does not establish a pair or per-piece price. Three chicken products are intentionally null/ask, never numeric.
- All offers are disabled, availability ask, stock null, price visibility ask, acceptingRequests false, showPrices false. This is a conservative review state, not a proposed public closure or stock assertion. Timestamps zero and operation ID offline-review-only are sentinels, never copy into a live document.
- Run npm test -- tests/offline-catalogue-review.test.ts and the full verification suites from QUALITY-RUNBOOK.md. The normalized snapshot must parse with all thirteen actual IDs; publicationProblems must still report the kidney lock. Do not bypass it by changing fixture metadata or invoking a privileged writer.
- At a separately authorized migration, inspect current live state first. Do not overwrite existing catalogue, audit, membership or campaign documents with this review. Preserve audit and revision history. Old leg stock in pieces must be reviewed/reset rather than reinterpreted as grams; validate owner backup/request units. Fresh rates, actual availability, operation identity and real Firestore timestamps need a reviewed migration/bootstrap procedure. No upload script is provided.

## Configuration preflight (read-only until separately authorized)

| Environment | Expected project and host | Required evidence |
| --- | --- | --- |
| Preview | Unconfigured, or explicitly isolated non-production Firebase project and exact preview hostname | noindex; production project rejected; no production writes |
| Production | moin-mutton-mart / moinmuttonmart.in | exact reviewed app and auth domain, HTTPS, explicit approvals |
| Emulator | demo-moin-security / loopback | synthetic data only; no credentials or production network |

Five public Web SDK variables: PUBLIC_FIREBASE_API_KEY, PUBLIC_FIREBASE_AUTH_DOMAIN, PUBLIC_FIREBASE_PROJECT_ID, PUBLIC_FIREBASE_APP_ID, PUBLIC_FIREBASE_ALLOWED_HOST. Do not paste values into git, reports or chat. No service account/admin SDK key or private owner identity is required by the static build. Compare the exact selected Firebase Web App in the trusted console, Google provider and exact authorized domains, active UID membership and existing rules/catalogue. Review project plan (Spark), quota and absence of linked billing. A host/config unit test is not proof of actual console settings or successful authentication. Custom production auth domain requires separate handler verification; prefer the confirmed Firebase-hosted handler until then.

Read-only Cloudflare check: current branch/deployment SHA, preview vs production environment variables, custom domains, existing DNS/mail records, certificate and rollback target. Keep preview noindex; check actual headers, robots and sitemap together. Do not change nameservers, routing, env vars, Rules, membership, catalogue, notifications, indexing or spending as part of this preflight.

## Independent acceptance

Before authorized production switch, use the exact combined candidate: all essential workflows, mobile LCP <=1800 ms, visual B+C board comparison, physical-device/auth/request checks, header/security review, reviewed operational migration and rollback. Keep current release evidence failures visible. No publication authorization follows from passing an offline test.


## Execution and rollback checklist

Use [ACCEPTANCE-RUNBOOK.md](ACCEPTANCE-RUNBOOK.md) for the exact evidence ledger, device acceptance and stop/rollback sequence. This does not authorize any live action.
