# Store One document index

Program owns research, shared architecture and [Definitions 2.0](../02-governance/README.md). Use the local implementation and verification guides below. Dated records describe their own revisions.

## Current

| Topic | Document |
|---|---|
| Active instructions and source register | [AGENTS.md](../AGENTS.md) · [governance and source register](../02-governance/README.md) |
| Shared vocabulary and local contract labels | [Program definitions](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md) under Rule 5 · [local status and refusal profile](../01-definitions/STATUS-AND-REFUSALS.md) |
| What the runtime guarantees | [20-runtime/docs/RUNTIME-CONTRACT.md](../20-runtime/docs/RUNTIME-CONTRACT.md) |
| Optional yard assistance | [Proposed Store Two agent doctrine](https://github.com/GeorgePlattDemo/Store-2/blob/main/STORE-AGENT-DOCTRINE.md); no store agent runs yet |
| Contract publish and pin | [20-runtime/docs/CONTRACT-PIN.md](../20-runtime/docs/CONTRACT-PIN.md) |
| Stock and price data path | [20-runtime/docs/INVENTORY-AUTHORITY.md](../20-runtime/docs/INVENTORY-AUTHORITY.md) and [20-runtime/data/README.md](../20-runtime/data/README.md) |
| Comparison and reservations | [Validated scopes and limits](../20-runtime/docs/INVENTORY-AUTHORITY.md) |
| Wood budget | [Yard-selected service](../20-runtime/system/wood-http.mjs) |
| Accept binding | [04-evidence/ACCEPT-BINDING-2026-12-24.md](../04-evidence/ACCEPT-BINDING-2026-12-24.md) |
| Stock and capability as data | [04-evidence/STOCK-AS-DATA-2026-12-24.md](../04-evidence/STOCK-AS-DATA-2026-12-24.md) |

## Dated records, left as written

Read [separation](../04-evidence/SEPARATION-2026-12-24.md) with the [later wood route](../04-evidence/WOOD-ROUTE-2026-12-24.md). Current comparison rules are above.

[PR 10](https://github.com/GeorgePlattDemo/store-one/pull/10) delivered phases A and C. The campaign reported modeled prices, no deletions and unverified tests and round trip. See [D4-FINAL-REPORT.md](https://github.com/GeorgePlattDemo/user-1/blob/a84e2ad2cb2aeb87593d8e80f052aa1b70f68d1c/D4-FINAL-REPORT.md) and the Store snapshot [D4-FINAL-REPORT.md](https://github.com/GeorgePlattDemo/store-one/blob/eef6eb5185fa0ea7e676a042aafcb1e8eced1c7c/D4-FINAL-REPORT.md).

[04-evidence/STATUS-2026-12-23.md](../04-evidence/STATUS-2026-12-23.md) still describes the wood route and the unbound accept as they were that day. [04-evidence/VERTICAL-SLICE-2.md](../04-evidence/VERTICAL-SLICE-2.md) still says the routes loaded a sibling User-1 module and that `SELECT_PROFILE` or `SYSTEM_ROOT` selected the edition. [04-evidence/CAPABILITY-REGISTRATION-2026-12-23.md](../04-evidence/CAPABILITY-REGISTRATION-2026-12-23.md) is the registration record from that date. Later notes name the pull requests. They do not replace those files.

`03-specifications/` and [04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md](../04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md) are specimens from Store Zero and the program. Links there to `src/`, `data/store-zero-catalog.json`, `Dockerfile`, `railway.json`, and `docs/project-1-digital-trail/` name files this repository does not contain. They were not pointed at the current runtime. That would make an old specimen describe a different program.

## Preserved shared source copies

Use the original revision below to follow links in their historical context. The [source register](../02-governance/README.md) records the local evidence and its provenance. Current instructions are in [AGENTS.md](../AGENTS.md).

| Preserved local path | Original revision |
| --- | --- |
| `01-definitions/DEFINITIONS.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/DEFINITIONS.md) |
| `02-governance/01-3d-solutions-program/AGENTS.md` | [3d-solutions-program · 77d59b5a](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/77d59b5aaf8cdc6036258aaccf998ce68fe6ac58/AGENTS.md) |
| `02-governance/02-new-system/AGENTS.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/AGENTS.md) |
| `02-governance/03-store-zero/AGENTS.md` | [store-zero · bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/AGENTS.md) |
| `03-specifications/STB-REVISED-IMPLEMENTATION-PLAN.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/STB-REVISED-IMPLEMENTATION-PLAN.md) |
| `03-specifications/STORE-NODE-SPECIFICATION.md` | [store-zero · bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/docs/STORE-NODE-SPECIFICATION.md) |
| `03-specifications/STB-Service-Crosswalk.csv` | [store-zero · bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/docs/STB-Service-Crosswalk.csv) |
| `03-specifications/AI-ASSISTED-INTAKE.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/AI-ASSISTED-INTAKE.md) |
| `03-specifications/commercial-sequence-template.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/commercial-sequence-template.md) |
| `03-specifications/SUPERVISED-LABORATORY-CELL-TRIAL.md` | [3d-solutions-program · 77d59b5a](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/77d59b5aaf8cdc6036258aaccf998ce68fe6ac58/SUPERVISED-LABORATORY-CELL-TRIAL.md) |

## Links repaired, 24 December 2026

Same documents, corrected relative path only:

- `03-specifications/STORE-ZERO-MASTER.md`: `docs/STORE-NODE-SPECIFICATION.md`, `docs/STORE-ZERO-SPECIFICATION.md`, and `PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md`
- `03-specifications/STORE-ZERO-SPECIFICATION.md`: `../PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md`
- `03-specifications/SYSTEM-MASTER.md`: `docs/DEFINITIONS.md`, `docs/AI-ASSISTED-INTAKE.md`, `docs/STB-REVISED-IMPLEMENTATION-PLAN.md`, and `docs/commercial-sequence-template.md`
- `04-evidence/EVIDENCE.md`: `SUPERVISED-LABORATORY-CELL-TRIAL.md`
- `04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md`: `STORE-ZERO-MASTER.md` and `docs/STORE-ZERO-SPECIFICATION.md`

`20-runtime/docs/CONTRACT-PIN.md` no longer says `x-select-profile` selects the wood edition. `20-runtime/data/README.md` no longer says the generated catalog is about 419 SKUs.
