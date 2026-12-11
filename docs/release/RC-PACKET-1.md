# Release candidate packet 1 — 8 December 2026

Hand-off from Part 1 (engineering) to Part 2 (manual launch). Public-safe: no config values, UIDs or private data. Verdict: **NOT READY** (code-ready, not launch-ready). No production, DNS, Cloudflare, Firebase Rules/data, membership, billing, indexing or notification change was made.

## Candidate

| Item | Value |
|---|---|
| Branch | feat/premium-counter-redesign |
| Commit | `4a7c088676691c27cbd452f5c033e0917afeadf3` (#99) |
| Tree | `ff8fe9b6fc2455a8350c2ac9475b6596856a08d8` |
| Earlier checkpoints | `c300b05` (#93, tree `13d0802`) and `8925723` (#90, tree `9220578e`): both superseded. A docs-only PR may follow this commit; the tree above is the runtime content. |
| Lineage | production `cad4cc3` ⊂ main `bc22635` ⊂ candidate. Main has 0 unique commits; production has 0. Candidate is 20 ahead of main and 297 ahead of production, 0 behind either. No divergence to reconcile. |
| PRs this session | #88 docs, #89 pricing tests, #90 Maghaz alias, #91 packet, #92 migration plan, #93 install fix, #94 packet update, #95 structured-data test, #96 five approved product photos, #97 Rules: desi optional, #98 new brand logo, #99 desi retired from storefront (all merged) |
| Blobs | firestore.rules `38e7970…` (changed by #97: desi optional; this must be published before the app, see Deploy order), public/_headers `a4b80cc…0b`, robots.txt `4ab4500…7`, package-lock `5723fb3…59`, firebase/package-lock `430f856…5` |
| Build digest (of `8925723`, before #93; recompute for the final build) | sha256 of sorted file hashes of `dist/`: `c4943750cc2e75387cddc7a4ffb64811e0b5e3692d66a21c9cadaf28a4b204ef` (local Windows build, 4 pages) |
| Prior compatible pair | production deployment `cad4cc3` (preview-era app; Rules and data compatibility unproven — M05/M09) |

## Evidence (exact candidate unless noted)

| Check | Result |
|---|---|
| `npm ci --ignore-scripts`, root audit | 0 vulnerabilities |
| `npm run check` | 0 errors, 0 warnings, 98 files |
| `npm test` | 168 passed (on #99 head) |
| `npm run build` | clean |
| `npm run test:e2e` (Chromium) | All specs pass on the #99 head (run locally in two halves because of memory pressure, then the two corrected specs again; CI verify is also green) |
| Rules emulator (loopback demo project) | 22 of 22 (run on #97 head, includes the desi optional test) |
| SDK emulator | Green in CI on #99 (same suite, 12 offers) |
| PR #99 head CI | verify, rules, sdk, secrets, knip, firefox and webkit smoke, three labs, Cloudflare preview: all success. Mobile lab LCP 1729.4 ms (limit 1800), CLS 0, TBT 0. This is higher than the seven earlier lab runs (1653 to 1668 ms, including the logo PR at 1658 and the photos PR at 1653). A second read of the same run gave 1728 ms. The cause is not established: the logo and photos PRs did not move it, the hero image is unchanged, the other routes match earlier runs (about 751 ms), and the runner's CPU benchmark index differed (2957 against 2115). Treat it as unexplained runner variance until a rerun on a normal runner confirms. Margin to the 1800 ms limit in the worst sample is 71 ms. |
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
6. Owner supplies images for mutton with bone, liver set, boti and brain (still illustrations). Provenance note per image (enhanced real photo or generated) is still not stated.

## Deploy order for Part 2 (new this pass)

1. Inventory first (read-only): no campaign special may point at `desi`. It would hide promotions.
2. Publish the Rules from #97 (desi optional). The live Rules still require all 13 offers.
3. Promote the app from #99. It ignores a `desi` offer in older documents and never writes it.
4. Owner saves once in the console. The next document has 12 offers and no `desi`.

Owner decisions applied 8 December 2026: new brand logo (#98; the approved B+C boards still show the old logo), approved photos for head, paya, kidney, skinless and live chicken (#96), desi chicken retired (#97, #99).

## Residual risk and blockers

Old production deployment; no custom domain; Rules and data unverified live; no real-device or screen-reader test; legal and food-compliance claims unverified; genuine photo gaps; holiday hours not supplied; static rollback cannot undo Rules or data (E18). Roll back only to a verified app/Rules pair.

## Completion table

| Done | Eligible, not done | Blocked on M items | Deferred | Unverified |
|---|---|---|---|---|
| E01, E02, E03 vectors, E06 recheck, E10 (no defect found; load and budget test added in #102), E12, E14 scan, E15 | None | E04, E05 enforce, E09 activate, E13, E18 | E17, keema and curry-cut SKUs | E07 device, E08 AT, E11 real install on device |

## Next action

Part 2: M02 decisions, then M04/M05 on an isolated preview project with the five names above, then M07 device checks, then M09 promotion of this exact SHA.

## Addendum 2026-12-11: PR #111 (feat/obsidian-signature), head c14a537

Status: candidate for owner acceptance. Not merged. No deploy, DNS, rules publish, indexing or database change was made.

| Item | Evidence |
|---|---|
| Lineage | main `2143bbc`: PR is 18 ahead, 0 behind. Production branch `feat/modern-market-storefront` `cad4cc3`: 296 ahead, 0 behind. |
| Blobs vs main | `firebase/firestore.rules` `d1f256a58992`, `public/_headers` `8e0f2c88fbcf`, `public/robots.txt` `4ab4500d09d7`, `package-lock.json` `5723fb3f8267` are all identical to main. This PR needs no rules publish and no header change. |
| CI at c14a537 | All 11 checks pass: Cloudflare Pages preview, knip, three labs, rules, sdk, secrets, firefox and webkit smoke, verify. |
| Mobile home LCP (CI lab, limit 1800 ms) | 1654, 1731, 1731 ms pass. One run at d9e94fb gave 1804 ms and passed on rerun of the job. Treat the margin as thin (CI jitter about 150 ms in 150 ms steps). |
| CLS | 0.006 mobile, 0.0018 desktop. |
| Budgets | initial CSS 30,967 of 31,000 B (includes no-js.css); raw HTML under 62,800 B; customer JS and first-view payload within limits (payload spec passes). |
| Local tests | Vitest 179/179; Playwright 137/137 on the LCP head; payload, accessibility and focus specs 33/33 on the a11y fix. Local build digest (Windows, sorted sha256 of `dist/` files): `6ddb298cc3e1318b52695e116b995de72b765f56f2251e41bcf0d7f8f85092e7`. |
| Audit | 4 moderate, build-time only; `verify` gates on high. |

Owner decisions still open: accept or tighten the LCP margin; CSS headroom of 33 B; `/admin` CSP enforcement; Pages production branch; rates, FSSAI number and reviews; merge of this PR.
Not verified: real devices, screen readers, owner-console visual pass, Rules emulator locally this session.
