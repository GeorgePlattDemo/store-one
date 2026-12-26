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

## D1.2 opt-in modeled select edition

The original manufacturing subset and adapter remain the default. The Store-owned [select entry](../system/wood-select.mjs) explicitly adds [section 09 select declarations](../../09-inventory/select.json) and a [bounded D-001 profile](../contracts/select-profile.json). A caller cannot enable either with a field in the demand. These records supplement the base edition only for this service. The answer carries the edition digest and runtime pins. No Zero inventory or price is imported.

All amounts and counts below are MODELED. For 10-foot select 1×8 stock, use the existing [linear-foot seeds](../data/price-seeds.json) before uplift in the study. Pine is $2.70 × 10 and cherry is $6.30 × 10. The [generator](../scripts/generate-catalog.mjs) supplies the illustrative counts of 13 each and 25 hardware packs, the $18 pins and screws pack basis and the runtime multiplier of 1.10. The runtime material prices are independently evaluated from the generated StorePort catalog. The study prices and SKU cross-references never grant runtime availability. The modeled yard offers cherry as stock only. Its manufacturing record explicitly declines machining. A new yard determination is required.

The 96-inch trial failed retained control after the reference cut and a 72-inch upright. The selected 120-inch edition is a bounded offering from the generated catalog. Its modeled plan uses four single-upright parents, three full-width shelf parents and three reduced-width shelf parents. The last two groups each supply five 44-inch strips. Each parent is charged once. The kit covers one pack only. Contents, installation and final drilling remain to be verified.

Only far-edge parent preparation is enabled on the identified 7.25 × 0.75 inch pine stock. The model uses a one-inch tool, 0.75-inch pass depth, 48 inches/minute and at most one inch of removal. The service limits each declared finished edge to 60 inches. A 44-inch edge is covered by preparing the parent before separation. The actual modeled path runs over the parent after the reference kerf. It is billed once per prepared parent. These limits come from [createModel and boardCycle](../../14-manufacturing-core/core.mjs). No independent station profile, cherry profiling or physical execution is enabled. The calculated two-roller contact gaps remain in the answer.

The simulated commercial budget is whole runtime board extensions plus the runtime kit extension plus the reconciled hourly charge. A missing or unsupported line blocks the budget. No reservation is made. Run the paired User-1 D1.2 checks on sibling checkouts after generating a disposable catalog.

## Data path, 24 December 2026

Changing stock, a modeled price, or the select-profile registration is a data change. Code validates and calculates. It does not keep a second copy of those inputs.

| Input | File | Path |
|---|---|---|
| Runtime prices, sizes, lengths | `data/price-seeds.json` | `node scripts/generate-catalog.mjs` then `node scripts/pad-catalog.mjs` |
| Species list, exclusions, on-hand rules, hardware, pad rows, per-SKU on-hand overrides | `data/generation-rules.json` | same two scripts, then `node admin/admin-cli.mjs pins` |
| Pins | `data/MANIFEST.json` | written by those scripts. `catalogHash` ignores `generatedAt`. `admin-cli pins` prints the manifest. |
| Section 09 row shape, comparison sheet, select board shape | `09-inventory/offering-attributes.json` | read by `14-manufacturing-core/catalog.mjs` on each catalog load. Counts and cents stay in `09-inventory/stock.csv` and `09-inventory/select.json`. |
| Cost pool, margin, cost components, panel-saw tier prices | `14-manufacturing-core/model-prices.json` | read by `createModel` |
| Fresh-yard service terms | `26-inventory/default-terms.json` | read by `initial` |
| Select edition for the wood route | `woodService` on the yard profile (`base`, `select`, or `cut-only`) | `36-api` passes it to the wood service at startup. A request header cannot turn it on. |
| Longitudinal profile registration | `registered` in `contracts/select-profile.json` | applied only when that yard's wood or work-package path has selected the edition |

`STORE_DATA` points the generator, the pad script, and the admin CLI at another directory. The committed files are the source. Regenerating them without an input change keeps `catalogHash` `sha256:f3320df000f8c0cdbdc0fd6fddfbbdc95e3c8a3f4d2a7e567a09c27fcdb79709` and the stock document bytes. A regeneration still rewrites `generatedAt`, so the raw file bytes change. Those regenerated catalog files are not committed.

`catalogPin` in `lib/catalog-pin.mjs` removes `generatedAt` and hashes `JSON.stringify` of what remains. That pin follows the key order stored in the file. `calculationHash` in `14-manufacturing-core/core.mjs` sorts object keys before hashing. The two methods are different on purpose. Cleanup does not change either method or the committed pin values.

What stays in code, and why: machine motion, saw and spot geometry, station positions, allowances, search limits, and the router feed defaults. Those are the manufacturing model, not a price list. `productiveHours` stays the `createModel` default (600) because callers already pass it as a utilization argument.

## Comparison and reservation

[Node comparison](../system/node-answer.mjs) supports the two 16-inch SPF construction braces with parallel 30° face miters and centered spots. Acceptance rechecks the disclosed scope and live availability. The selected pine alcove comparison covers a 72 × 7.25 × 0.75-inch specimen and prices one parent only. It cannot reserve an alcove. Unsupported variations require an explicit reason and no allocation. Service referrals consume provider capacity without brace parts.

The yard must configure `woodService=select` for profile comparison. Only then can `x-select-profile: 1` or `SELECT_PROFILE=1` select the registered profile. The separate wood budget uses the yard service directly. [Comparison tests](../tests/comparison.test.mjs) cover refusal and withdrawal. [Stock tests](../tests/stock-as-data.test.mjs) distinguish the editions.

[D-001](../contracts/envelope-v1.json) permits stock through 192 inches, finished lengths 6–144 inches, miters through 45° and spot operations. Base profiling is disabled. [SELECT-1](../contracts/select-profile.json) limits this profile to the declared 120-inch pine parent. The planner independently checks [retained control](../tests/select-allocation.test.mjs). An eight-foot parent can fail even when dimensions fit. Explain [refusals](../../01-definitions/STATUS-AND-REFUSALS.md) without substituting work. Physical admission, inspection and commissioning remain unverified. No physical release.

Historical limits are preserved in [C4-INVENTORY-CAPABILITY.md](https://github.com/GeorgePlattDemo/store-one/blob/eef6eb5185fa0ea7e676a042aafcb1e8eced1c7c/C4-INVENTORY-CAPABILITY.md).
