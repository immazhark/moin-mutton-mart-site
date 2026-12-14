# Audit snapshot, 15 December 2026 (delta directive v2)

Base at start: main `a60d15cd6936eaeba82a5b6148f477ac10fa817f`. Production branch `feat/modern-market-storefront` `cad4cc3` (unchanged). Labels: VERIFIED (checked directly), REPRODUCED (repeated an earlier result), INFERRED (follows from evidence, not directly proven), UNVERIFIED (not checked).

## Results by task

| Task | Finding | Result | Label |
|---|---|---|---|
| 01 | PERF-NEW-01: mobile lab failed on PR #126 head `0adcdf5` (LCP 1805 ms, TBT 162 ms) | Cause found and fixed in #128. See "Mobile LCP" below. | VERIFIED (replay and CI), cause INFERRED |
| 01 | CSS headroom | #131 removes `:not(.market-kicker)`, which no element can match: +20 B on both CSS budgets, computed style identical in 10 conditions | VERIFIED |
| 02 | UX-03 (PR #126) | All behaviour checks pass; mobile lab passes after main merged in (LCP 1654 ms). Not merged: owner design approval missing. | VERIFIED (Chromium), bfcache UNVERIFIED |
| 03 | REL-NEW-01/02: domain after owner sign-in; 403 and empty-database inferences | Corrected in #130: LAUNCH-SEQUENCE 2a/A3a/B3a and evidence rules, PART-2-LEDGER canonical order | VERIFIED (code path read) |
| 04 | SUP-NEW-01: `firebase/` audit, 13 moderate | No compatible fix. Residual risk recorded below. Nothing changed. | VERIFIED |
| 05 | TEST-NEW-01: local Playwright 150/151, one `ECONNREFUSED` | Cause: listen backlog 5 on Windows, not a single-threaded server. Fixed in #129. IST hour edges pinned. | REPRODUCED and VERIFIED |
| 06 | Runtime identity and preview | See "Integration" below | VERIFIED |

## Mobile LCP (TASK 01)

Lighthouse 13.6.0 mobile (simulated). The final LCP is the mean of an optimistic and a pessimistic estimate. The optimistic estimate includes every image that is not Low priority.

**Cause.** Chrome starts in-viewport lazy images at Low and boosts them to High after layout. On the 412 px lab viewport the three category thumbnails (`*-160.webp`) were boosted before the observed LCP. They then entered the optimistic estimate and delayed `fraunces.woff2`, its last node, by about 75 ms. The boost occurred in 4 of the 5 pre-fix runs whose traces were inspected; `ffae23f` was the exception.

**Replay.** An offline replay of the saved CI traces reproduces the CI value of every run to the millisecond: 1805/162, 1656/13, 1729/20, 1731/4. Removing only the priority-change events gives 1805 → 1730, 1729 → 1654, 1731 → 1656.

**Tray change.** It did not cause the failure. The request set before LCP is identical, layout before LCP differs by 0.3 ms, and the failing run executes less script. The 162 ms TBT is a 49.8 ms renderer task before the HTML parse, with no app code. That task is runner variance. The remaining ~75 ms in the failing run is not explained: giving `atlas.svg` and the logo Low priority in the replay changes nothing (INFERRED: runner variance).

**Fix (#128).** `fetchpriority="low"` on `.cat-photo`. Verified with the CI Chromium build: boosts in 3/3 throttled loads without it, 0/3 with it. The pixels are unchanged.

| Build | CI run | LCP ms | TBT ms | Thumbnails boosted |
|---|---|---|---|---|
| #115 | 48964557670 | 1731 | 112 | n/a |
| #123 (`c4643df`) | 49022807844 | 1731 | 4 | yes |
| `de1f4f6` | 49036642816 | 1729 | 20 | yes |
| `ffae23f` (#126) | 49037007355 | 1656 | 13 | no |
| `0adcdf5` (#126) | 49048268429 | **1805** | **162** | yes |
| #129 (main runtime `a60d15c`) | 49401805565 | 1730 | 60 | yes |
| **#128** (fix) | 49400525915 | **1654** | 43 | no |
| **#126 + #128** (`ece4f74`) | 49404090844 | **1654** | 13 | no |
| **#131** (fix + CSS) | 49404927139 | **1653** | 53 | no |

Before the fix (6 runs): median 1730 ms, range 1656 to 1805 ms. After the fix (3 runs): 1653, 1654 and 1654 ms. Three runs are few; the replay supports the result. Local Lighthouse was unusable: CPU at 99 % and benchmark index 550 to 886, against 2000 to 2900 on CI. No budget changed.

## Supply chain (TASK 04)

All 13 advisories come through `firebase-tools` 15.37.0, a dev dependency of `firebase/`. It is used only to run the emulators in CI (`firestore-emulator.yml`, `sdk-emulator.yml`) and locally. It is not in the site bundle; the root `npm audit` is 0, also with `--omit=dev`.

| Advisory (official, medium) | Package | Patched in | Reachability here |
|---|---|---|---|
| GHSA-8988-4f7v-96qf, unbounded memory in W3C Baggage propagation | @opentelemetry/core < 2.8.0 | 2.8.0 | Emulator on loopback in CI; no untrusted request headers |
| GHSA-w5hq-g745-h8pq, missing buffer bounds check (v3/v5/v6 with `buf`) | uuid < 11.1.1 | 11.1.1 | Needs a caller-supplied buffer; no untrusted input |
| GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g | glob ≤ 14.0.5 | 13.0.7 / 14.0.6 | Patterns come from repository config only |
| GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | minimatch 7.x to 11.0.7 | 11.0.8 | Same |

`firebase-tools` 15.39.0 (latest, 14 December) was installed in a scratch copy and still reports 13 moderate. npm's only offered fix is `--force` to 14.23.0, an older major. Overriding the transitive packages would cross majors (uuid 9 → 11, glob 10 → 14, @opentelemetry/core 1 → 2) inside a tool we do not control. Decision: no change, residual risk accepted as dev-only and not reachable from untrusted input (INFERRED). Re-check when firebase-tools updates these dependencies.

## Test harness (TASK 05)

The 13 December snapshot (V4) blamed "the single-threaded local server". That was wrong: `serve-preview.py` uses `ThreadingHTTPServer`.

**Cause.** Python's default listen backlog is 5. When the backlog is full, Windows refuses new connections; Linux drops them and the client retries.

**Reproduced.** Bursts of 60 simultaneous connections to the unchanged server were refused 54, 37, 6, 6, 0 and 0 times. With `request_queue_size = 128`, there were 0 refusals in five bursts (3 × 60, 2 × 120).

**Result.** #129 sets the backlog only; retries and timeouts are unchanged. The full local suite then passed 151/151 (one run).

**Hours.** New unit test, half-open window `[09:00, 21:00)` IST: 08:59:59 closed; 09:00 open with 720 min left; 20:59:59 open with 1 min left; 21:00 closed. The code was already correct. A browser clock test at these times was not run (UNVERIFIED).

## Integration (TASK 06)

| Item | Value | Label |
|---|---|---|
| `main` | `a80bcd1dc4b47e854c970997ec7bfbef516530c3` (#128, #129, #131 squash-merged) | VERIFIED |
| Runtime last changed | `a80bcd1` (#131) | VERIFIED |
| Subtrees | `src` `9c3ad47322b8a52413063ef30bd1d047a948138b` (changed), `public` `c45be72a365a463802abc037aa1036372910ae66`, `firebase` `0e3d5ca04c55a7cb0893f39120bb3101a13c8004` (unchanged); `firestore.rules` and `_headers` blobs unchanged | VERIFIED |
| Immutable preview | `https://4e50d48b.moin-mutton-mart-site.pages.dev`: HTML and its CSS and JS byte-identical to a local build of `a80bcd1`; `x-robots-tag: noindex, nofollow` | VERIFIED |
| Production | Not deployed. Pages production branch still `feat/modern-market-storefront` `cad4cc3`. | VERIFIED (no action taken) |

RC packet: [RC-PACKET-2.md](../release/RC-PACKET-2.md), update of 15 December.

## Not verified

Real phones and desktops; TalkBack and VoiceOver; bfcache restore of the tray; production Cloudflare behaviour; a real Google sign-in. No release, DNS, Firebase, data, membership or indexing action was taken.
