# 20 · Runtime contracts, adapter, and admin

Executable StorePort, modeled catalog pins, and an admin CLI that changes price and stock **without editing application code**.

## Relationship to existing folders

- Does **not** replace `09-inventory` worksheets or `14-manufacturing-core`.
- Does **not** change Store Zero.
- Catalog and stock under `20-runtime/data/` are **MODELED** (public midpoint + 10%). Method: `docs/PRICING-METHOD.md`.
- Answers always carry `catalogHash`, `stockHash`, and `envelopeHash`.

## Generate full modeled catalog (~419 SKUs)

```bash
cd 20-runtime
node scripts/generate-catalog.mjs   # after this file is on main
node scripts/pad-catalog.mjs
node admin/admin-cli.mjs pins
```

`data/price-seeds.json` holds the midpoint inputs. No dealer names in catalog JSON.

## Admin

```bash
node admin/admin-cli.mjs list --family pine
node admin/admin-cli.mjs set-price <SKU> <usd>
node admin/admin-cli.mjs set-stock <SKU> <onHand>
node admin/admin-cli.mjs add --family pine --grade select --nominal 1x6 --lengthFt 10 --price 25.50 --onHand 12
```

## Evaluate

```bash
node -e "
import { StoreOneAdapter } from './adapters/store-one-adapter.mjs';
const s = new StoreOneAdapter();
console.log(await s.getPins());
console.log(await s.evaluate({
  jobId: 'j1', revisionId: 'r1',
  materialFamily: 'pine', grade: 'select', nominal: '1x6', lengthIn: 72, qty: 1
}));
"
```

## Integrity

- Synthetic reference only.
- No live yard, payment, or production authority.
- Full manufacturing cycle engine remains Store Zero until a deliberate merge.
