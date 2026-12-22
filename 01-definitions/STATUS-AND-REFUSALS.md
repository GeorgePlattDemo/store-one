# Status terms and refusal reason codes

This file is the authority for the shared status vocabulary and refusal reason codes used by User-1 and Store One in this campaign. It does not redefine terms already owned by System or Program. Cross-link rather than copy.

Full System-level definitions remain in [DEFINITIONS.md](DEFINITIONS.md). Program owns research purpose and evidence. Store owns what it can supply and why it refuses.

## Shared status vocabulary

Identical in both repositories. Empty means unknown.

| Status | Meaning |
| --- | --- |
| Declared | Owner stated the intent or requirement. |
| Imported | Fact brought in from a source (report, prior project, document). Carries source, date, confidence. |
| Interpreted | Proposed by Helper or system from other facts. Not Confirmed. |
| Measured | Taken on site or from a measuring process. Carries provenance. |
| Confirmed | Owner explicitly accepted the value. |
| Store-provided | Value or capability returned by a Store. |
| Unresolved | Missing, conflicting, or not yet decided. Remains visible. |

Source disagreements stay visible. A status transition is recorded; nothing is silently rewritten.

## Refusal reason codes

A refusal always includes: reason code + human-readable explanation + what would change the answer.

| Code | When used | What would change the answer |
| --- | --- | --- |
| CAPABILITY_NOT_REGISTERED | Operation or envelope not declared by the Store. | Store registers the capability or owner changes the requirement. |
| INVENTORY_INSUFFICIENT | Required stock not available in declared inventory. | Owner changes size/species or Store updates stock. |
| DIMENSION_OUT_OF_ENVELOPE | Finished or stock size exceeds declared machine or material limits. | Owner reduces dimension or Store expands envelope. |
| PROVENANCE_INCOMPLETE | Required source/date/confidence missing for an Imported or Measured fact. | Owner supplies provenance. |
| CONTRADICTION_UNRESOLVED | Two sources disagree and owner has not chosen. | Owner confirms one value. |
| PARTIAL_OFFER_REQUIRES_AGREEMENT | Store can complete only part of the definition. | Owner explicitly agrees to the unfinished work remaining. |
| SPOT_NOT_FINISHED_HOLE | Spot operation offered but not a through or finished hole. | Owner accepts the spot as incomplete or changes the requirement. |
| UNVERIFIED_MEASUREMENT | Measurement not Confirmed and Helper only Interpreted it. | Owner measures and Confirms. |

These codes are the campaign authority. Additional codes may be added only by explicit decision; they must appear in both repositories.

## Cross-links

- Full definitions: [DEFINITIONS.md](DEFINITIONS.md)
- User-1 narrative: https://github.com/GeorgePlattDemo/user-1/blob/main/NARRATIVE.md
- Store One narrative: [../NARRATIVE.md](../NARRATIVE.md)
- User-1 skills library (local guidance for fenced helper only): https://github.com/GeorgePlattDemo/user-1/tree/main/skills
- Skills cross-link note: [../SKILLS-CROSSLINK.md](../SKILLS-CROSSLINK.md)
