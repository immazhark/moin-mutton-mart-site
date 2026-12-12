# Standards gap checklist — 7 December 2026

Maps named standards to evidence already in this repo and to what is still open. It is a planning aid, not a certification or legal advice. Evidence is lab/CI evidence unless stated. Sources: [AUDIT-CLOSURE](AUDIT-CLOSURE.md), [RELEASE-EVIDENCE-9](RELEASE-EVIDENCE-9.md), [HANDOFF](../HANDOFF.md).

| Standard | Evidence in repo | Open (owner / device / counsel) |
|---|---|---|
| WCAG 2.2 AA | axe and pa11y states, keyboard, reflow, 44px targets, forced-colors, reduced-motion, contrast sampling (findings 10, #63); full-page tab sweep for 2.4.11 Focus Not Obscured in `focus-sweep.spec.ts` (12 Dec 2026: 0 covered stops at 320x568, 390x844, 1440x900). 2.5.7 Dragging and 3.3.8 Accessible Authentication: N/A, no drag UI and no password or cognitive-test login in the storefront | Real screen reader (TalkBack, VoiceOver), physical devices, published accessibility statement (owner approval) |
| Lighthouse (lab) | Mobile home LCP 1660 ms, CLS 0, TBT in budget; a11y/best-practices 100 on lab routes | Field INP/CWV and low-end Android on 4G; SEO score is held down by deliberate noindex until launch |
| Security headers / OWASP ASVS (headers) | CSP (admin enforced structural, resource policy report-only), nosniff, frame denial, ZAP 2.17.1 passive: 0 FAIL (finding 5) | Real edge headers after deployment; enforce resource CSP only after real Google sign-in compatibility |
| Dependency hygiene | Root audit 0; firebase/ 13 moderate, 0 high (finding 17); firebase-tools 15.39.0 (latest) rechecked 12 Dec 2026, still 13 moderate | Upstream release or explicit risk acceptance by owner |
| Secrets / least privilege CI | Secret scan, pinned actions, read-only token (finding 17) | None known |
| schema.org / SEO | Store/WebSite/WebPage graph, canonical, OG, sitemap, robots (finding 11) | External validator and indexing, gated until launch |
| Installability (web app manifest) | Manifest, icons 192/512, iOS standalone meta (#79); `id` pending #84 | Real Android install prompt and iPhone Add to Home Screen; maskable 512 icon added (logo half-diagonal 0.384 of side, inside the 0.4 safe circle); visual check on a real Android launcher still open |
| Privacy (DPDP Act 2023, India) | Privacy notice and data map (finding 18, PRIVACY-DATA-MAP) | Counsel review of notice, retention, rights and grievance contact; do not publish as compliant before |
| Food labelling / licensing (FSSAI) | None asserted; no claims made | Owner to confirm licence display, allergen and weight/charging wording; not invented here |
| Consumer terms (cancellation, delivery fees/area) | Delivery approx. 4–5 km free, farther via Rapido (finding 12) | Cancellation, refund and fee wording from owner or counsel |
| Brand/visual fidelity | FIDELITY-MATRIX, approved boards | Stakeholder visual acceptance, genuine photography |

No production, DNS, Rules, live data or indexing change is implied by this document.
