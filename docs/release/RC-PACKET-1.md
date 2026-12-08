# Release candidate packet 1 — 8 December 2026

Hand-off from Part 1 (engineering) to Part 2 (manual launch). Public-safe: no config values, UIDs or private data. Verdict: **NOT READY** (code-ready, not launch-ready). No production, DNS, Cloudflare, Firebase Rules/data, membership, billing, indexing or notification change was made.

## Candidate

| Item | Value |
|---|---|
| Branch | feat/premium-counter-redesign |
| Commit | `c300b056860bb5b2e9f7fe3ccf998011e29ee0f2` (#93) |
| Tree | `13d0802f4237594533c1ec59c1903f820dca18a3` |
| Earlier checkpoint | `8925723` (#90), tree `9220578e`: superseded; it lacked the E11 fix |
| Lineage | production `cad4cc3` ⊂ main `bc22635` ⊂ candidate. Main has 0 unique commits; production has 0. Candidate is 9 ahead of main and 286 ahead of production. No divergence to reconcile. |
| PRs this session | #88 docs, #89 pricing tests, #90 Maghaz alias, #91 packet, #92 migration plan, #93 install fix (all merged) |
| Blobs | firestore.rules `9f7d9cf…2d`, public/_headers `a4b80cc…0b`, robots.txt `4ab4500…7`, package-lock `5723fb3…59`, firebase/package-lock `430f856…5` |
| Build digest (of `8925723`, before #93; recompute for the final build) | sha256 of sorted file hashes of `dist/`: `c4943750cc2e75387cddc7a4ffb64811e0b5e3692d66a21c9cadaf28a4b204ef` (local Windows build, 4 pages) |
| Prior compatible pair | production deployment `cad4cc3` (preview-era app; Rules and data compatibility unproven — M05/M09) |

## Evidence (exact candidate unless noted)

| Check | Result |
|---|---|
| `npm ci --ignore-scripts`, root audit | 0 vulnerabilities |
| `npm run check` | 0 errors, 0 warnings, 98 files |
| `npm test` | 167 passed (23 files; on #93 head) |
| `npm run build` | clean |
| `npm run test:e2e` (Chromium) | 134 passed (on #93 head, includes the new manifest test) |
| Rules emulator (loopback demo project) | 21 of 21 (run on #88 head; Rules blob unchanged) |
| SDK emulator | 12 of 12 (same note) |
| Push CI on candidate | verification, security, emulator, unused-code: all success |
| PR #93 head CI | verify, rules, sdk, secrets, knip, firefox and webkit smoke, three labs: all success. Mobile lab LCP 1668.3 ms, CLS 0, TBT 0. |
| PR #90 head CI | also firefox and webkit smoke, sdk, three labs: success |
| Flake E12 | `payload.spec` 30 repeats at 12 workers: 469 passed, 0 failed. Not reproduced. Test unchanged. |
| Lab mobile LCP (limit 1800 ms) | 1653.3, 1667.2 (earlier tree, same runtime but for the alias), 1654.0 ms (exact tree). Range 1653–1667, CLS 0, TBT 0–15 ms, FCP 918–1217 ms. Perf 100, a11y 100, best-practices 100, SEO 69 (deliberate noindex). Lab only; not field or device data. |
| firebase/ audit (E06) | 13 moderate, 0 high, same as recorded. `firebase-tools` 15.38.1 is the latest and does not fix it. The only offered fix downgrades to 13.11.2, so it was not applied. Dev emulator tooling only; not in the deployed bundle. |

Not run here: real-device, real Google sign-in, TalkBack/VoiceOver, field INP, live edge headers.

## Findings

| ID | Finding | Action |
|---|---|---|
| E01 | #88 was docs-only (3 changed lines), all checks green | Merged. Tree matched PR head. |
| E02 | Branches are linear, not diverged | Promotion is a fast-forward; M03/M09 decide. |
| E03 | B4 vectors lacked tests (1.5 kg leg, 750 g reject, kidney 1/2/3/fractional/NaN, unknown rates, chicken, rounding) | Added 7 tests (#89). Kidney lock unchanged. |
| E05 | Admin enforces structural CSP (`form-action 'self'`, `script-src-attr 'none'`); resource policy stays report-only | No change. Needs real Google sign-in (M04/M10) before enforcing. |
| E09 | Canonical-only fixture and test exist, inactive | No change. |
| E14 | No keys, `.env` files or owner email in tree or history. Secondary shop phone `+91 93470 55856` is public in docs/ARCHITECTURE.md and reference/demo (not deployed). | Owner confirms it may stay public (M06). No history rewrite. |
| E11 | New e2e test found two defects: the manifest link was never attached (the controller starts after `load`, so the load-only listener never ran), and the declared 192 and 512 icons were really 154x192 and 340x425, the touch icon 144x180. | Fixed in #93: attach when already loaded; real square icons. Real install on Android and iPhone still unverified (M07). |
| E15 | Agent Reach and REA installed and checked in a sandbox; one competitor audited | See [COMPETITIVE-RESEARCH](../qa/COMPETITIVE-RESEARCH.md). |
| E15-fix | "Maghaz" had no search alias | Added (#90). |

## Environment contract (names only)

PUBLIC_FIREBASE_API_KEY, PUBLIC_FIREBASE_AUTH_DOMAIN, PUBLIC_FIREBASE_PROJECT_ID, PUBLIC_FIREBASE_APP_ID, PUBLIC_FIREBASE_ALLOWED_HOST. Production: project moin-mutton-mart, host moinmuttonmart.in. Preview: unconfigured or isolated project. Emulator: demo-moin-security, loopback. Google sign-in only. No admin key.

## Owner decisions needed (one each)

1. M02 kidney charging basis. Options: per piece, per kg, ask-only. Recommend ask-only until the owner states it. Safe default: stays locked.
2. M02 order cut-off time. Recommend none unless the owner has one. Safe default: none shown.
3. M06 secondary phone public use. Safe default: keep out of the site.
4. M08 accept 13 moderate dev-tooling advisories. Safe default: hold nothing; they are not shipped.
5. M05 migration plan from live catalogue; legacy leg stock in pieces must be reset, not converted.

## Residual risk and blockers

Old production deployment; no custom domain; Rules and data unverified live; no real-device or screen-reader test; legal and food-compliance claims unverified; genuine photo gaps; holiday hours not supplied; static rollback cannot undo Rules or data (E18). Roll back only to a verified app/Rules pair.

## Completion table

| Done | Eligible, not done | Blocked on M items | Deferred | Unverified |
|---|---|---|---|---|
| E01, E02, E03 vectors, E06 recheck, E12, E14 scan, E15 | E10 image repair (no defect seen) | E04, E05 enforce, E09 activate, E13, E18 | E17, keema and curry-cut SKUs | E07 device, E08 AT, E11 real install on device |

## Next action

Part 2: M02 decisions, then M04/M05 on an isolated preview project with the five names above, then M07 device checks, then M09 promotion of this exact SHA.
