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

1. Generate modeled catalog from `data/price-seeds.json`
2. Pad extended SKUs
3. Run all `tests/*.test.mjs` (including specialty manufacturer contract tests)
4. Record adapter pins as a CI artifact

Deferred (non-gating): section 09–19 manufacturing suites, 24-permissions, 34-commercial — until a later inventory merge. See INVENTORY-AUTHORITY.md.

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
