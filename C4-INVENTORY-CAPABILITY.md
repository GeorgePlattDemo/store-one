# C4 — Inventory, capability, price-book

Structures with declared limits; registered machine envelope; what the yard refuses and why.

**Status.** Inventory edition exists (`09-inventory/stock.csv` + wood worksheets). The base runtime uses [envelope-v1](20-runtime/contracts/envelope-v1.json). [SELECT-1](20-runtime/docs/INVENTORY-AUTHORITY.md) adds a separately pinned modeled select-board service.

## Declared limits (current)

- Stock quantities and prices are MODELED.
- D-001 registers `MITER_LIMITED` through 45° and `SPOT_ON_LOCATION`. Stock length is limited to 192 inches and finished lengths to 6–144 inches. The manufacturing planner separately checks retained control.
- Refusal reasons are defined in the shared STATUS-AND-REFUSALS.md.

The yard must be able to refuse work outside its envelope and state why. Nothing is silently rewritten.

[Select profiling](20-runtime/contracts/select-profile.json) covers only the declared 120-inch pine parent. The base edition keeps profiling disabled. Limits are modeled. Physical admission, inspection and commissioning remain unverified.

See [09-inventory/README.md](09-inventory/README.md) and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
