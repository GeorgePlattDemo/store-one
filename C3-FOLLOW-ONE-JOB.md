# C3 — Follow one job

Two 16-inch braces end to end, then the 18-inch change — board choice, price, time, alternate yard — without redrawing.

**Status.** Documented against existing modeled inventory. No live recalculation engine is implemented. All figures MODELED.

## Sequence (MODELED)

1. Definition: two pieces, 16 in finished, parallel 30° face miters, centered spot.
2. Board choice: SPF-2X4-8 (430 USD cents each, on-hand 12) covers both pieces (MODELED). Material only: 860 cents.
3. Spot capability: not registered → refusal or partial offer (`CAPABILITY_NOT_REGISTERED` / `SPOT_NOT_FINISHED_HOLE`).
4. Change length to 18 in: same parent SKU still covers (MODELED). Material price unchanged in this edition. Time model is not present; remains Unresolved.
5. Alternate yard: not implemented. The definition remains intact so another Store could answer it.

No redrawing of the geometry is required. The original definition is preserved.

**TODO.** Implement the side-by-side comparison view that shows the 16 in and 18 in answers without requiring the owner to re-enter the definition. Missing evidence: time model and alternate-yard routing.

See [B1-GUEST-PLAY.md](https://github.com/GeorgePlattDemo/user-1/blob/main/B1-GUEST-PLAY.md) (cross-repo) and [09-inventory/stock.csv](09-inventory/stock.csv).
