# Image provenance

This record is canonical for product pictures added from 29 December 2026. For earlier photographs see [OWNER-DECISIONS.md](../release/OWNER-DECISIONS.md) and the comments in `src/data/product-photos.ts`.

## Classes

| Class | Meaning | Where used |
|---|---|---|
| Enhanced reference photograph | The owner supplied a photograph; an AI tool refined it. It is not evidence of current stock or of an exact order. | Product photographs, including the liver set below |
| **AI-generated representative image** | No shop photograph is behind it. Approved for **temporary** use only. Never describe it as original shop photography. | Brain, Boneless chicken, Boti set |
| Unmodified shop photograph | Taken at the shop, not enhanced | None among the pictures recorded here |
| Third-party stock photograph | Licensed from an outside source | None among the pictures recorded here |
| Illustration | Drawn cut marks and the sheep drawing | Group headings, `/cuts/` and the home guide |

## AI-generated representative images (temporary)

The owner supplied these three pictures and approved their temporary use on 30 December 2026.

| | Brain | Boneless chicken | Boti set |
|---|---|---|---|
| Product identifier | `brain` | `boneless-chicken` | `boti` |
| Origin | AI-generated representative imagery | AI-generated representative imagery | AI-generated representative imagery |
| Purpose | Temporary catalogue representation | Temporary catalogue representation | Temporary catalogue representation |
| Replacement | Required when an authentic photograph from the owner is available | Required when an authentic photograph from the owner is available | Required when an authentic photograph from the owner is available |
| Shows | One cleaned brain | Boneless chicken pieces | Tripe (stomach) and intestines only. No lung, liver or other organ |
| Supplied file | `Whole cleaned mutton bheja-3.png`, 1254 × 1254 px, 1,783,216 bytes | `Fresh boneless chicken cuts-2.png`, 1254 × 1254 px, 1,846,069 bytes | `Raw Sheep Tripe and Intestines-1.png`, 1254 × 1254 px, 1,951,995 bytes |
| SHA-256, supplied | `b2009ef02d0cf4735fc4a5b85726c51fd92af64b723deec469209af347eab29e` | `c1c64fc356db25d933542f178b065e5262663dfedc7f82e3d1b21dca88836f72` | `15d14776685dd30b094c443bb76592f40b50137ad5d5858b7e42c8931bc4a619` |
| Stored file, in `src/assets/product-sources/` | `mutton-brain-representative.webp`, 1024 × 1024 px, 52,232 bytes | `boneless-chicken-representative.webp`, 1024 × 1024 px, 72,736 bytes | `mutton-boti-set-representative.webp`, 1024 × 1024 px, 106,748 bytes |
| SHA-256, stored | `2f7362e94aaf95486158309ab4d217efbeb0b1d607e41295b333039e7448ed12` | `9f9d04a6f71335813a1642d83c9a11528c2bd448c4b13bf48c1d923eb6ddf95d` | `88b2d1c4fc822a629c5b5569f55890fd3c4ab2b4d2256dc18645a88ee5841778` |
| Served files, in `public/art/products/batch-01/` | `mutton-brain-representative-320.webp`, `-800.webp` | `boneless-chicken-representative-320.webp`, `-800.webp` | `mutton-boti-set-representative-320.webp`, `-800.webp` |
| Served sizes | 5,424 and 19,430 bytes | 5,558 and 23,774 bytes | 9,170 and 37,024 bytes |
| Alternative text | Raw mutton brain, representative image | Raw boneless chicken pieces, representative image | Raw mutton boti set with tripe and intestines, representative image |
| Status | #146. Not in production | #146. Not in production | #146. Not in production |

- **How the stored files were made.** The owner's directive names the three WebP files, but they were not on the project computer. Engineering made them from the supplied PNG files: resized to 1024 px and saved as WebP (quality 90). Each colour channel was scaled by at most 2.4%, so that the background meets the approved frame colour `#f8e7d9` without a visible edge. The content was not changed.
- **Served copies** are resized from the stored files (WebP quality 82). The build also makes a 192 px copy.
- The owner did not say which tool made the pictures.
- **Label on the site.** The words "Representative image" are on these three product cards: below the picture up to 899 px, above Add from 900 px. Search results use the same cards. The spoken name of the picture button says the same; the other pictures say "Product photo".
- **Sentence in the details of every product:** "Representative image. Appearance and proportions may vary. Ask the shop to confirm availability." Until 30 December it said "Actual cuts and set contents can vary", which contradicted the fixed contents of the two sets (audit finding NFA-01).
- The small pictures in the basket, the request and the cut guide have no visible label of their own. Their description in the guide says "representative image".

### When an authentic photograph arrives

This is an open content task, separate from the engineering register.

1. Add the photograph and its record here.
2. In `src/data/product-photos.ts`, point the product to the new file, correct the description and remove `representative`. This also removes the label from the card.
3. Change the import in `src/components/Counter.astro`.
4. Delete the temporary files from both folders and move their record to "Retired".
5. Correct the expected file, description and label in `tests/e2e/product-photos.spec.ts`.

## Enhanced reference photograph

| | Liver set |
|---|---|
| Product identifier | `liver-set` |
| Approved file | `src/assets/product-sources/mutton-liver-set.webp` |
| Dimensions, size | 1024 × 1024 px, 57,886 bytes |
| SHA-256 | `7ba7bd863710ef0f33b82d129d48531825358a92691c1709e62049ac29baef64` |
| Source | Reference photograph supplied by the project owner |
| Enhancement | AI-assisted photographic refinement |
| Approval | Owner approved, 29 December 2026 |
| Served files | `public/art/products/batch-01/mutton-liver-set-320.webp`, `-800.webp` |
| Served sizes | 6,634 and 28,314 bytes |
| Shows | Liver and lungs. The set also holds heart and spleen |
| Alternative text | Raw mutton liver set with liver and lungs |
| Status | Merged (#141). Not in production |

The approved file is stored unchanged and is not served. The served files are resized copies (WebP quality 82); the build also makes a 192 px copy. No colour, crop or content change was made. The source and the enhancement are as the owner stated. Engineering did not see the reference photograph and did not compare it.

## Retired

| File | SHA-256 | Reason |
|---|---|---|
| `mutton-boti-set.webp` with its 320 and 800 px copies | `dd090cc5b9e3ca5582f944c96cb21b1aace1e2a5999046f66f9ee28a953d8d2d` | Enhanced reference photograph, approved by the owner on 29 December 2026 and used in previews from #141 to #144. It shows what appears to be lung. On 30 December the owner confirmed that a Boti set is stomach and intestines only. Removed from the build; it stays in the Git history |

## Limits

- The pictures do not promise what a customer receives. The shop confirms every request.
- The liver set is liver, heart, lungs and spleen (owner, 9 December, confirmed again on 30 December). Its photograph clearly shows liver and lungs only. The card, the details, the request and the WhatsApp text name all four parts, and no text says that the contents of a set can vary.
