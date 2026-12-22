# 20 · Runtime contracts, adapters, and admin

Executable StorePort, modeled catalog pins, partner CSV intake, and an admin CLI that changes price and stock **without editing application code**.

## Relationship to existing folders

- Does **not** replace `09-inventory` worksheets or `14-manufacturing-core`.
- Does **not** change Store Zero.
- Catalog and stock under `20-runtime/data/` are **MODELED** (public midpoint + 10%). Method: `docs/PRICING-METHOD.md`.
- Answers always carry `catalogHash`, `stockHash`, and `envelopeHash`.

## Generate modeled catalog

```bash
cd 20-runtime
node scripts/generate-catalog.mjs
node scripts/pad-catalog.mjs
node admin/admin-cli.mjs pins
```

## Adapters (same StorePort)

| Adapter | Source |
|---|---|
| `StoreOneAdapter` | `data/catalog.json` + `stock.json` |
| `PartnerCsvAdapter` | `fixtures/partner-csv/catalog.csv` + `stock.csv` (replaceable) |

A yard can drop new CSVs without changing application code. Column names are the v1 contract.

## Admin

```bash
node admin/admin-cli.mjs list --family pine
node admin/admin-cli.mjs set-price <SKU> <usd>
node admin/admin-cli.mjs set-stock <SKU> <onHand>
```

## Tests

```bash
cd 20-runtime
node scripts/generate-catalog.mjs && node scripts/pad-catalog.mjs   # once, for JSON adapter data
npm test
# or: node --test tests/store-port.contract.test.mjs
```

Covers SUPPORTABLE, REFUSED (species / length / not offered), UNAVAILABLE (zero stock), UNRESOLVED (missing facts), for both adapters.

## Integrity

- Synthetic reference only.
- No live yard, payment, or production authority.
- Full manufacturing cycle engine remains Store Zero until a deliberate merge.
