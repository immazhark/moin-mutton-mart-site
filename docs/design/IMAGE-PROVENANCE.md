# Image provenance

This record is canonical for product photographs added from 29 December 2026. For earlier photographs see [OWNER-DECISIONS.md](../release/OWNER-DECISIONS.md) and the comments in `src/data/product-photos.ts`.

## Classes

| Class | Meaning | Where used |
|---|---|---|
| Enhanced reference photograph | The owner supplied a photograph; an AI tool refined it. It is not evidence of current stock or of an exact order. | Product photographs, including the two below |
| Unmodified shop photograph | Taken at the shop, not enhanced | None among the product photographs recorded here |
| Third-party stock photograph | Licensed from an outside source | None among the product photographs recorded here |
| Illustration | Drawn cut marks and the goat drawing | Brain, Boneless chicken, `/cuts/` and the home guide |
| Fully generated artwork | No photograph behind it | Not used for products |

## Records

| | Boti set | Liver set |
|---|---|---|
| Product identifier | `boti` | `liver-set` |
| Approved file | `src/assets/product-sources/mutton-boti-set.webp` | `src/assets/product-sources/mutton-liver-set.webp` |
| Dimensions, size | 1024 × 1024 px, 140,508 bytes | 1024 × 1024 px, 57,886 bytes |
| SHA-256 | `dd090cc5b9e3ca5582f944c96cb21b1aace1e2a5999046f66f9ee28a953d8d2d` | `7ba7bd863710ef0f33b82d129d48531825358a92691c1709e62049ac29baef64` |
| Source | Reference photograph supplied by the project owner | Reference photograph supplied by the project owner |
| Enhancement | AI-assisted photographic refinement | AI-assisted photographic refinement |
| Approval | Owner approved, 29 December 2026 | Owner approved, 29 December 2026 |
| Served files | `public/art/products/batch-01/mutton-boti-set-320.webp`, `-800.webp` | `public/art/products/batch-01/mutton-liver-set-320.webp`, `-800.webp` |
| Served sizes | 16,462 and 71,032 bytes | 6,634 and 28,314 bytes |
| Alternative text | Raw mutton boti set with tripe and intestines | Raw mutton liver set with liver and lungs |
| Status | Preview only (PR #141). Not in production | Preview only (PR #141). Not in production |

The approved files are stored unchanged and are not served. The served files are resized copies (WebP quality 82); the build also makes a 192 px copy. No colour, crop or content change was made.

The source and the enhancement are as the owner stated. Engineering did not see the reference photographs and did not compare them.

## Limits

- The images do not promise what a set contains. The boti set photograph also shows what appears to be lung; the guide still says to ask the shop what the set contains.
- The shop's FAQ says the liver set has liver, heart, lungs and spleen. The photograph clearly shows liver and lungs only. The FAQ text is unchanged; the owner should confirm which is right.
