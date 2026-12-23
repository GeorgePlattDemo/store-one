# Narrative — Store One

This narrative is for a non-specialist. It starts with the yard’s situation, then describes how the system is intended to carry it, and finally separates what is established from what remains unproven. No marketing claims. Every capability is fenced to what is currently demonstrated or explicitly marked under development or simulated.

## The yard situation

A lumberyard has stock on the rack and limited equipment. A customer needs two 16-inch braces with parallel 30° face miters and a centered spot on each piece. The yard can choose parent stock, check whether it can hold, cut, and spot the pieces, and return a quote or a refusal. If it can cut but cannot spot, the customer must know that before deciding. Any partial offer must name the unfinished work and require the customer’s agreement. A spot is never represented as a finished hole.

The customer then changes the length to 18 inches. The yard should be able to show which board it would use, whether modeled price or modeled time changes, and whether another yard could supply the whole job — without the customer redrawing either part.

The yard owner should be able to connect existing business software or bring a stock list, declare capabilities, limits, and charges, and preview exactly what the customer will see.

## How the system is intended to carry it

The Store accepts a definition from the owner side (User-1 / System). It evaluates the definition against its own inventory, declared capabilities, registered machine envelope, and time. It returns a quote or a refusal with reason codes. Partial offers name unfinished work and require explicit customer agreement. Nothing is silently rewritten; the original definition stays intact and contradictions are exposed.

Every answer, refusal, and agreement is logged with the exact definition it answered. Inventory, capability, and price-book structures carry declared limits. The yard can refuse work that falls outside its envelope and state why.

Status vocabulary is shared with User-1: Declared · Imported · Interpreted · Measured · Confirmed · Store-provided · Unresolved. Refusal presentation is identical (reason code + human-readable explanation + what would change the answer).

All pricing, time, and manufacturing sequences shown here are modeled or simulated unless a specific section states otherwise. No live order, payment, or machine is authorized.

## Established vs unproven

**Established in this repository (or linked demonstrations):**
- Authority boundaries (Store owns supply/refusal; never overrides user definition).
- Shared status vocabulary and refusal presentation.
- Follow-one-job pattern (braces example) showing board choice, modeled figures, and alternate-yard possibility without redrawing.
- Intent of inventory/capability/price-book with declared limits and logged records.

**Unproven / under development / simulated:**
- Live connection to a real yard’s existing software or physical stock list.
- Real-time inventory or capability evaluation against physical machines.
- Actual commercial quotes or payments (all figures modeled or simulated).
- Physical execution or machine authorization (none is granted).
- Full round-trip with User-1 beyond the documented demonstration pattern.

A labeled gap is acceptable. A filled-in fake is not. When a section cannot be completed honestly it remains incomplete with a TODO naming the missing evidence or decision.

See the recommended review sequence in [README.md](README.md).
