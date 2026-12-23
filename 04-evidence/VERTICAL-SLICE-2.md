# Vertical Slice 2 — review evidence

Recorded 23 December 2026 from the local working trees, before this review branch. This file does not add a Store, a price, or an authority. It records what the existing code did under test.

Classification used here: **implemented**, **tested**, **modeled**, **not yet verified**. Nothing in this slice is externally integrated with a live yard, a live ProVia/OEM service, a commissioned machine, or the official System `session.ts` checkout.

## Custody at inspection

Both repositories were on `main`, even with `origin/main`, with no staged changes and no other local or remote branches.

| Repository | `main` / `origin/main` | Slice 2 location before this branch |
| --- | --- | --- |
| user-1 | `74365cb97f0c7c0a06adfb690d4bc8d4b456a3b2` | Uncommitted working tree only. Includes the unpublished Slice 1 twin files this slice calls. |
| store-one | `dd39b15956e522d5cfe79041f291e0fdc90afb54` | Uncommitted working tree only. Includes the unpublished Slice 1 participation and service-provider files this slice calls. |

No commit of this work was on `main`. The harness originally lived outside either Git root, beside checkouts named `user-1-main` and `store-one-main`. It is now `start-cluster.mjs` inside user-1. Only those relative imports moved. Behavior was not redesigned.

## Reproduce

Check the two review branches out as siblings. The directory beside user-1 must be named `store-one-main`.

```sh
# store-one, from 20-runtime
npm test

# store-one, from the repository root
node --test 20-manufacturing-verification/check.test.mjs 38-integration/yard.test.mjs

# user-1, from the repository root, with ../store-one-main present
npm test

# user-1 intake rehearsals
python3 .agents/skills/stb-home-intake/scripts/04-gate-rehearsal.py
python3 .agents/skills/stb-home-intake/scripts/07-sharing-rehearsal.py
python3 .agents/skills/stb-home-intake/scripts/09-regional-rehearsal.py
```

Node 22 was used. Do not set `SYSTEM_ROOT` to a fake System checkout. The official bridge test stays skipped unless `GeorgePlattDemo/new-system` `src/system/session.ts` is actually present.

### Observed counts (this recording)

| Command | Result |
| --- | --- |
| user-1 `npm test` | 28 pass, 0 fail |
| gate rehearsal | exit 0 |
| sharing rehearsal | 7 ok |
| regional rehearsal | 11 ok |
| store-one runtime `npm test` | 79 pass, 0 fail |
| yard + manufacturing | 30 pass, 0 fail, 1 skipped |

The skipped test is `separate Node client uses System session and manifest` in `38-integration/yard.test.mjs`. **Not yet verified.** No `session.ts` was created.

Store One's own contract workflow originally pinned Node 20. That runner has no `node:sqlite`, which the yard database and the new slice tests use. The workflow pin in this branch is Node 22, the same runtime used for the counts above. That is not a bypass. It is the version the code already requires.

Wood and window routes load `../user-1-main/04-home/envelope.mjs` only when that sibling file is present. A lone Store checkout still runs the older non-envelope checks. The four-node recording had the sibling, so the projection ran.

One negative check, not part of the green run: with only the previous one-line smoke `stock.json` and no generated select parent, the same select-profile alcove returned `UNAVAILABLE` instead of `SUPPORTABLE`. The green result uses the generated modeled catalog already in this working tree (`S1-PINE-1X8-120-001` on hand 13). That stock is **modeled**, not a Greensboro count.

## Input

Owner record: seeded Home-1, Greensboro demonstration, fictional address "14 Fictional Ridge, Greensboro, NC".

| Field | Value |
| --- | --- |
| Twin schema | `home-digital-twin-v1` |
| Owner | `home-1` |
| Record schema | `user-1/home-1/v2` |
| Export | `GET /v1/home-1/twin/export` |

Work packages in that export, revision `r1` on each Store answer:

| Package | Kind | Owner demand |
| --- | --- | --- |
| `home-1:0` | wood-brace | SPF, requested SPF, `MITER_LIMITED` + `SPOT_ON_LOCATION` |
| `home-1:1` | wood-alcove | pine, requested pine, crosscut + spot + `MILL_LONGITUDINAL_PROFILE` |
| `home-1:2` | outdoor | pine deck, 96 in, nominal 2x6 section, `CROSSCUT` |
| `home-1:3` | window | `W-001`, service `WINDOW_INSTALL`, provider `gate-city-install` |
| `home-1:4` | door | `D-001`, service `DOOR_INSTALL`, provider `gate-city-install` |
| `home-1:5` | service-referral | `ASSEMBLY`, provider `triad-assembly` |

"Save hall measurement" writes room `room-hall` at 120 × 48 × 96 in and appends a fact with source `Owner entry` and status `Owner checked`. **Tested.** Saving does not mark the measurement verified, measured by a third party, or Store-confirmed.

## Fan-out

`POST /v1/home-1/fanout` sends that same export to the four configured nodes. Comparison contract: `whole-home-comparison-v1`. Policy: `NO_MERGE_NO_AVERAGE`. Returned keys are `contractVersion`, `policy`, `generatedAt`, `count`, and `nodes`. There is no combined total and no average.

The caller cannot substitute a node list on that route. The server uses the nodes it was started with. An unreachable node is **tested** separately in `20-runtime/tests/slice2-capacity.test.mjs`: `ok: false`, no answers, no price, no `combinedTotalUsd`.

Where a route needs a different body, the projection is explicit and does not change species or operations:

- Wood budget uses `04-home/envelope.mjs` `projectWoodSubmission`. The cluster assertion checks job id `11111111-1111-4111-8111-111111111111` for the brace projection.
- Window budget uses `projectWindowJob`, then the existing window receipt check.
- Store nodes receive the work packages through `20-runtime/system/node-answer.mjs`. Reference-cell alcove stays `routing=reference-cell`. Select stock is used only when `selectProfile`, `SELECT_PROFILE=1`, or `SYSTEM_ROOT` is set.

## Independent answers

All prices below are `priceBasis: MODELED`. Observed on one ephemeral cluster during this recording. Each answer keeps its own `catalogHash`, `stockHash`, and `envelopeHash`. Those are the adapter pins already on `store-answer-v1`. This record does not add a new hash.

Shared lumber pin on the full, cut, and quote nodes for these packages:

- catalog `sha256:f3320df000f8c0cdbdc0fd6fddfbbdc95e3c8a3f4d2a7e567a09c27fcdb79709`
- stock `sha256:b0c7532f01535119af60cdde1ee1b815c93908f2bcb2c5347b93625f9606d11d`
- envelope `sha256:5f8e2feb0819597f87949d8164f3e535257d716811684cf6ba6c6d06e3c9995d`

| Store | Package | Status | Modeled price | Code / basis |
| --- | --- | --- | --- | --- |
| yard-full, Independent Lumberyard, `FULL_CELL` | `home-1:0` | SUPPORTABLE | $14.31 (1431 cents) | manufacturing quote, sku `SPF-2X4-8` |
| yard-full | `home-1:1` default | REFUSED | none | `OPERATION_NOT_REGISTERED`, `routing=reference-cell` |
| yard-full | `home-1:1` select-profile requested | SUPPORTABLE | $29.70 | sku `S1-PINE-1X8-120-001`, `routing=select-profile` |
| yard-full | `home-1:2` | REFUSED | none | `MATERIAL_NOT_IN_CATALOG`, nominal 2x6, species stays pine |
| yard-cut, Partner Yard, `STOCK_AND_CUT` | `home-1:0` | REFUSED | none | `OPERATION_NOT_REGISTERED`, `op=SPOT_ON_LOCATION` |
| yard-cut | separate pine 1x4 × 96 crosscut `cut-1` | SUPPORTABLE | priced by that node | sku `S1-PINE-1X4-96-001` (**tested**) |
| yard-cut | `home-1:2` | REFUSED | none | `MATERIAL_NOT_IN_CATALOG` |
| yard-quote, Quote-Only Yard, `QUOTE_ONLY` | `home-1:0` | SUPPORTABLE | $14.31 | notes `acceptance=blocked`, `code=ADMIN_HOLD` |
| yard-quote accept of `home-1:0` | — | REFUSED | none | `ADMIN_HOLD` (**tested**) |
| yard-service, Specialty Window and Triad Assembly, `SERVICE_PROVIDER` | `home-1:0` | REFUSED | none | `SERVICE_UNSUPPORTED`, `substitution=refused`, requested spf |
| yard-service | `home-1:3` | SUPPORTABLE | $650 | sku `PV-SB-WIN-DH-ENDURE`, note says sandbox and no live OEM API |
| yard-service | `home-1:4` | SUPPORTABLE | $1250 | sku `PV-SB-ENTRY-FIBER-3680`, same sandbox note |
| yard-service | `home-1:5` | SUPPORTABLE | $85 | sku `ASSEMBLY`, `remaining=4` before any accept |

Select-profile pins differ from the reference-cell pins (catalog `sha256:74f10ce6775e36c8cc1c36133ba6a0803a5a0ee32407241068a43a6cd166ee58`, envelope `sha256:f263c9c4e09960875ce670ec619f9fa4bfcfc75c49c462fc6692ed74b9ce9e37`). Window and door pins are the ProVia-language sandbox pins, not the lumber pin. Assembly uses the service-provider pin `sha256:6d349d8830209185958dd65a902ef2e33a342e9e962dd2ff611fb1d32077363c`.

`20-runtime/data/MANIFEST.json` still records file hashes that do **not** match the current byte hashes of `catalog.json` and `stock.json`. The answers above carry the adapter pins, not a fresh hash of those files. Do not treat the manifest file entries as proof of the current file bytes.

## Non-aggregation

**Tested.** The comparison policy is `NO_MERGE_NO_AVERAGE`. The offline-node test asserts `combinedTotalUsd` is absent. Species on the deck stays pine; the refusal is `MATERIAL_NOT_IN_CATALOG`, not a swap to SPF or SYP. The service node refuses an SPF or pine board with `substitution=refused`. No Store answer is copied into another Store's price.

## Failure proof

| Case | Result | Class |
| --- | --- | --- |
| Node at `127.0.0.1:9` | `ok: false`, empty answers, no invented price | tested |
| Service node given a pine or SPF board | `SERVICE_UNSUPPORTED` | tested |
| Quote-only accept | `ADMIN_HOLD` | tested |
| Spot on a stock-and-cut node, and longitudinal profile on the reference cell | `OPERATION_NOT_REGISTERED` | tested |
| Triad `ASSEMBLY` | four accepts consume the modeled slots; the next quote and the next accept both return `STOCK_UNAVAILABLE` | tested, modeled slots |

Capacity is a persisted remaining count on the service node (`service-providers-v1.json` starts `ASSEMBLY` at 4). Accept decrements it in the yard database, ledger, and history. A later quote reads the remaining count. It is not a browser counter. The slots are still **modeled**. They are not a real crew calendar.

## Authority

| Layer | What this slice shows it owns |
| --- | --- |
| User-1 | Home record, owner facts, package ids, hall measurement saved as owner entry |
| Helper | Fallback over the intake skill files. It can load the record and export the package. It does not price, verify, or change species. No model key was set. **Tested.** |
| Store | Participation, modeled quote, refusal, sandbox specialty answer, service slot |
| Network / fan-out | Routes one package to each node and returns the attributed replies. It does not average or fill in a missing node. |
| Physical cut, live OEM, payment, installed work | **Not yet verified.** Not claimed. |

## What remains unverified

- Official System `session.ts` bridge (`SYSTEM_ROOT` pointing at a real `new-system` checkout).
- Any live ProVia or other OEM connection. The specialty path is a labeled sandbox.
- Any physical inventory in Greensboro, any real Triad crew capacity, any payment, and any machine release.
- Byte identity between `MANIFEST.json` file entries and the current `catalog.json` / `stock.json` files.
