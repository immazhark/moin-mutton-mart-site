# Competitive research — 8 December 2026 (E15)

Public pages only. No account, checkout, order or state-changing action. Clean-room: no brand, photo, text or code is copied. Findings are hypotheses for the owner, not instructions.

## Method and tools

- Agent Reach 1.6.1 (release archive sha256 `c801cd86339c96f39882b9e3cb91b654728d0e4e342cde62edda17d763623318`, matches the GitHub release digest). Installed with `uv tool install` into a sandbox home. Public channels only: github, youtube, bilibili, v2ex, web. No login, key or browser profile. The `web` channel reads through the Jina reader, so only public URLs were sent.
- REA 7.0.0 (`rea-agents`, npm integrity `sha512-aIQx6EVG…odGMng==` matches the registry; SLSA provenance present; no install hooks). It needs Node 24.22.1 or later; the host has 24.18.0, so an isolated Node 24.22.1 was used. `rea setup --yes --client claude-code` ran against the sandbox home only. Test on an owned sample: `analyze-javascript-application` on this repository's own `dist/_astro` completed (8 files).
- REA is not needed for public competitor pages. Visible HTML and normal browsing show everything the audit uses. REA stays unused on competitors: no decompiling, no private endpoints.
- Neither tool is in `package.json`, `package-lock.json` or the deployed files. The user's real `~/.claude` and `~/.claude.json` were not changed.

## Reach limits (honest coverage)

| Site | Result on 8 December 2026 |
|---|---|
| carne.co.in (Fresca Carne) | Read: home and products page |
| frisches.in | Not reachable from this network (no HTTP response). Not audited. |
| halalcut.in, godavaricuts.com, marrowfresh.com, hydmeathub.com | Reader returned `UPSTREAM_BROKEN`. Not audited. Re-verify that the sites are active before any inclusion. |
| licious.in, freshtohome.com | HTTP 200, large script-driven pages. Not analysed. No bot-protection bypass was tried. |
| farmison.com, donaldrussell.com | Reader returned `UPSTREAM_BROKEN`. Not audited. |

Only one direct competitor is audited. Treat every conclusion below as low confidence.

## Fresca Carne — observed (text extract, not a rendered viewport)

- Every product shows a price and its basis: per kg, per piece, or per set ("4 pcs").
- Kidney is priced per kg there. Liver is also per kg. Brain is per piece.
- It lists mince and curry cuts as separate products.
- It states a same-day delivery cut-off ("order before 10 AM") and makes freshness and halal claims.
- No review stars, no discount badges were in the extract.

## Moin comparison and decision

| Feature | Moin today | Class | Reason |
|---|---|---|---|
| Price and basis on every product | Per kg, piece, set; ask-only chicken | RETAIN | Matches the observed good practice. |
| Kidney basis | Locked, no numeric rate (M02) | RETAIN | Another seller's per-kg basis does not decide Moin's basis. The owner decides. No inference. |
| Order cut-off time | None stated | DEFER | Do not invent a cut-off. Ask the owner in M02 whether one exists. |
| Halal and freshness claims | Not asserted without evidence | RETAIN | Moin adds a claim only with owner evidence (E13). |
| Keema / curry-cut products | Not in catalogue | DEFER | New SKU needs owner ID, basis and availability. Photos or competitor lists do not create orderable items. |
| Local-name search | Raan, Gurda, Kaleji, Bheja, Paya, Baghair Haddi | FIX (done) | "Maghaz" was an approved local name with no search alias. Alias added with tests (#90). |
| Reviews, stars, badges | None | RETAIN | No fabricated social proof. |

## Rejected

Loyalty, accounts, payment, native app, live tracking. No observed customer problem supports them (E17).
