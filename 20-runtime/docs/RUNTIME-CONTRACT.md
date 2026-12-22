# Store One runtime contract

**Status:** Synthetic reference infrastructure for teaching, research, and partner integration trials.  
**Authority:** No live yard, payment, or production authority. Store Zero remains the manufacturing-cycle specimen until a deliberate merge.

## What is guaranteed

1. **StorePort** — every adapter implements `evaluate(job)` and `getPins()`.
2. **Answer shape** — `store-answer-v1` with content hashes for catalog, stock, and envelope.
3. **First-class outcomes** — `SUPPORTABLE` | `REFUSED` | `UNAVAILABLE` | `UNRESOLVED` with refuse codes from `contracts/refuse-codes-v1.json`.
4. **Admin without code** — price and stock edits rewrite data files and refresh `MANIFEST.json`.
5. **Partner replaceability** — CSV columns in `fixtures/partner-csv/` are the v1 intake contract; adapters do not hard-code a dealer.

## What is not guaranteed

- Physical inventory accuracy
- Dealer list prices
- Machine registration or cut authority
- Integration with System main (explicit future step)

## Continuous verification

GitHub Actions workflow `store-one-runtime` on `main`:

1. Generate modeled catalog from `data/price-seeds.json`
2. Pad extended SKUs
3. Run `node --test tests/store-port.contract.test.mjs`
4. Record adapter pins as a CI artifact

A green run means the port and refuse paths still hold after catalog regeneration. It does not mean a yard is live.

## Adapters

| Implementation | Backing data |
|---|---|
| `StoreOneAdapter` | `data/catalog.json`, `data/stock.json` |
| `PartnerCsvAdapter` | Partner-supplied `catalog.csv`, `stock.csv` |

Both share `StorePort` and the same envelope limits.

## Pricing label

All unit prices in generated data are **MODELED** (documented public midpoint + 10%). See `docs/PRICING-METHOD.md`.
