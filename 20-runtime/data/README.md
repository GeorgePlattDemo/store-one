# Runtime data

## Active files (adapter + admin)

| File | Role |
|---|---|
| `catalog.json` | SKU list the adapter loads |
| `stock.json` | Declared on-hand + catalog clock |
| `MANIFEST.json` | SHA-256 of catalog + stock |
| `price-seeds.json` | MODELED midpoint inputs (no dealer names) |
| `generation-rules.json` | Species, exclusions, on-hand rules, hardware, and pad rows |
| `catalog.header.json` | Header for multi-part assemble |

## Generate full modeled catalog (258 SKUs after pad)

```bash
cd 20-runtime
node scripts/generate-catalog.mjs
node scripts/pad-catalog.mjs
node admin/admin-cli.mjs pins
```

Prices are **MODELED** (public retail midpoint + 10%). Method: `docs/PRICING-METHOD.md`.

## Admin without code changes

```bash
node admin/admin-cli.mjs list --family pine
node admin/admin-cli.mjs set-price <SKU> <usd>
node admin/admin-cli.mjs set-stock <SKU> <onHand>
node admin/admin-cli.mjs add --family pine --grade select --nominal 1x6 --lengthFt 10 --price 25.50 --onHand 12
```

Each mutation rewrites data files and refreshes `MANIFEST.json`.

Synthetic reference only. No live yard. No production authority.
