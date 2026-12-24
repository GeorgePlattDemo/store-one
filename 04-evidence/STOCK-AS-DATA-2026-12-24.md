# Stock and capability as data, 24 December 2026

This note does not rewrite [STATUS-2026-12-23.md](STATUS-2026-12-23.md) or [CAPABILITY-REGISTRATION-2026-12-23.md](CAPABILITY-REGISTRATION-2026-12-23.md).

The runtime catalog is still generated. The inputs are [price-seeds.json](../20-runtime/data/price-seeds.json) and [generation-rules.json](../20-runtime/data/generation-rules.json). Regenerating those files with no input change keeps catalog pin `sha256:f3320df000f8c0cdbdc0fd6fddfbbdc95e3c8a3f4d2a7e567a09c27fcdb79709`. Setting the modeled `S1-SPF-2X4-96-001` on-hand override to 0, and changing no module, makes that StorePort answer `STOCK_UNAVAILABLE` with no total. Changing the 8-foot 2x4 seed from 4.4 to 9.9 makes the same SKU `SUPPORTABLE` at $10.89 and moves the catalog pin. Both pins match `MANIFEST.json`.

Setting `registered` to false in a copy of [select-profile.json](../20-runtime/contracts/select-profile.json) makes the select-profile alcove `OPERATION_NOT_REGISTERED`. Restoring the file returns `SUPPORTABLE` and the previous envelope hash.

The wood route uses the yard profile field `woodService`. With `select`, pine alcove at 65 and 66 inches is `SUPPORTABLE` at 41192 cents. Cherry stays `REFUSED` / `INVENTORY_INSUFFICIENT`. The same pine post to a yard without that field stays unresolved, including when the request sends `x-select-profile: 1`. A 16-inch brace on the select wood service is still 1085 cents. The full-cell modeled brace at $14.31 is a different answer and was not changed.

Checked with Node v22.24.0. The path is recorded in [INVENTORY-AUTHORITY.md](../20-runtime/docs/INVENTORY-AUTHORITY.md).
