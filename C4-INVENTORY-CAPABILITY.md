# C4 — Inventory, capability, price-book

Structures with declared limits; registered machine envelope; what the yard refuses and why.

**Status.** Inventory edition exists (`09-inventory/stock.csv` + wood worksheets). Capability and machine envelope are declared in intent but not yet registered as an executable limit set in this increment. Price book is the modeled retail amounts in stock.csv (source M).

## Declared limits (current)

- Stock quantities and prices are MODELED.
- No registered machine envelope that can be queried for a specific operation (e.g., face miter + centered spot).
- Refusal reasons are defined in the shared STATUS-AND-REFUSALS.md.

The yard must be able to refuse work outside its envelope and state why. Nothing is silently rewritten.

**TODO.** Register an explicit machine envelope (max length, supported operations, tool limits) that the answer engine can consult. Missing evidence: owner-approved envelope values that are not invented.

See [09-inventory/README.md](09-inventory/README.md) and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
