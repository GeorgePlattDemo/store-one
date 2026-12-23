# 20 · Runtime contracts, adapters, and admin

Executable StorePort, modeled catalog pins, partner CSV intake, and an admin CLI that changes price and stock **without editing application code**.

Governing note: [docs/RUNTIME-CONTRACT.md](docs/RUNTIME-CONTRACT.md).

## Quick start

```bash
cd 20-runtime
npm run ci                 # generate + all contract tests
npm run example:two-yards  # same job → three independent Store answers
```

## Adapters (same StorePort)

| Adapter | Source |
|---|---|
| `StoreOneAdapter` | `data/catalog.json` + `stock.json` |
| `PartnerCsvAdapter` | Partner CSV pair (A and B fixtures included) |

A yard replaces CSV files without changing application code. Column names are the v1 contract.

## Admin

```bash
node admin/admin-cli.mjs list --family pine
node admin/admin-cli.mjs set-price <SKU> <usd>
node admin/admin-cli.mjs set-stock <SKU> <onHand>
```

## What CI gates

GitHub Actions **store-one-runtime** on `main`:

1. Regenerate modeled catalog from seeds
2. Run all `tests/*.test.mjs` (support / refuse / unavailable / two-yards)
3. Upload pin hashes as a teaching artifact

## Integrity

- Synthetic / MODELED only
- No live yard, payment, or production authority
- Store Zero remains the manufacturing-cycle specimen until a deliberate merge

<!-- path-filter trigger for docs-only PR #10; no runtime behavior change -->
