# Audit snapshot, 13 December 2026 (Part 1 verification)

Base: main `a838869142f989576aa8a26369c07a9fffe6a44e`. Hashes `src e4f4a23`, `public c45be72`, `firebase 0e3d5ca` match RC-PACKET-2. No open PRs. Four main CI workflows green.
Environment: Windows 11, Node 24.18.0, npm 11.16.0, Java 21, clean worktree outside OneDrive, `npm ci --ignore-scripts`.

| ID | Check | Result | Label |
|---|---|---|---|
| V1 | `npm audit` (root) | 0 vulnerabilities | REPRODUCED |
| V2 | `astro check` | 0 errors, 0 warnings, 0 hints | REPRODUCED |
| V3 | `npm test` | 182/182 | REPRODUCED |
| V4 | Build, Playwright (local override, port 4399) | 150/151; one `ECONNREFUSED` from the single-threaded local server; the test passed 2/2 on rerun | REPRODUCED (flake in harness) |
| V5 | Rules emulator | 28/28 | REPRODUCED |
| V6 | SDK emulator | 12/12 | REPRODUCED |
| V7 | Browser emulator (8) | Not run. Config needs a `/tmp/` path and `python3` (Linux only). Guard not weakened. CI is green. | UNVERIFIED locally |
| V8 | `firebase/` `npm audit` | Moderate advisories in `firebase-tools` dev dependencies (`@opentelemetry/core`, `glob`). Test tooling only. Forced fix leaves the pinned range. | CONFLICT, not actioned |
| V9 | Preview `093f7356` (a838869), widths 320 to 1920 | No horizontal overflow at 8 widths. No console errors. No interactive target under 24 px. `x-robots-tag: noindex, nofollow` and meta robots present. | VERIFIED (automated, Chromium only) |
| V10 | UX-03 floating tray | Reproduced at 1440x900 and 1024x768: the tray overlaps the category cards in the first view. Option 3 needs design approval. | REPRODUCED, awaiting approval |
| V11 | LAUNCH-SEQUENCE step 0 | Said a 404 means an empty database. Corrected in this branch. | Fixed |

Not done: lab LCP and CLS median runs, real-device and screen-reader checks, 08:59/09:00/20:59/21:00 browser clock test, Wave 3 release package. No release, DNS, Firebase, data or indexing action taken.
