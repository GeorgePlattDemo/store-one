# 20 · Runtime contracts, adapter, and admin

This slice adds an executable StorePort, modeled catalog pins, and an admin CLI that changes price and stock without editing application code.

## Relationship to existing folders

- Does **not** replace `09-inventory` worksheets or `14-manufacturing-core`.
- Does **not** change Store Zero.
- Catalog and stock under `20-runtime/data/` are **MODELED** reference data (public midpoint + 10%). Method: `20-runtime/docs/PRICING-METHOD.md`.
- Answers always carry `catalogHash`, `stockHash`, and `envelopeHash`.

## Commands

```bash
node 20-runtime/admin/admin-cli.mjs pins
node 20-runtime/admin/admin-cli.mjs list --family pine
node 20-runtime/admin/admin-cli.mjs set-price <SKU> <usd>
node 20-runtime/admin/admin-cli.mjs set-stock <SKU> <onHand>
```

## Evaluate

```bash
node -e "
import { StoreOneAdapter } from './20-runtime/adapters/store-one-adapter.mjs';
const s = new StoreOneAdapter();
console.log(await s.evaluate({
  jobId: 'j1', revisionId: 'r1',
  materialFamily: 'pine', grade: 'select', nominal: '1x6', lengthIn: 72, qty: 1
}));
"
```

Synthetic only. No live yard. No production authority.
