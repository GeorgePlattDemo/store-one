# 16 · S-001 sheet work

Run `node 14-manufacturing-core/estimate.mjs 16-sheet-machine/playhouse.json` from the root. The [Playhouse case](playhouse.json) specifies the opening, center split, two finished outer edges and all returned pieces. The customer names each tolerance.

| Declared element | Local model |
| --- | --- |
| Parent | 96 × 48 inches, ¼–¾ inch thickness subject to an eligible SKU |
| Centered routing field | 48 × 36 inches |
| Cutter | ½-inch diameter, ½-inch maximum axial pass, 60 inches/minute |
| Geometry | Straight-sided opening with the registered circular arch, optional pattern offset and vertical split inside its named host |
| Retention | Full-thickness bridges, count, placement and separation checks |
| Linear profile target | ±1/32 inch, unqualified |
| Handling | 120 seconds load/reference, 60 release when routing occurs, 10 seconds per returned label |
| Time per path per pass | Path travel plus 10 seconds plunge/retract and two seconds per tab transition |

The 36-inch opening with 24-inch straight height and 12-inch rise has a 19½-inch radius. A ½-inch parent requires one axial pass for each path. A ¾-inch eligible sheet needs two. The router works before sheet separation. The panel saw handles only straight full passes. Tabs retain the two routed halves in the frame. Counting five identified pieces does not mean all are loose or sanded.

The 18-inch finished dimensions place blade centers 18 1/16 inches from the respective outside ends. The frame spans 59¾ inches before considering error. This differs from positioning blade centers at 18 inches. Never change one interpretation into the other without review.

No free-form CAD routing, arbitrary diagonals, automatic nesting or physical controller path is claimed. Tab strength, holding, router transitions, squareness and post-release movement still require physical evidence. [See saw model](../17-panel-saw/README.md).
