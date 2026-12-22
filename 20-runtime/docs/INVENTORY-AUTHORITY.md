# Inventory authority (Increment 39a)

**Decision date:** 2026-12-21  
**Status:** Binding for Store One runtime and manufacturing demo paths until superseded in writing.

## One sentence

Store **answers** (price, availability, refuse) are owned by the StorePort surface under `20-runtime/data` (or partner CSV). Manufacturing **eligibility** for the local machine demos remains the pinned subset from `09-inventory/stock.csv` via `14-manufacturing-core/catalog.mjs`. They are not the same rack.

## Ownership

| Concern | Authority | Location |
|---|---|---|
| SKU list for StorePort evaluate / getPins | Store answer surface | `20-runtime/data/catalog.json` + `stock.json` (generated) or partner CSV |
| Unit price on Store answers | Store answer surface | Same; `priceBasis: MODELED` unless partner declares otherwise |
| On-hand for Store answers | Store answer surface | `stock.json` / partner `stock.csv` |
| Manufacturing demo offerings (D-001 / S-001 local) | Manufacturing subset | `09-inventory/stock.csv` filtered by `14-manufacturing-core/catalog.mjs` |
| Machine limits / operations | Envelope + manufacturing core | `20-runtime/contracts/envelope-v1.json` and manufacturing modules |
| Admin price/stock without code | Store answer surface only | `20-runtime/admin/admin-cli.mjs` |

## Why not merge files in this increment

Section 09 is a **study edition** (cents, worksheets, 67 rows, teaching provenance).  
Runtime catalog is a **network answer edition** (MODELED LF seeds, multi-supplier, admin CLI).

Merging without a mapping would either:
- break manufacturing schema tests (`STOCK_SCHEMA_CHANGED`), or
- invent false identity between `SPF-2X4-8` and `S1-SPF-2X4-96-001`.

## Demo path rules (must not violate)

1. **Supplier comparison / StorePort demos** use only `20-runtime` adapters and data.
2. **Manufacturing core demos** use only the section 09 filtered offerings.
3. UI or docs must not present both as one continuous shelf without the bridge.
4. Bridge file `data/manufacturing-bridge.json` records known overlaps and non-overlaps for inspectors.

## Done criterion (39a)

This document exists on `main` and is linked from `RUNTIME-CONTRACT.md`. No second silent catalog is introduced.
