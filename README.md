# Scan-to-Build | Store One

Store One is the first independent yard implementation. It owns what it can supply: inventory, capabilities, price book, planning, and refusal. It never rewrites the user's definition; contradictions are exposed, never overridden.

**Authority.** Program ([3d-solutions-program](https://github.com/GeorgePlattDemo/3d-solutions-program)) is the parent: research purpose, economic questions, evidence. System and Store Zero remain the reference pair and are not absorbed or renamed. User-1 owns definition, geometry, measurements, provenance, and the home record. AI proposes; the human confirms; the Store decides.

**Status (honest).** Yard onboarding, answer engine surface, inventory/capability/price-book structures, and records are under development. All pricing, time estimates, and manufacturing sequences in this repository are modeled or simulated unless explicitly marked otherwise. No live order, payment, external provider, or machine is authorized. A small yard can participate with limited equipment; the software must still give a complete and truthful answer (or a clear refusal).

## Recommended review sequence

Each artifact establishes the terms the next uses.

| Order | Artifact | What it gives the reader |
| --- | --- | --- |
| 1 | This README | Authority boundaries, honest status, and the reading order for Store One. |
| 2 | [NARRATIVE.md](NARRATIVE.md) | Yard journey first: what the yard can supply, what remains unfinished work, and how partial offers are handled. |
| 3 | [Program definitions](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md) · [authority and local profile](02-governance/README.md) · [status terms and refusals](01-definitions/STATUS-AND-REFUSALS.md) | Shared vocabulary under the coordinated activation rule, status terms (Declared · Imported · Interpreted · Measured · Confirmed · Store-provided · Unresolved), and refusal reason codes. One authority per fact. |
| 4 | Design system (tokens, components, status bar, refusal block) | Shared presentation rules. Same status vocabulary and refusal presentation as User-1. |
| 5 | Yard onboarding and preview | Connect existing software or bring stock list; declare capabilities, limits, charges; preview exactly what the customer sees. |
| 6 | Answer engine surface | Accept definition, evaluate against inventory/capabilities/time, return quote or refusal with reason codes. Partial offers name unfinished work and require customer agreement. A spot is never a finished hole. |
| 7 | Follow-one-job (braces example) | Two 16-inch braces, then the 18-inch change — board choice, modeled price, modeled time, alternate yard — without redrawing. |
| 8 | Inventory, capability, price-book, and records | Declared limits; registered machine envelope; what the yard refuses and why. Every answer, refusal, and agreement logged with the definition it answered. Nothing silently rewritten. |

## Related homes

- [Program](https://github.com/GeorgePlattDemo/3d-solutions-program) — research purpose, evidence and controlling shared vocabulary upon publication of the adopted definitions release under Rule 5.
- [System](https://github.com/GeorgePlattDemo/new-system) — customer journey (reference); its existing definitions remain controlling until the coordinated Program release.
- [Store Zero](https://github.com/GeorgePlattDemo/store-zero) — reference supplier (must remain absent for Store One tests).
- [User-1](https://github.com/GeorgePlattDemo/user-1) — owner-controlled workspace.
- [Review package](https://github.com/GeorgePlattDemo/scan-to-build-review) — earlier vision (mix of good concepts and fabricated examples; the latter are not evidence).

Define it once. Nobody downstream should have to redraw it.
