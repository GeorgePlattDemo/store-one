# Store One document index

This index says which document is current. It does not replace a dated record. Root `README.md` is not the index.

## Current

| Topic | Document |
|---|---|
| Active agent instructions and authority transition | [AGENTS.md](../AGENTS.md) · [governance and source register](../02-governance/README.md) |
| Shared vocabulary and local contract labels | [Program definitions](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md) under Rule 5 · [local status and refusal profile](../01-definitions/STATUS-AND-REFUSALS.md) |
| What the runtime guarantees | [20-runtime/docs/RUNTIME-CONTRACT.md](../20-runtime/docs/RUNTIME-CONTRACT.md) |
| Contract publish and pin | [20-runtime/docs/CONTRACT-PIN.md](../20-runtime/docs/CONTRACT-PIN.md) |
| Stock and price data path | [20-runtime/docs/INVENTORY-AUTHORITY.md](../20-runtime/docs/INVENTORY-AUTHORITY.md) and [20-runtime/data/README.md](../20-runtime/data/README.md) |
| Repos no longer import each other | [04-evidence/SEPARATION-2026-12-24.md](../04-evidence/SEPARATION-2026-12-24.md) |
| Wood edition after that separation note | [04-evidence/WOOD-ROUTE-2026-12-24.md](../04-evidence/WOOD-ROUTE-2026-12-24.md) |
| Accept binding | [04-evidence/ACCEPT-BINDING-2026-12-24.md](../04-evidence/ACCEPT-BINDING-2026-12-24.md) |
| Stock and capability as data | [04-evidence/STOCK-AS-DATA-2026-12-24.md](../04-evidence/STOCK-AS-DATA-2026-12-24.md) |

## Contract publish and pin

`20-runtime/contracts/CONTRACTS-MANIFEST.json` is contract set `store-contracts-1`. Each listed file is the SHA-256 of its exact bytes. To publish a new set, change the file, recompute the hash, change `contractSet` to a new value, and record the commit. Do not reuse the old set name. User-1 keeps a separate copy and its own `PIN.json`. This repository does not read User-1. The steps are in [CONTRACT-PIN.md](../20-runtime/docs/CONTRACT-PIN.md).

## Stock data path

Inputs are `20-runtime/data/price-seeds.json` and `20-runtime/data/generation-rules.json`. From `20-runtime`, run `node scripts/generate-catalog.mjs`, then `node scripts/pad-catalog.mjs`, then `node admin/admin-cli.mjs pins`. `STORE_DATA` points those three at another directory. `catalogPin` strips `generatedAt` and hashes `JSON.stringify` of the remaining object in file key order. A regeneration that only changes `generatedAt` is not committed. The committed catalog has 258 items. Counts and cents for the manufacturing subset stay in `09-inventory/stock.csv` and `09-inventory/select.json`.

## Dated records, left as written

[04-evidence/STATUS-2026-12-23.md](../04-evidence/STATUS-2026-12-23.md) still describes the wood route and the unbound accept as they were that day. [04-evidence/VERTICAL-SLICE-2.md](../04-evidence/VERTICAL-SLICE-2.md) still says the routes loaded a sibling User-1 module and that `SELECT_PROFILE` or `SYSTEM_ROOT` selected the edition. [04-evidence/CAPABILITY-REGISTRATION-2026-12-23.md](../04-evidence/CAPABILITY-REGISTRATION-2026-12-23.md) is the registration record from that date. Later notes name the pull requests. They do not replace those files.

`03-specifications/` and [04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md](../04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md) are specimens from Store Zero and the program. Links there to `src/`, `data/store-zero-catalog.json`, `Dockerfile`, `railway.json`, and `docs/project-1-digital-trail/` name files this repository does not contain. They were not pointed at the current runtime. That would make an old specimen describe a different program.

## Preserved shared source copies

These historical files matched the User-1 source copies byte for byte at this edition. They remain unchanged in this migration. Links inside them retain their source context. They are not independent shared-definition authorities after the coordinated Program release. The active route and exact source identities are in the [governance register](../02-governance/README.md).

| This repository | User-1 |
|---|---|
| [01-definitions/DEFINITIONS.md](../01-definitions/DEFINITIONS.md) | `01-definitions/DEFINITIONS.md` |
| [02-governance/01-3d-solutions-program/AGENTS.md](../02-governance/01-3d-solutions-program/AGENTS.md) | `02-governance/3d-solutions-program/AGENTS.md` |
| [02-governance/02-new-system/AGENTS.md](../02-governance/02-new-system/AGENTS.md) | `02-governance/new-system/AGENTS.md` |
| [02-governance/03-store-zero/AGENTS.md](../02-governance/03-store-zero/AGENTS.md) | `02-governance/store-zero/AGENTS.md` |
| [03-specifications/AI-ASSISTED-INTAKE.md](../03-specifications/AI-ASSISTED-INTAKE.md) | `03-helper/AI-ASSISTED-INTAKE.md` |

## Links repaired, 24 December 2026

Same documents, corrected relative path only:

- `03-specifications/STORE-ZERO-MASTER.md`: `docs/STORE-NODE-SPECIFICATION.md`, `docs/STORE-ZERO-SPECIFICATION.md`, and `PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md`
- `03-specifications/STORE-ZERO-SPECIFICATION.md`: `../PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md`
- `03-specifications/SYSTEM-MASTER.md`: `docs/DEFINITIONS.md`, `docs/AI-ASSISTED-INTAKE.md`, `docs/STB-REVISED-IMPLEMENTATION-PLAN.md`, and `docs/commercial-sequence-template.md`
- `04-evidence/EVIDENCE.md`: `SUPERVISED-LABORATORY-CELL-TRIAL.md`
- `04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md`: `STORE-ZERO-MASTER.md` and `docs/STORE-ZERO-SPECIFICATION.md`

`20-runtime/docs/CONTRACT-PIN.md` no longer says `x-select-profile` selects the wood edition. `20-runtime/data/README.md` no longer says the generated catalog is about 419 SKUs.

## Not removed

Nothing was deleted. The historical `src/` links, the project-1 digital trail links, and the shared copies stay. A later pass can propose a move. It should not do it inside these records.
