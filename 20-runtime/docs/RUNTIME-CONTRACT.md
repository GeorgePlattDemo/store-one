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

## Accept binding

`POST /v1/store-accept` takes [store-accept-v1.schema.json](../contracts/store-accept-v1.schema.json). The package is the disclosed work package only. `approvalRevision` is `packageApprovalRevision` in `system/accept-binding.mjs`: SHA-256 of the JSON text of that package with this key order, and with missing geometry, species, operations, provider and services filled as null or an empty list.

`lengthIn`, `widthIn`, `thicknessIn`, `openingId`, `species`, `requestedSpecies`, `operations`, `providerId`, `services`.

Measurements and any other home fact are not part of the hash. A revision that does not equal that hash is `PREVIEW_REVISION_MISMATCH`. A missing revision, an unreadable expiry, or a preview-token digest that is not 64 lowercase hex characters is `PREVIEW_BINDING_MISSING`. An expiry equal to the yard clock, or earlier, is `PREVIEW_EXPIRED`. Those three refusals do not quote and do not reserve. Stock allocation and service capacity stay as they were.

A valid binding does not override the yard. `OFF` and `QUOTE_ONLY` still return `ADMIN_HOLD` and reserve nothing. The yard still decides. On a reserved receipt, and on that administrative hold, the response echoes `approvalRevision` and `previewExpiresAt`. A supplied `previewTokenDigest` is echoed and is not checked against a token. The yard does not hold the owner's preview token. `revisionId` stays the yard's own `r1`. `physicalRelease` stays false.

User-1 at `0924870aea83795ed1456f10f8ce0c14d40b34d2` posts `{ package }` from `server.mjs` and computes a different hash in `04-home/disclosure.mjs`, `approvalRevision`, over the full definition and measurements. That call is now refused. No Store One caller depended on the unbound accept. The manifest that pins this contract set is a later step and is not in this change.

## Contract set, 24 December 2026

`contracts/CONTRACTS-MANIFEST.json` publishes contract set `store-contracts-1`. The check and the update procedure are in [CONTRACT-PIN.md](CONTRACT-PIN.md).

The wood and window routes do not import another repository. An envelope is not projected here. `x-select-profile: 1` remains a yard-side switch on the wood route, together with the yard process setting `SELECT_PROFILE=1`. `SYSTEM_ROOT` does not change the answer.

