# C2 — Answer engine surface

Accept definition, evaluate against inventory/capabilities/time, return quote or refusal with reason codes. Partial offers name unfinished work and require customer agreement. A spot is never a finished hole.

**Status.** No complete answer engine is implemented that evaluates an arbitrary definition against the current inventory and returns a structured quote or refusal. Existing windows pilot and inventory edition are the nearest examples. All prices are MODELED.

## Required behavior

- Receive the owner definition unchanged.
- Evaluate against declared inventory, capabilities, and time.
- Return either a quote (material + modeled work) or a refusal with reason code.
- Partial offer must list unfinished work and require explicit customer agreement before it is accepted.
- Spot operation is never represented as a finished or through hole (`SPOT_NOT_FINISHED_HOLE`).

Contradictions with the definition are exposed, never overridden.

**TODO.** Implement the evaluation function and the customer-facing answer surface. Missing evidence: verified capability registry and time model that does not invent machine seconds.

See [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md) and [C3-FOLLOW-ONE-JOB.md](C3-FOLLOW-ONE-JOB.md).
