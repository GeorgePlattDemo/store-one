# Runtime data

- `catalog.header.json` — metadata for the modeled 419-SKU catalog
- `catalog.part-*.json` — full SKU parts (commit when payload allows; or generate via `scripts/generate-catalog.mjs`)
- `catalog.json` / `stock.json` — active files the adapter loads
- `MANIFEST.json` — SHA-256 pins

**Current main:** smoke subset is enough to exercise StorePort and admin.
**Full set:** run `node scripts/generate-catalog.mjs && node scripts/pad-catalog.mjs` locally, or assemble parts.

All prices MODELED (public midpoint + 10%). Synthetic. No live yard.
