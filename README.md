# Scan-to-Build | Store One

*Your stock. Your capabilities. Your price.*

What if an independent yard could answer a customer's defined project without having to redraw it?

G1 · The independent yard implementation.

Store One demonstrates how an existing yard could participate in Scan-to-Build under its own commercial and operating rules. It does not need the same inventory, equipment or service offering as another yard. It can start with the saw already on the floor.

Scan-to-Build standardizes the question, not the yard.

[▶ FIVE-MINUTE YARD DESK WALKTHROUGH](https://github.com/GeorgePlattDemo/store-one/blob/main/21-interoperability/README.md#five-minute-walkthrough) · [Run the independent yard profiles](https://github.com/GeorgePlattDemo/user-1/blob/main/docs/INDEX.md#run-the-local-demonstrations)

## Follow one job

A customer needs two braces with specified miters and a centered spot on each piece. A yard that can cut but cannot spot must identify the unfinished work. A location spot is not a finished hole. A partial offer requires customer agreement; an unsupported complete request is refused.

The local yard desk demonstrates the commercial consequences of the yard's own choices.

| What changes | Modeled answer |
| --- | --- |
| Manufacturing alone | $10.31 |
| Manufacturing plus selected services | $14.31 |
| Waive the charge for two extra paper tags | $13.81 |
| Staff time before and after the price change | 324 seconds |

The $4.00 in services covers sanding ($3), two additional tags ($0.50) and one printed cut list ($0.50). Dust removal and counter pickup are included. The customer's definition stays the same. Waiving a charge does not make the work or its use of capacity disappear. The [yard walkthrough](https://github.com/GeorgePlattDemo/store-one/blob/main/21-interoperability/README.md#five-minute-walkthrough) shows the complete modeled scope and a second location with its own stock and price.

This desk specimen is distinct from the pinned [System bridge](https://github.com/GeorgePlattDemo/store-one/blob/main/38-integration/system-bridge.test.mjs) and the independent [StorePort pickup comparison](https://github.com/GeorgePlattDemo/Store-2/blob/25aa7df4cf118bc822235ff1b2c822c8d139e238/verify.mjs), even where the reported totals match.

## What the yard controls

| Responsibility | Inspect |
| --- | --- |
| Location and operating policy | [Yard profile](https://github.com/GeorgePlattDemo/store-one/blob/main/08-store-profile/README.md) |
| Material, stock, availability and price | [Wood reference](https://github.com/GeorgePlattDemo/store-one/blob/main/09-inventory/wood/README.md) · [Inventory authority](https://github.com/GeorgePlattDemo/store-one/blob/main/20-runtime/docs/INVENTORY-AUTHORITY.md) |
| Registered equipment and operations | [Capability registration](https://github.com/GeorgePlattDemo/store-one/blob/main/04-evidence/CAPABILITY-REGISTRATION-2026-12-23.md) |
| Manufacturing, services and costs | [Manufacturing economics](https://github.com/GeorgePlattDemo/store-one/blob/main/19-manufacturing-economics/README.md) |
| Offers, reservations, refusals and receipts | [Runtime contract](https://github.com/GeorgePlattDemo/store-one/blob/main/20-runtime/docs/RUNTIME-CONTRACT.md) · [Integration tests](https://github.com/GeorgePlattDemo/store-one/blob/main/38-integration/README.md) |

Store One never rewrites the user's definition; contradictions are exposed, never overridden. An unavailable connection must remain distinguishable from a yard that considered the job and said no.

The December 23 capability-registration experiment held one pine alcove request fixed. Enabling a bounded far-edge milling operation changed the yard's answer from refusal to modeled support. Disabling it restored the refusal. Neither the definition, stock quantity nor board price was rewritten.

A small yard can participate with limited equipment. Adding another registered operation should be a business decision, informed by actual demand and economics, not a prerequisite for joining.

## Assistance on the yard's side

The customer confirms the definition first; the yard evaluates it against its stock and registered capabilities. AI proposes; the human confirms; the Store decides.

A yard may eventually use its own assistant to explain refusals, identify in-scope options or summarize unmet demand. Under the proposed [store agent doctrine](https://github.com/GeorgePlattDemo/Store-2/blob/main/STORE-AGENT-DOCTRINE.md), the agent cannot change a customer's requirement, override a refusal, expand registered capabilities, move money, release work or pass a gate belonging to the owner. Store One does not run a store agent yet.

## Connect to the yard, not replace it

Run the local operating desk from the repository root with Node 24 and Python 3.10 or newer:

```sh
node 36-api/server.mjs
```

Open the manager link printed in the terminal. Use a fresh private data directory outside Git for an independent trial.

The [connection and onboarding guide](https://github.com/GeorgePlattDemo/store-one/blob/main/21-interoperability/README.md) shows how a location can establish stock, prices, service policy, capacity and equipment limits. The yard retains authority over what it publishes. The design is intended to work alongside existing dealership software rather than replace it.

A specialty manufacturer [sandbox](https://github.com/GeorgePlattDemo/store-one/blob/main/20-runtime/docs/SPECIALTY-MANUFACTURER.md) illustrates how other providers could answer through the same boundary. Actual dealer systems, manufacturer APIs and physical inventory require separate verified integrations.

## Recommended review sequence

| Inspect | What it establishes |
| --- | --- |
| [Yard narrative](https://github.com/GeorgePlattDemo/store-one/blob/main/NARRATIVE.md) | The original supplier participation premise. |
| [Local status and refusal profile](https://github.com/GeorgePlattDemo/store-one/blob/main/01-definitions/STATUS-AND-REFUSALS.md) | Shared terminology and attributable refusals. |
| [Four yard profiles](https://github.com/GeorgePlattDemo/user-1/blob/main/04-home/YARD-SELECTION-2026-12-24.md) | Full support, missing operation, administrative hold and unsupported service. |
| [StorePort contract](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/contracts/storeport-v2/README.md) | One definition, separately attributed and revision-bound supplier answers. |
| [Verification](https://github.com/GeorgePlattDemo/store-one/blob/main/38-integration/README.md) · [Document index](https://github.com/GeorgePlattDemo/store-one/blob/main/docs/INDEX.md) | Reproduce the standalone tests, optional pinned System bridge and evidence. |

## What is simulated or modeled

Inventory, prices, labor time, reservations and manufacturing results are modeled or simulated. The default yard study runs independently of Store Zero. A Store answer of SUPPORTABLE is not fabrication authorization. No live commercial transaction, payment or physical machine execution is established.

## Ecosystem map

G0 establishes the deterministic reference. G1 extends it to the owner and independent yard. G2 examines the network and the yard's business case. These are evidence increments, not physical-readiness levels.

| Repository | Responsibility |
| --- | --- |
| [Program](https://github.com/GeorgePlattDemo/3d-solutions-program) | Establish the research questions, shared definitions and contracts. |
| G0 · [System](https://github.com/GeorgePlattDemo/new-system) | Turn customer choices into a confirmed definition. |
| G0 · [Store Zero](https://github.com/GeorgePlattDemo/store-zero) | Evaluate stock and operations, return a price and virtually replay the work. |
| G1 / G2 · [User-1](https://github.com/GeorgePlattDemo/user-1) | Keep the home record and disclose only the selected work. |
| G1 · [Store One](https://github.com/GeorgePlattDemo/store-one) | Answer independently under the yard's own terms. |
| G2 · [Store Two](https://github.com/GeorgePlattDemo/Store-2) | Compare professional yard offers and examine the fulfillment business case. |

[Program Definitions 2.0](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md) and the common contracts govern this implementation. System and Store Zero remain the reference pair. Code may evolve; the customer's definition, the supplier's authority and verified evidence must survive.

*[What would your yard answer?](https://github.com/GeorgePlattDemo/store-one/blob/main/21-interoperability/README.md#five-minute-walkthrough)*
