# Implementation status

Current state only. History is in [HANDOFF.md](HANDOFF.md); requirement matrix in [qa/DESIGN-IMPLEMENTATION.md](qa/DESIGN-IMPLEMENTATION.md); visual fidelity in [qa/FIDELITY-MATRIX.md](qa/FIDELITY-MATRIX.md).

**Release candidate packet:** [release/RC-PACKET-2.md](release/RC-PACKET-2.md). Launch order: [release/LAUNCH-SEQUENCE.md](release/LAUNCH-SEQUENCE.md). Owner decisions: [release/OWNER-DECISIONS.md](release/OWNER-DECISIONS.md). Delta audit evidence: [qa/DELTA-AUDIT-RESPONSE.md](qa/DELTA-AUDIT-RESPONSE.md).

**Release candidate:** `main` at `50869f6` (squash-merged #110 to #117 on top of #111). All required checks passed on each merged head. Production promotion is closed.

**Branches:** `main`, and `feat/modern-market-storefront` (Cloudflare Pages production branch; owner decision pending, do not delete). Earlier integration branches were deleted on 12 December 2026 after their content was confirmed in `main`.

**Verified (12 Dec 2026, local build of main 008f93a):** `astro check` 0 errors; Vitest 179/179; Playwright payload spec 16/16; initial CSS 30,956 B of 31,000 (44 B headroom; 30,505 + 451 `no-js.css`); raw HTML 62,592 B of 62,800 (208 B headroom); root `npm audit` 0. Earlier: full Playwright 137/137 on 526ca0c plus 3/3 `focus-sweep`; Rules 28/28, SDK 12/12, browser-emulator 8/8 in CI. Mobile LCP in CI varies 1654 to 1804 ms (limit 1800).

**Open, owner-gated:** Pages production branch; `/admin` CSP enforcement window; real rates, FSSAI number, reviews and Urdu cut names; real-device and screen-reader checks; a real photo for "Mutton with bone" (today a 160x71 concept illustration, soft in the detail sheet); customer questions, AI-crawler policy and `llms.txt` decision; isolated Firebase test project for owner-console checks.

**Closed gates (unchanged):** no production promotion, DNS, live Rules or data change, indexing, customer notification or paid service.
