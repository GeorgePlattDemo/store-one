# Status terms and refusal reason codes

This profile records local status and refusal labels. [Program Definitions 2.0](../02-governance/README.md) governs shared meaning. Each Store determines its capabilities and explains refusals.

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

These are the campaign’s local contract codes. Additional codes require explicit decision and coordination in both repositories; changes to shared meaning must be adopted in the controlling definitions.

## Cross-links

- Program definitions: [DEFINITIONS.md](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md)
- Preserved System snapshot: [DEFINITIONS.md](DEFINITIONS.md)
- User-1 narrative: https://github.com/GeorgePlattDemo/user-1/blob/main/NARRATIVE.md
- Store One narrative: [../NARRATIVE.md](../NARRATIVE.md)

[User-1 skills](https://github.com/GeorgePlattDemo/user-1/blob/main/skills/README.md) cover interior/exterior design, carpentry/joinery, installers, windows/doors, siding/roofing and wood species. The Helper may propose Interpreted clarifications and explain refusals. It cannot confirm measurements, register capabilities or release work. The yard controls stock, rates and refusals. Original guidance is preserved in [SKILLS-CROSSLINK.md](https://github.com/GeorgePlattDemo/store-one/blob/eef6eb5185fa0ea7e676a042aafcb1e8eced1c7c/SKILLS-CROSSLINK.md).
