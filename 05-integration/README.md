# Store 1 | Integration and acceptance plan

[Project](../README.md) · [Full source register](../02-governance/README.md) · [Technical assignments](../06-participation/README.md)

Store 1 is the first complete integration target. Stores 2 and 3 are deferred. The checks below are planned and unrun. They organize the work against the [independent Store specification](../03-specifications/STORE-NODE-SPECIFICATION.md) and [coordinated plan](../03-specifications/STB-REVISED-IMPLEMENTATION-PLAN.md). Proposed contracts N-C1 through N-C6 retain their proposed status. No vendor, equipment model, stock quantity or production policy is selected by this plan.

## First transaction

Capture the existing Start Your Own manual inquiry and its manifest from System as required by N10. Carry the original request, revision, material, datum, workpiece constraints, both parts and both spots through every check. Keep an attempt identifier separate from the design revision. Save the supplier, release, inventory snapshot, capability revision, calculation basis, answer and disposition with that attempt.

Use the two isolated N10 fixture locations to test the same Store 1 software. They are synthetic test data. They do not establish the business profiles for Stores 2 and 3. Keep Store Zero separate for regression. Preserve its [published proof](../04-evidence/PROJECT-1-CURRENT-DIGITAL-MANUFACTURING-PROOF.md) as historical evidence of the named configuration.

## Delivery order and required evidence

| Order | Connection or component | Evidence required before marking it verified |
| --- | --- | --- |
| 1 | Independent installation | Install from a clean checkout without a Store Zero checkout, service or downloaded runtime. Run the local compiler, validator and tests offline after dependency installation. Record versions, commands and results. |
| 2 | Yard administration | A yard representative signs in, selects a location, enters stock, services, limits and rates, previews the customer result, publishes and rolls back. Reject an unauthorized location change. |
| 3 | Stock import and business systems | Pass manual entry and spreadsheet import through the same review. Report invalid rows, replay identical batches safely and reject conflicting revisions. Reconcile a read-only inventory feed against manual counts before enabling any writes. |
| 4 | System transport | Use a real local System client over HTTP. Verify health, request, commercial event and virtual evidence behavior separately. Check supplier identity, supported versions, endpoint, freshness and correlation. Reject a wrong supplier, stale answer, malformed response or incompatible release. Recover after disconnect without rerouting. |
| 5 | Material and planning | Select eligible parent stock from the addressed location. Account for defects, allowances, kerf, usable remnants and retained control. Distinguish insufficient information, incomplete search and no feasible plan. Rank only checked plans. |
| 6 | Compiler and independent verification | Trace each confirmed part and feature to stock, datum, tooling, workholding, ordered operations and final inspection criteria. Independently compare the result with the original manifest. Reject an omitted spot, a substituted drilled hole or a changed datum. |
| 7 | Time, price and capacity | Reconcile setup, handling, load, tooling, travel, processing, inspection and unload against the published rate basis. Explain each charge once. Recheck availability when an operation goes offline. |
| 8 | Related services | Trace the actual System selection to N9. Preserve exclusions and work left to the customer. Test consent, referral, recipient acceptance or decline, return of status, inspection responsibility and separate charges with a simulated recipient. |
| 9 | Commercial decisions | An inquiry consumes no stock. Test expiry, explicit holds, recheck, competing buyers for the final board, retries, cancellation and release. Reject acceptance of an equal-price answer for the wrong revision. Reconcile simulated payment and order events with the [event specification](../03-specifications/commercial-sequence-template.md). |
| 10 | Scheduling and handoff | Trace a simulated order through queue, staging, virtual processing, inspection, rejection or rework, pickup or delivery and closure. Identify each responsible party. Keep machine release and real payments disabled. |
| 11 | System selection | Preserve all three entry doors and Store Zero default. Test individual and All Stores selection against the same definition. Report each refusal or unavailable location separately. Preserve the project when switching suppliers. Test distance and scope only against documented data. |
| 12 | Regression and expansion | Replay all five established projects against their identified baseline. Test the four moved and sixteen unchanged alcove marks, cherry refusal and Outdoor Build revision. Add one simulated capability, explain the changed answers, disable it and reproduce the original results. |

## What qualifies as complete

Record each adapter's source and destination, field ownership, units, version, identity, credentials boundary, permitted reads and writes, freshness, error handling, retry policy, recovery test and evidence location. Record unresolved vendor access explicitly. A file import cannot certify a live vendor connection. A virtual replay cannot qualify an installed machine.

For each row retain the exact input, expected result, actual result, software revision, configuration, timestamp and independent review outcome. Track simulated, live-tested, failed and unverified connections separately. Do not declare Store 1 complete while a required connection lacks evidence. Further supplier profiles must be isolated by configuration, stock, authority and records.

## Later observation

The paragraphs and table above are the plan. They are not a completion record. Observations from 23 December 2026, including which single row has a local modeled result and which defects remain, are in [the dated status](../04-evidence/STATUS-2026-12-23.md). That note does not change this plan.

