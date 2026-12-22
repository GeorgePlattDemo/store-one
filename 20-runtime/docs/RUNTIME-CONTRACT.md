# Store One runtime contract

**Status:** Synthetic reference infrastructure for teaching, research, and partner integration trials.  
**Authority:** No live yard, payment, or production authority. Store Zero remains the manufacturing-cycle specimen until a deliberate merge.

Inventory authority: [INVENTORY-AUTHORITY.md](INVENTORY-AUTHORITY.md) (Increment 39).

## What is guaranteed

1. **StorePort** — every adapter implements `evaluate(job)` and `getPins()`.
2. **Answer shape** — `store-answer-v1` with content hashes for catalog, stock, and envelope.
3. **First-class outcomes** — `SUPPORTABLE` | `REFUSED` | `UNAVAILABLE` | `UNRESOLVED` with refuse codes from `contracts/refuse-codes-v1.json`.
4. **Admin without code** — price and stock edits rewrite data files and refresh `MANIFEST.json`.
5. **Partner replaceability** — CSV columns in `fixtures/partner-csv/` are the v1 intake contract; adapters do not hard-code a dealer.

## What is not guaranteed

- Physical inventory accuracy
- Dealer list prices
- Machine registration or cut authority
- Integration with System main (explicit future step)
- Identity between section 09 manufacturing SKUs and runtime StorePort SKUs without the bridge

## Continuous verification

GitHub Actions workflow `store-one-runtime` on `main`:

1. Generate modeled catalog from `data/price-seeds.json`
2. Pad extended SKUs
3. Run all `tests/*.test.mjs` (port paths, two-yards, refusal expansion, authority)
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

Both share `StorePort` and the same envelope limits.

## Pricing label

All unit prices in generated data are **MODELED** (documented public midpoint + 10%). See `docs/PRICING-METHOD.md`.

## Two yards, one job

Independent evaluation of the same job against different catalogs and stock. System must not merge those answers.

## Refusal expansion (Increment 40)

In addition to species, envelope, and stock-unavailable paths, StorePort adapters must:

- **REFUSE** `qty <= 0` or non-finite quantity (`INVALID_QUANTITY`)
- **REFUSE** a selected or pinned SKU whose `lengthIn` cannot satisfy the job `lengthIn` (`STOCK_LENGTH_INSUFFICIENT`)

Contract tests under `tests/refusal-expansion.contract.test.mjs` are designed to fail if those answers become incorrect again.

## Answer shape enforcement

`lib/assert-answer.mjs` checks `store-answer-v1` required fields, hash format, and status-specific requirements without a schema dependency.
