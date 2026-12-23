# C3 — Follow one job

Two 16-inch braces end to end, then the 18-inch change — board choice, price, time, alternate yard — without redrawing.

**Status.** The local CLI recalculates both revisions. Live supplier routing remains unverified. All figures MODELED.

## Sequence (MODELED)

1. Definition: two pieces, 16 in finished, parallel 30° face miters, centered spot.
2. The study allocates one 96-inch SPF-2X4-8 parent to the two parts. The modeled material charge is 430 cents. [Section 19](19-manufacturing-economics/reconcile.mjs) multiplies unit price by selected parent quantity.
3. The [D-001 envelope](20-runtime/contracts/envelope-v1.json) registers `MITER_LIMITED` through 45° and `SPOT_ON_LOCATION`. A simulated cut-only service requires explicit customer agreement to both outstanding spots. A spot is never a finished hole.
4. At 18 inches Store One still allocates one 96-inch parent. The modeled cycle increases from 86.5191 to 86.7691 seconds. Both centered locations advance from 8 to 9 inches.
5. Alternate yard: not implemented. The definition remains intact so another Store could answer it.

## Why the modeled answers differ

Each row shows one allocated parent and one machine charge in USD. All figures are MODELED. The Store Zero rows replay the archived reference pool and never enter a Store One answer.

| Modeled basis | Finished inches | Parent inches | Material | Machine | Total |
|---|---:|---:|---:|---:|---:|
| Store One study | 16 | 96 | 4.30 | 6.01 | 10.31 |
| Store One runtime | 16 | 96 | 4.84 | 6.01 | 10.85 |
| Store Zero reference | 16 | 60 | 2.61 | 6.01 | 8.62 |
| Store One study | 18 | 96 | 4.30 | 6.03 | 10.33 |
| Store One runtime | 18 | 96 | 4.84 | 6.03 | 10.87 |
| Store Zero reference, 30° | 18 | 72 | 3.13 | 6.03 | 9.16 |
| Store Zero historical inquiry, 26.387799961243° | 18 | 72 | 3.13 | 6.00 | 9.13 |

The 16-inch modeled difference of $2.23 is entirely material. [Study stock](09-inventory/stock.csv) has its own selling price. [Runtime seeds](20-runtime/data/price-seeds.json) specify $4.40 × 1.10 for S1-SPF-2X4-96-001. The [archived pool](20-manufacturing-verification/reference.json) supplies a shorter eligible parent for each of its first two [inquiries](20-manufacturing-verification/inquiries.json). At 18 inches the historical inquiry also changed the angle to 26.387799961243°. Its modeled cycle is 86.4695 seconds. Replaying the User-1 length-only revision at 30° against that archived pool gives 86.7691 modeled seconds and $9.16. The historical $9.13 is a separate modeled case. The [Store calculation](20-runtime/system/wood.mjs) adds only the runtime material and reconciled machine work.

No redrawing of the geometry is required. The original definition is preserved.

**TODO.** Implement the side-by-side comparison view that shows the 16 in and 18 in answers without requiring the owner to re-enter the definition. Alternate-yard routing remains unverified.

See [B1-GUEST-PLAY.md](https://github.com/GeorgePlattDemo/user-1/blob/main/B1-GUEST-PLAY.md) (cross-repo) and [09-inventory/stock.csv](09-inventory/stock.csv).
