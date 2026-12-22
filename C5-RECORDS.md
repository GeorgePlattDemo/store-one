# C5 — Records

Every answer, refusal, and agreement logged with the definition it answered. Nothing silently rewritten.

**Status.** No persistent answer log is implemented in this increment. Existing evaluation receipts in related System material are the conceptual model. Current Store One does not yet write an append-only log of answers against definitions.

## Required behavior

- Each answer or refusal is stored with the exact definition (or hash) it answered, timestamp, and reason codes if any.
- Agreements to partial offers are recorded explicitly.
- The log is append-only. Prior answers are not rewritten when the definition changes; a new evaluation is recorded.

**TODO.** Implement the append-only answer log. Missing evidence: approved storage format and retention policy.

See [C2-ANSWER-ENGINE.md](C2-ANSWER-ENGINE.md).
