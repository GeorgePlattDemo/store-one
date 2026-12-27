# Store One runtime contract

**Status:** Synthetic reference infrastructure for teaching, research, and partner integration trials.  
**Authority:** No live yard, payment, or production authority. Store Zero remains the manufacturing-cycle specimen until a deliberate merge.

Inventory authority: [INVENTORY-AUTHORITY.md](INVENTORY-AUTHORITY.md) (Increment 39).  
Service disposition: [SERVICE-DISPOSITION.md](SERVICE-DISPOSITION.md) (Increment 42).  
System consumer: [SYSTEM-CONSUMER.md](SYSTEM-CONSUMER.md) (Increment 43).  
Public views: [PUBLIC-VIEWS.md](PUBLIC-VIEWS.md) (Increment 44).  
Specialty manufacturers: [SPECIALTY-MANUFACTURER.md](SPECIALTY-MANUFACTURER.md) (Increment 45).

## What is guaranteed

1. **StorePort** — every adapter implements `evaluate(job)` and `getPins()`.
2. **Answer shape** — `store-answer-v1` with content hashes for catalog, stock, and envelope.
3. **First-class outcomes** — `SUPPORTABLE` | `REFUSED` | `UNAVAILABLE` | `UNRESOLVED` with refuse codes from `contracts/refuse-codes-v1.json`.
4. **Admin without code** — price and stock edits rewrite data files and refresh `MANIFEST.json`.
5. **Partner replaceability** — CSV columns in `fixtures/partner-csv/` are the v1 intake contract; adapters do not hard-code a dealer.
6. **Service disposition (demo path)** — requested `job.services` are answered from `contracts/service-registry-v1.json`; unknown/unsupported/review are first-class outcomes; price and capacity minutes are separate fields.
7. **System read-only consumer** — `system/store-consumer.mjs` asks registered Stores and presents attributed answers; it does not invent price/stock and does not merge multi-yard totals.
8. **Public demonstration views** — `public/index.html` shows Customer, Store, and Research lenses for one transaction under explicit demo authority banners.
9. **Specialty manufacturer sandbox** — ProVia-language connection (`provia-sandbox`) answers doors/windows under MODELED prices with the same StorePort shape; no live OEM API.

## What is not guaranteed

- Physical inventory accuracy
- Dealer list prices (wood or specialty)
- Live ProVia / entryLINK configuration retrieval or order placement
- Machine registration or cut authority
- Write-back from System into Store data
- Hosted production deployment of the HTML demo
- Identity between section 09 manufacturing SKUs and runtime StorePort SKUs without the bridge
- Full commercial service menu, scheduling, or delivery auto-quote

## Continuous verification

GitHub Actions workflow `store-one-runtime` on `main`:

1. Generate modeled catalog from `data/price-seeds.json` and `data/generation-rules.json`
2. Pad extended SKUs from the same rules
3. Run all `tests/*.test.mjs`
4. Run `20-manufacturing-verification/check.test.mjs`, `38-integration/yard.test.mjs`, and `python3 13-verification/check.py`
5. Check `contracts/CONTRACTS-MANIFEST.json`
6. Record adapter pins as a CI artifact

The official System bridge is a separate job. A skip is not a pass. `24-permissions` and `34-commercial` have no standalone suite; `38-integration/yard.test.mjs` exercises publication, permission, and quote behavior.

A green run means the StorePort claims still hold after catalog regeneration. It does not mean a yard is live.

### Branch protection (`main`)

Repository ruleset **main-store-one-runtime-gate** (active):

- Required status check: **StorePort contract**
- Pull request required; force-push blocked; no bypass actors

Ruleset: https://github.com/GeorgePlattDemo/store-one/rules/30181142

## Adapters

| Implementation | Backing data |
|---|---|
| `StoreOneAdapter` | `data/catalog.json`, `data/stock.json` |
| `PartnerCsvAdapter` | Partner-supplied `catalog.csv`, `stock.csv` |
| `SpecialtyManufacturerAdapter` | `data/specialty/provia-sandbox/` + manufacturer connection registry |

## Specialty package demo

`npm run example:specialty-package` — wood kit + entry door + windows as independent attributed answers (totals not merged).

## Pricing label

All unit prices in generated data and specialty sandbox are **MODELED**. See `docs/PRICING-METHOD.md` and specialty catalog notes.

## Answer shape enforcement

`lib/assert-answer.mjs` checks `store-answer-v1` required fields, hash format, and status-specific requirements without a schema dependency.

## StorePort v2 · owner selection

The [Program 2.1.0 profile](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/contracts/storeport-v2/openapi.yaml) governs the HTTP exchange. The 16-inch brace disclosure digest changed because included labor, requested labor and exclusions must travel with the job. Prices and operation geometry remain independently verified. GET `/v1/store-node` includes the yard release and physical hold. A business refusal can return HTTP 200.

Each configured node has a distinct endpoint, identity and yard database. The bearer is scoped to the owner and yard in this modeled exercise. It does not authenticate a real business.

1. POST `authorized-work-v2` to `/v1/store-answer`. Each `work-package-v2` contains a package ID, revision ID, kind and disclosed definition including material, grade, geometry, machining, operations and requested services. Withhold the home record and private measurement history.
2. The node reply declares `StorePort-v2`, node ID and one SHA-256 digest per package in order, over the exact UTF-8 JSON serialization. Each existing `store-answer-v1` refers to the corresponding job and revision. Keep each yard’s price, evidence and refusals separate. Only a returned `store-offer-v2` can be accepted.
3. POST `store-accept-v2` to `/v1/store-accept` with the original package, its digest as `approvalRevision`, `previewExpiresAt`, the entire offer and explicit consent. The yard checks identity, publication, terms, price, current availability, registration and both expiries. Any change requires a fresh decision.
4. The offer ID identifies one atomic reservation and receipt. Exact repeats retrieve the receipt. A retry with `lookupOnly: true` cannot create a reservation. The receipt echoes the offer and approval, identifies the reserved job and retains `physicalRelease: false`.

The [v1 acceptance schema](../contracts/store-accept-v1.schema.json) belongs to the historical contract set. A v1 request cannot reserve stock. The independent budget and the frozen System bridge remain separate evidence.

## Contract set, 24 December 2026

`contracts/CONTRACTS-MANIFEST.json` publishes contract set `store-contracts-1`. The check and the update procedure are in [CONTRACT-PIN.md](CONTRACT-PIN.md).

The wood and window routes run locally without sibling imports. [Yard registration](INVENTORY-AUTHORITY.md#comparison-and-reservation) governs profile eligibility. `SYSTEM_ROOT` does not change an answer.

