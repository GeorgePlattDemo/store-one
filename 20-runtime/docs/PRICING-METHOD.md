# Store One — Modeled pricing method

**Status:** Reference / demonstration only. Not a live dealer price list.  
**Generated:** 2026-12-21  
**Rule:** Do not name commercial sources inside catalog JSON. Sources may be documented only here for audit.

## Method

1. Collect publicly posted retail linear-foot or board-foot figures for common S4S boards (pine, poplar, red oak, cherry) from multiple published 2025–2026 retail sheets and home-center listings.
2. Form a conservative midpoint for each species × nominal width class.
3. Apply a **+10%** modeling uplift.
4. Convert to **price per linear foot** for fixed-length SKUs, then multiply by length in feet for unit price.
5. Round to two decimal places (USD).

All catalog unit prices are labeled:

```json
"priceBasis": "MODELED",
"priceNote": "Public retail midpoint + 10%. Not a live quote."
```

## Midpoint seeds used (before +10%)

Linear-foot style S4S board midpoints used as generators (USD / lf):

| Species class | 1x4 | 1x6 | 1x8 | 1x10 | 1x12 |
|---|---:|---:|---:|---:|---:|
| Pine select / clear | 1.40 | 2.10 | 2.70 | 3.40 | 4.10 |
| Poplar clear | 2.30 | 3.70 | 5.00 | 6.70 | 7.80 |
| Red oak | 3.10 | 4.80 | 6.20 | 8.00 | 9.80 |
| Cherry | 3.00 | 4.70 | 6.30 | 8.40 | 10.20 |

Framing SPF / SYP construction (per piece, approximate retail mid before +10%):

| Nominal | 8 ft | 10 ft | 12 ft | 16 ft |
|---|---:|---:|---:|---:|
| 2x4 | 4.40 | 5.60 | 6.80 | 9.50 |
| 2x6 | 7.20 | 9.00 | 11.00 | 15.50 |
| 2x8 | 10.00 | 12.50 | 15.50 | 22.00 |
| 2x10 | 14.00 | 18.00 | 22.00 | 31.00 |
| 2x12 | 18.00 | 23.00 | 28.00 | 40.00 |
| 4x4 | 12.00 | 15.00 | 18.00 | 26.00 |

After generation, every unit price = seed × 1.10 (or length × lf seed × 1.10).

## Integrity

- Catalog and stock files are content-hashed (SHA-256) in `data/MANIFEST.json`.
- Admin price edits rewrite stock/catalog and refresh the manifest; answers must cite the new hashes.
- No SKU claims physical presence at a named yard.
