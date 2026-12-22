# System StorePort consumer (Increment 43)

**Status:** Read-only. No production authority. No payment. No cut authorization.

## Boundary

| Owner | Responsibility |
|---|---|
| **System** | Job definition (`jobId`, `revisionId`, material, length, qty, services) |
| **Store** | Answer under declared catalog, stock, envelope, and service registry |
| **This consumer** | Register adapters, ask, attribute, present — never invent or merge |

## Rules

1. System does not invent price, on-hand, or capability.
2. Multi-yard answers stay **separate**. No average, no “best of,” no combined total.
3. Presentation exposes status, refuse codes, hashes, and totals only when `SUPPORTABLE`.
4. Registration is explicit (`registerStore(storeId, adapter)`). No ambient global Store.

## Usage

```js
import { SystemStoreConsumer, presentAttributedAnswers } from '../system/store-consumer.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';

const system = new SystemStoreConsumer()
  .registerStore('store-one', new StoreOneAdapter())
  .registerStore('partner-a', new PartnerCsvAdapter({ /* paths */ }));

const job = {
  jobId: 'sys-1',
  revisionId: 'r1',
  materialFamily: 'pine',
  grade: 'select',
  nominal: '1x6',
  lengthIn: 96,
  qty: 1,
  services: ['COURTESY_ROUGH_CUT'],
};

const results = await system.askAll(job);
const view = presentAttributedAnswers(results);
// view.byStore[i].storeId + status + totalUsd (if supportable) + hashes
```

## Out of scope

Public HTML journey, write-back to Stores, payment, manufacturing authorization, ranking yards by price.
