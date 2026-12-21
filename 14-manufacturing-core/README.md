# 14 · Store One manufacturing study

A customer wants two 18-inch outside panels and a routed opening in the remaining frame. How much changes when the outside edges must be twice as accurate? Run the examples from the root on Node 22.12+ or 24. No installation, network, Store Zero checkout or machine is needed.

```sh
node 14-manufacturing-core/estimate.mjs
node --test 20-manufacturing-verification/check.test.mjs
```

Pass a JSON path for the entire result, including stock, geometry, operations, charges and inspection targets. Use the three supplied inputs as examples. [Dimensional work](../15-dimensional-machine/README.md) · [Sheet routing](../16-sheet-machine/README.md) · [Saw passes](../17-panel-saw/README.md) · [Inspection](../18-accuracy-and-inspection/README.md) · [Economics](../19-manufacturing-economics/README.md) · [Tests](../20-manufacturing-verification/README.md)

## One local calculation

[estimate.mjs](estimate.mjs) separates the supplied manifest from the request. [core.mjs](core.mjs) translates the request, checks identities and coverage, evaluates eligible stocks, retains modeled operations and calculates manufacturing Q. The returned record identifies the Store 1 model, input and result. A refusal has no Q. Physical release stays blocked. An independent check reconciles the charge categories before a successful answer leaves the local entry point.

[Catalog](catalog.mjs) reads the pinned, uncomplicated CSV format of [section 09](../09-inventory/stock.csv). Only eight SPF rows and two three-quarter-inch veneer panels are mapped. Actual sections, construction grade and panel thickness are scenario assumptions pending measurement. The study adds one explicit local half-inch pine comparison lot at $26.55, three sheets, with no exterior assertion. It keeps the reference material price constant for comparison. Counts are simulated. Unmapped stock, including hardware, cannot be promised. No general CSV import, reservation or live quote is implied.

## Provenance and limits

Adapted from the [full Store manufacturing core](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/src/evaluation/engine/store-manufacturing-core.mjs), Git blob 8cb6d9e403317847c62ea7e93ca3c41089f66b7e. The original D-001 routines and routing geometry remain local. Store One adds an independent model identity, explicit saw semantics, tiered prices, staged full grids, uncertainty records and an accounting check. See the [original master](../03-specifications/STORE-ZERO-MASTER.md) and [reference specification](../03-specifications/STORE-ZERO-SPECIFICATION.md) for full donor context. The panel fields are a local proposal. Existing wire compatibility is unverified.

### Next integration boundary

Expose the same estimate function through a versioned local service with an explicit supplier and publication identity. Validate requests and manifests at the process boundary. Preserve the definition revision separately from service scope. Bind the [service study](../12-service-evaluation/README.md) to actual part IDs and review evidence before showing any combined amount. In particular reconcile included machine labeling with a requested extra tag. An HTML view should show returned information and send revisions. No pricing formula belongs in that view.
