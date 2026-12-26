# Store One | Governing documents and source register

[Start here](../README.md) · [Integration review](../05-integration/README.md) · [Research assignments](../06-participation/README.md)

## Reading order

Start with the active [Store One operating instructions](../AGENTS.md) and [Program definitions](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md), subject to Rule 5. Read the three archived repository instructions in their original scope, then the coordinated plan and independent Store specification. Use N1 to locate the applicable manufacturing requirements and N9 for the governing service schedule. The CSV is a derived export. The two engineering masters, proposed trial and evidence records retain their original scopes.

The controlling shared vocabulary is Program definitions once the release line `Controlling Program-wide definitions release · STB-DEFINITIONS-2.0` (or an expressly adopted successor) appears on Program main. Until that publication, the existing System definitions remain controlling. The local [DEFINITIONS.md](../01-definitions/DEFINITIONS.md) is the preserved, exact System snapshot used by this edition of Store One; after activation it is reference evidence, not an independent authority. A change to shared meaning requires an explicit decision across repositories. No wording is reconciled by inference.

Each archived AGENTS.md belongs to the repository named in its folder. These historical instructions describe their original owners and do not grant rights to change another repository. They do not override the root Store One operating instructions or the coordinated authority transition in Rule 5. References to “this repository”, file paths, review status, dates and earlier revisions inside all preserved files retain their original context. Use the source column for original relative links and companion files. This collection does not mirror the complete source trees.

## Store One role and definition profile

- Shared semantics: use [Program definitions](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md) under Rule 5, not a locally redefined vocabulary. Initial coordinated release identity: `STB-DEFINITIONS-2.0`, Git blob `67ef0b248ee6f9efceeae2ec671a02c987e9b2a5`. This is the reviewed release candidate until Program main publishes the release line; verify the identity before activation. Section 12 retains the original engineering and operational definitions. Its earlier System snapshot stays byte-for-byte in the source register below.
- Customer ownership: System/User provides the confirmed job, its provenance, complete constraints and decisions. Store One cannot silently substitute demand or purchase authority.
- Supplier ownership: Store One answers from its own declared inventory, registered capability, occupancy, service disposition and modeled price. The local [status and refusal profile](../01-definitions/STATUS-AND-REFUSALS.md) and [runtime contract](../20-runtime/docs/RUNTIME-CONTRACT.md) record local labels and contract behavior; they do not become another common-vocabulary source. Any shared conflict is raised in Program for explicit coordinated review, not fixed by silently changing a label or refusal.
- Verification: maintain the [versioned contract set and pin](../20-runtime/docs/CONTRACT-PIN.md), source identities and negative coverage. Definitions migration does not change the runtime contracts, catalog/stock/envelope identities, modeled prices, physicalRelease, machine release or deployed behavior.

## Historical source register

The source links identify exact commits. Each Git blob identifier covers the entire original file, including whitespace. The sequence below preserves the historical reading order; it is not a second current governance hierarchy.

| Order | Local document | Original file | Git blob |
| ---: | --- | --- | --- |
| 1 | [DEFINITIONS.md](../01-definitions/DEFINITIONS.md) | [new-system at d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/DEFINITIONS.md) | `8c9ecaae571b9063415ad3e425cda546d83649f8` |
| 2 | [3d-solutions-program / AGENTS.md](../02-governance/01-3d-solutions-program/AGENTS.md) | [3d-solutions-program at 77d59b5a](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/77d59b5aaf8cdc6036258aaccf998ce68fe6ac58/AGENTS.md) | `1bd3059183d775073bca11507d0d1fa819af3478` |
| 3 | [new-system / AGENTS.md](../02-governance/02-new-system/AGENTS.md) | [new-system at d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/AGENTS.md) | `3a1dcbdb0cd78dbb45580463f0b2d2c7c5346b95` |
| 4 | [store-zero / AGENTS.md](../02-governance/03-store-zero/AGENTS.md) | [store-zero at bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/AGENTS.md) | `a185961cfe8a218217381eb8fd0b8ff7d258d344` |
| 5 | [STB-REVISED-IMPLEMENTATION-PLAN.md](../03-specifications/STB-REVISED-IMPLEMENTATION-PLAN.md) | [new-system at d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/STB-REVISED-IMPLEMENTATION-PLAN.md) | `f4155b2cbc5290e9d455019f20b9f92ccc640620` |
| 6 | [STORE-NODE-SPECIFICATION.md](../03-specifications/STORE-NODE-SPECIFICATION.md) | [store-zero at bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/docs/STORE-NODE-SPECIFICATION.md) | `474b6b170beeff9ddb72b13e765c4485f987c0f3` |
| 7 | [STB-Service-Crosswalk.csv](../03-specifications/STB-Service-Crosswalk.csv) | [store-zero at bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/docs/STB-Service-Crosswalk.csv) | `dd02126abccdc4dd27ea0426038485165361ce15` |
| 8 | [STORE-ZERO-SPECIFICATION.md](../03-specifications/STORE-ZERO-SPECIFICATION.md) | [store-zero at bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/docs/STORE-ZERO-SPECIFICATION.md) | `40cc14482332d0b8f1c0445134e19218eea4b13b` |
| 9 | [AI-ASSISTED-INTAKE.md](../03-specifications/AI-ASSISTED-INTAKE.md) | [new-system at d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/AI-ASSISTED-INTAKE.md) | `d64c3012990dfdf9036281ac0fa11dbc5874c793` |
| 10 | [commercial-sequence-template.md](../03-specifications/commercial-sequence-template.md) | [new-system at d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/commercial-sequence-template.md) | `68a4709eeff4acc166b754dd178957bc3d101f5a` |
| 11 | [SYSTEM-MASTER.md](../03-specifications/SYSTEM-MASTER.md) | [new-system at d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/SYSTEM-MASTER.md) | `b8bf7b0789eb53b90a769feebd41b188f6a07d34` |
| 12 | [STORE-ZERO-MASTER.md](../03-specifications/STORE-ZERO-MASTER.md) | [store-zero at bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/STORE-ZERO-MASTER.md) | `6caee15e44de7e3d579998e67f4b16b585dbfe8e` |
| 13 | [SUPERVISED-LABORATORY-CELL-TRIAL.md](../03-specifications/SUPERVISED-LABORATORY-CELL-TRIAL.md) | [3d-solutions-program at 77d59b5a](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/77d59b5aaf8cdc6036258aaccf998ce68fe6ac58/SUPERVISED-LABORATORY-CELL-TRIAL.md) | `c014fca369e1f4a83b14317eea0ed29f57620228` |
| 14 | [EVIDENCE.md](../04-evidence/EVIDENCE.md) | [3d-solutions-program at 77d59b5a](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/77d59b5aaf8cdc6036258aaccf998ce68fe6ac58/EVIDENCE.md) | `17c329f030069aac69213304751f37729e505535` |
| 15 | [PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md](../04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md) | [store-zero at bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md) | `6e4eba3498b89857963113c28bb6f82bc4ac2631` |

## Existing link-only derivatives

The [24 December link repair record](../docs/INDEX.md#links-repaired-24-december-2026) documents five local navigation derivatives. Their original source pins above remain unchanged. Their local blobs at the prior Store One main `511db79c64b2765ddabae7255a68c8b361ed0238` are:

| Local document | Local blob after earlier link repair |
| --- | --- |
| `03-specifications/STORE-ZERO-SPECIFICATION.md` | `54d635983c346845638a84db1e3f6b5652802b05` |
| `03-specifications/SYSTEM-MASTER.md` | `572596a163e0e7854b5c814ac78b591ecb53c08a` |
| `03-specifications/STORE-ZERO-MASTER.md` | `65b958bc154267e2cd0062be4c01a27a9e116107` |
| `04-evidence/EVIDENCE.md` | `a750ccef31a6cc8aee3fba28176c46c8596917ab` |
| `04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md` | `f9f178182f63aa2c8ad34597351702b5397e01f5` |

The remaining ten local blobs match their registered source identities. All fifteen local documents are unchanged by the authority migration.

## Checking a copy

From the Store One root, run `git rev-parse HEAD:01-definitions/DEFINITIONS.md` and compare the result with row 1. For each additional row use its local path relative to the repository root, comparing with its registered original or existing derivative blob above as applicable. This check works offline. For an independent source check, compare against the same path in the named original commit using its original repository path.

When a source changes, inspect the entire difference and the affected tests before adopting a new edition. Keep historical source files and original register entries intact until separate authorization; record an explicitly adopted successor and its exact source identity separately. Keep previous editions accessible through Git history. Record conflicting owner requirements explicitly and leave the affected behavior unresolved until the responsible owner decides.

The Store Zero source revision in this register identifies the documentation reviewed. System's inspected Store Zero release is a separate identity. A document update cannot repin a running service or demonstrate deployment.
