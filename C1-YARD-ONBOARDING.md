# C1 — Yard onboarding

Connect existing software or bring stock list; declare capabilities, limits, charges; preview exactly what the customer sees.

**Status.** Existing inventory edition (`09-inventory/stock.csv`) and wood worksheets are simulated / modeled. No live connector to external yard software is implemented. Preview of customer-facing answers is under development.

## Required steps

1. Bring stock list (CSV or existing system export) or connect software.
2. Declare capabilities and machine envelope (what the yard can and cannot do).
3. Declare limits and charges (modeled or actual; must be labeled).
4. Preview the exact answer or refusal the customer will see for a given definition.

All current stock counts, prices, and availability in this repository are MODELED or simulated. They are not evidence of a live yard.

**TODO.** Implement the onboarding surface that accepts a stock list, lets the yard declare capabilities, and renders a customer preview. Missing evidence: approved connector format and the exact preview component from the shared design system.

See [09-inventory/README.md](09-inventory/README.md) and [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).
