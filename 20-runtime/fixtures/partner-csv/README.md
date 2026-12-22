# Partner CSV fixture

Synthetic partner rows for the CSV StorePort adapter.

| File | Role |
|---|---|
| `catalog.csv` | SKU identity + MODELED unit price |
| `stock.csv` | Declared on-hand |

A real yard can replace these files without changing adapter code. Column names are the contract for v1.

Deliberate cases:
- pine 1x6 — supportable
- poplar 1x4 — catalog hit, stock 0 → UNAVAILABLE
- cherry — stock 0 → UNAVAILABLE
- oak offered=false → MATERIAL_NOT_IN_CATALOG (not offered)
- walnut job → SPECIES_NOT_OFFERED (envelope)
