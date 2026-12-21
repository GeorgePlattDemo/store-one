# Scan-to-Build | Independent Store nodes

Store governing requirements · 12 December 2026

Repository path: `GeorgePlattDemo/store-zero/docs/STORE-NODE-SPECIFICATION.md`
Reviewed Store main: `c2d8df0db11c85213073bb37d44753de453b7a69`
Reviewed System main: `d7422c2c5e0dc315bf3ea8adb3bf5915a32cde98`
System's inspected Store: `10d36c09ff6e0dac3c098a004821efea81a2b58d`

## N1. Purpose and authority

A yard must be able to sign in, select its location, enter its own stock, choose work it can offer, attach restrictions and charges, preview exactly what customers will see and publish without editing software or constructing a catalog file. Customers should be able to ask the same question of two yards and see why each answered as it did. A yard may supply material alone, conventional services, a subset of registered work, other services or a combination.

This specification governs requirements for future enrollment, administration, publication, addressing, service matching and attributed answers. Follow System’s [coordinated implementation roadmap](https://github.com/GeorgePlattDemo/new-system/blob/main/docs/STB-REVISED-IMPLEMENTATION-PLAN.md) §4 for implementation integrity and §5 for assignments. N-C1 through N-C6 are proposed contracts. Approval of a requirement does not approve a wire format or a pilot policy. The source descriptions below identify current behavior. All proposed records, screens, publication authorities and participant routes require separate implementation approval.

Apply System `docs/DEFINITIONS.md` for shared meaning and `docs/commercial-sequence-template.md` for source events. Apply Store `docs/STORE-ZERO-SPECIFICATION.md` §§1–6, 9, 15, 20.2 and 23 for manufacturing and evidence, and `STORE-ZERO-MASTER.md` §§3–6 and 13 for implementation and economics. This is a companion to those documents. It neither replaces the Zero specification nor introduces another evaluator. The service schedule in N9 constrains the Store side of existing System IDs. System retains ownership of customer labels and common meaning.

### N1.1. Non-negotiable distinctions

- A location is an independently addressed source of assertions. A business may operate several. Product vocabulary, native SKU, dated stock, inventory reservation, seller offer and accepted order have distinct identities.
- Each Store answers the complete admitted manufacturing job. System owns the customer's meaning and preserves the original answer. AI may help describe a need. Neither System nor AI may invent supply, split work automatically, choose a substitute, price an extra or override a refusal.
- The complete requested outcome includes every required service and unresolved obligation. A manufacturing Q alone never establishes full fulfillment. A service may require separate action even when manufacturing is supportable.
- A declaration indicates willingness. Technical representation requires an approved contract. Modeled work requires a registered configuration. Validated equipment requires independent evidence for the specific installation. Physical operation requires separate current local authority. No administrative choice advances those evidence levels.
- Preserve Zero as the fictional reference location, its existing behavior, release, source digest rule, simulator, catalog, mark-on, machine model, proof and refusal tests. The first participant trial uses separate synthetic profiles. No real seller commitments, requests to live yards or physical work.

## N2. Yard-facing administration

The initial usable interface must support direct manual entry in ordinary yard terminology. Display the location and whether the user is viewing a draft, preview, current publication or history on every screen. No customer can see private costs, draft counts, staff notes or unpublished rows. A read-only customer preview shows exactly the information that will be released.

| Screen | What the yard sees and changes | Required validation and action |
|---|---|---|
| Locations and people | Business, branch name, contact, pickup location, hours, time zone, closure dates, service area, supported currency, roles and suspension switch | Verify authorized administrator and location membership. Assign immutable nodeId. Do not infer service from business type. A new location begins unpublished. |
| Stock | Searchable native SKU grid, material mapping, actual and nominal dimensions, count source, on-hand, allocations, price, last count and expiry | Add a row without developer help. Show net available, missing facts, stale badges and conflicts. Permit suspension of one SKU. Never interpret blank as zero. |
| Processing | Material-only, conventional work, approved equipment registrations and eligible operations with stock restrictions | Show approved maximums read-only. Permit narrower limits and pauses. Explain unavailable combinations. Unsupported equipment remains pending review. |
| Additional services | The same nine groups and 62 IDs as the customer form. Show disabled, active, review-only and temporarily unavailable services, required customer facts and common project-specific options | Select a service, enabled variants, eligible material and targets, quantity unit, restrictions, evidence, fee treatment, lead time, capacity and exceptions. Preview a customer request and the exact refusal when outside scope. |
| Rates and terms | Retail prices, authorized pricing basis, rate units, labor minimums, recovery assumptions, separately billed work, included work, cancellation, expiry and fulfillment policies | Require effective dates, currency, rounding, inclusion and allocation basis. Reconcile overlapping charges. Keep internal policy and customer-facing amounts separate. |
| Fulfillment | Pickup methods, windows, handling limits, delivery zones, access, preparation times, capacity, custodian requirements and exclusions | Hours do not reserve a slot. Show local times with zone and date. Require a distinct confirmation for any booking. |
| Review and publish | Changed rows, evidence age, validation errors, withdrawn services, previous and proposed previews and affected outstanding requests | Simulate one favorable, one unavailable and one unsupported case with the actual evaluator. Display the consequences. Publish the exact reviewed version atomically or reject it. |
| Incoming work | Per-request scope, unresolved facts, reasons, review queue, deadline, responsible person and current seller decision | Reviewer may request information, decline or provide an attributable disposition. Never silently edit the project or release a machine. Record the changed result separately. |
| History and recovery | Who changed which fields, before/after, reason, time, affected publication and status | Suspend immediately. Restore policy by publishing a new reviewed version. Never rewind stock, holds, orders or accepted records. |

Minimum onboarding: verify one location and publisher, map one native SKU, declare count and validity, establish price, choose only the applicable fulfillment method, preview and publish. A material-only yard needs no machine record. For a cut-package inquiry it must report the unsupported work. Offer a separate materials-only inquiry only after the customer explicitly requests that scope.

Use staff roles of location owner, editor, publisher, service reviewer and auditor. A small yard may combine roles with an explicit publish confirmation. Engineering approval and physical authority remain outside these roles. Before independent access require named authentication, privileged-action protection, server-enforced membership and least privilege on reads, writes, publication, exports and history. Revoke access without deleting history.

## N3. Publication and supply contracts

The following tables define proposed version 1 records. Use closed, versioned records with stable IDs scoped to their owner. Required fields are mandatory unless conditional. Use explicit unit codes, finite numbers, positive dimensions, nonnegative quantities, whole counts for indivisible stock, UTC instants and a named location time zone. Use exact money in currency minor units for commercial records. Keep existing Zero manufacturing calculations and rounding unchanged. Unknown, zero and disabled are distinct.

### N-C1. Location and coherent publication

| Field | Authority and rule |
|---|---|
| orgId, nodeId, displayName, locationRef | Platform verifies the business and unique location. Yard maintains the public description. IDs are immutable and never recycled. |
| status, contact, timeZone, hours, exceptions, currency, serviceArea | Yard declares current location availability, valid local schedules and limits. Closed, suspended or unknown locations cannot promise availability. |
| allowedOrigin, acceptedProtocols, release, sourceDigest, approvedConfigRefs | Trusted operator register only. Never accept destinations, credentials, code revisions or widened models from customer or yard forms. |
| publicationId, nodeId, sequence, priorPublicationId, actorId, source, reason, publishedAt, effectiveAt | Publisher signs in and confirms the exact draft against the prior version. Reject stale writers. Prepare changes privately, then switch one coherent active reference. |
| catalogHash, inventoryVersion, capabilityHash, serviceVersion, pricingHash, termsVersion, fulfillmentVersion, modelId/hash, machineConfigId/hash | Immutable references to applicable records. A genuine no-equipment profile explicitly declares none. No missing version may silently inherit Zero configuration. |
| schemaVersion, publicationDigest | Content digest over the canonical publication excluding its own digest. Authenticate publisher separately. Keep referenced versions resolvable for evidence and replay. |

Accept when a validated draft for one location becomes one identifiable publication. Reject a draft referring to another yard's rates, an expired count represented as current, or an unreviewed base. Failure leaves the previous eligible version intact. Invalidate affected comparisons on suspension. An expired previous publication remains expired.

### N-C2. Stock, price and inventory

| Existing Zero source | Participant input and mapping | Test or restriction |
|---|---|---|
| store, clock, storeSku, offered | nodeId, nativeSku, rowId, rowVersion, enabled, asOf, validUntil, sourceRef | Unique by node plus native SKU and applicable unit. Preserve native spelling. A matching SKU string across yards never joins inventory. |
| form, species, grade, description | Approved material class, species, grade and grading basis, treatment, exposure/rating where required | Map supplier names explicitly. Cannot infer treatment from color or substitute species. No supported mapping means unresolved. |
| nominalT, nominalW, actualT, actualW, stockL_in, sheetW_in, sheetL_in | Yard measurement, unit and normalized dimension by form | Preserve nominal and actual values. Do not use nominal width for finished stock calculations. |
| uom, fastener, satisfiesRequirementIds | Selling unit, package count, part specification, compatibility, mapped requirement IDs | No box-to-piece conversion without a verified factor. Preserve grade, finish, gauge and material restrictions. |
| onHand, allocated, assertions, supplierPath | Count, committed units, count evidence, source ownership, replenishment path and conditional holds | For the trial use onHand minus allocated. Future additional holds subtract only quantities not included in allocated. Supplier availability is separate. |
| list_reference, mark_on, sellingPrice, priceBasis, observationId, listReferenceBasis | Authorized direct retail or approved formula, inputs, currency, effective interval and source | One active basis per unit. Validate computed versus declared amount. Direct retail is a future policy choice. Zero retains 5% mark-on. Never borrow Zero observations. |
| cellFamily, supportedOps, limitations | Approved registration references, allowed subset by row, conventional method or none | Require material, method and feature compatibility. A listing cannot qualify a new machine. |

Accepted example: both yards use SKU 101 with different eligible quantities and prices. Their answers remain independent. Reject an allocation of five from four on hand, an unknown unit or expired assertion represented as available. Show stale stock as needing refresh, verified zero as unavailable and a missing catalog match with its real Store reason.

### N-C3. Processing capability and economic basis

For each node bind equipmentRef, configuration ID and hash, method, evidence level, allowed operations, eligible rows, narrower limits, availability interval and review authority. Only approved profiles may be selected. Evaluate the intersection of job requirements, material, row operations, node restrictions and registered model. Missing permission denies the operation. A conventional process requires its own described scope and seller review unless a deterministic, separately approved rule exists. It may not masquerade as D-001 or S-001.

Preserve the existing planning ledger, workpiece datums, material retention, kerf and clearance, reach, sequence, safe support gaps and sheet tab policy. A bounded pointed spot cannot satisfy a final bore, counterbore or flat spotface. In the reviewed model the saw maximum is 45°, minimum retained length is 24 inches and physical gaps can still remain. S-001 retention must survive the entire modeled route. Additional finishing or removal after release needs separate assignment. Nothing here changes those limits.

Each economic policy has policyId, version, currency, effective interval, source, billing unit, inclusion exclusions and rounding. Where applicable include cost pool components, productive hours, recovery margin, labor basis, minimum, fixed charges and service rates. Verify positive denominators, reconciliation, no duplicate cost allocation and prospective effects on stock selection. Existing Zero uses $120,000 / 600 / (1 − 0.20) = $250 per modeled hourly-billed hour. Time covered by separate panel-cut fees is excluded from hourly billing. Do not bill already modeled loading, release or labeling twice. N10 uses the same manufacturing recovery model for both profiles. Its separate service differences are explicit. New economics require separate owner approval.

Accept a registered subset of square cutting on declared stock. Reject an administrator raising a maximum, adding a machine via a service checkbox, or charging release time a second time. A policy invalid for one location must not alter another.

### N3.1. Independent economic policies

A publisher selects a permitted policy per location and effective publication. For each SKU use either an authoritative retail amount or an approved mark-on against an identified base. Require an explicit basis, units and rounding point. Never mark up an already final retail value again. Map labor and machine-time rates to identified activities, state which costs each covers and apply minimums at their declared scope. Reconcile concurrent activities, included setup and bundled labor before summing. A minimum contributes only the shortfall against eligible charges. Reject overlapping effective rules, unassigned costs presented as free, incompatible currencies and duplicate allocations.

Extend the existing evaluation path. Preserve the policy version, source publication, inputs, selected parent rationale, measured or modeled quantities, allocation, adjustments and rounding trace for authorized replay. Expose permitted explanations without disclosing private costs. Keep manufacturing Q, service line charges and seller terms separately attributable. Preview and publish a price-only or rate-only change at A. With identical reviewed demand and scope, require a fresh A answer under the new publication, reproducible prior A evidence, unchanged B policy and result basis and unchanged Zero control. Check direct retail, mark-on, included work, separate services, minimums below and above threshold and both labor and machine-time policies. This is a separate exercise after N10. No Zero rate becomes a participant default.

### N3.2. Discovery before inquiry

Reuse the OFFERING_LOOKUP path in `src/requests/offering-lookup.mjs` and System’s `src/system/store/published-wire.ts`. Retain the existing searchText request for Zero. For participants add approved destination routing and a versioned read-only projection of one coherent publication. No project or manufacturing manifest is needed. Return node and location identity, publication ID and digest, validity and observation time, matching materials and dimensions, registered processing ranges and restrictions, the enabled service subset with prerequisites and review rules, and fulfillment modes, zones and windows. Disclose completeness by category. A filtered result cannot establish absence outside the filter.

Show source and age beside the options. Suppress private counts, costs, credentials and customer data. Distinguish unavailable, stale, partial, no match and failed lookup. Test two different publications, withdrawal, replay and a wrong destination. System may explain a choice but must obtain customer review for changes and a fresh inquiry for support. Discovery grants no stock or capacity hold, Q, seller offer or authority over the definition. A yard may participate with a validated subset without waiting for every service to be implemented.

## N4. Smallest necessary generalization

| Reviewed Store path | Reuse | Necessary extension and reason |
|---|---|---|
| `src/evaluation/catalog.mjs:10–40,52–115,150–169`, `data/store-zero-catalog.json` | Existing shape, unit checks, evidence and allocations | Keep Zero's required STB-ZERO prefix, fixed mark-on and family lists on its profile. Validate participant native IDs, independent policy and narrower or empty families in the same owner. |
| `src/requests/offering-lookup.mjs:67–109,126–149`, `src/requests/store-request.mjs:86–103` | Deterministic search, supplied catalog support | Bind that node's observations. Return a public projection. No private costs, cross-node source data or implicit Zero fallback. |
| `src/service/server.mjs:32–61,96–184` | Health, transport, digest and handler | Resolve one authenticated location, one release and one publication per attempt. Keep mutable publications separately identified from executable content. |
| `src/requests/store-request.mjs:30–39,58–120` | Shape, manifest, fresh evaluation and receipt | Use the identical registered context for the calculation and authority record. The present authority helper loads configuration separately. Preserve strict four-field manufacturing admission. |
| `src/evaluation/engine/store-manufacturing-core.mjs:116–169,243–246,516–541,868–978` | One planner, material search, cumulative stock, occupancy and Q | Supply the chosen model through every check including the current default angle lookup. Never relax the Zero validation gate. Per-evaluation stock accounting creates no durable hold. |
| `src/machine/configuration.mjs`, `src/contracts/job-packet.mjs:130–147`, `src/machine/lowering.mjs:6–33`, `src/machine/evidence.mjs:12–39` | Registered model, exact packet verification and virtual replay | Keep participants out of existing Zero packet and machine routes. Any later participant packet needs explicit location and publication binding through independent verification. |
| `src/contracts/commercial-sequence.js:7–12,55–89`, `src/requests/commercial-request.mjs` | Shared sequence, roles, expiry, causality and idempotency checks | Existing simulation has no durable seller, financial or stock effects. Add authenticated source records only after separate approval. |

The proposed administrative screens, publication store and service resolution belong within the Store responsibility. Use the same validated publication path for manual entry, spreadsheet and later inventory integration. No participant fork or second manufacturing engine.

## N5. Existing customer form and project-specific evidence

Paths in N5 are relative to System. Preserve the common form. `public/live/system-build-current.html:28` loads `public/live/stb-additional-services.js`. Lines 4–16 declare nine groups and exactly 62 distinct IDs. Lines 45–80, 89–130 and 155–175 maintain a per-project set in memory and sessionStorage under `stb-addl-svcs-review-v1:<project>`, mount once, show exclusions before decision and expose `STBAdditionalServices.list()` and `.selection(project)`. The version is `STB-ADDL-SVCS-0.1`.

Every N9 row is currently an ID-valued checkbox with its displayed label. The words “grit,” “coats” or “room” in a label are not captured parameters. The common menu does not submit, price, accept, assign or durably bind these choices to a project revision. Selection is planning only. Closing the panel preserves choices. A prior session selection is never consent to submit a new request.

| Project key | Current common menu anchor in anchor() at lines 81–87 | Decision exclusion host at lines 47–53 |
|---|---|---|
| start-own | .workline containing #stb-bench-workline in the child | .start-own-terms-host in the parent |
| alcove | #alcove-config #shelves | .alcove-terms-host |
| window-seat | #s-bench .ctl > #ctlcol | #s-request |
| outdoor | #s-build [data-knob="SIZE"] | #s-call |
| playhouse | #playhouse-machine #s001-tool-controls | .s001-terms-host |

Each exclusion uses the corresponding call step. The separate registered component tool has no anchor in this list. Do not claim service integration by testing it alone. Reuse the existing menu, with inline detail fields only for applicable selected services. Show unavailable choices with reasons when comparing yards. Never silently uncheck a request during a node switch.

### N5.1. Alcove's ten existing choices

`public/live/system-build-base-8d8a9dd.html:660–661` initially selects the first option in each row. `public/live/system-build-current.html:1672–1680,1824,2026–2027` reads #decisionRows at the Store stage. `alcoveScopeRequests()` carries kind, label, selection, UNRESOLVED and YARD_OR_CUSTOMER_DECISION_PENDING. `public/live/stb-terms-flow.js:108–112,153–185,323–328` and `stb-demo-commerce.js:28` retain those rows as extras. Changing a choice retires the prior simulated offer. No default constitutes a paid service request.

The following table governs normalization. A mapped ID inherits N9's inputs, unit, price, eligibility and fulfillment rules. Distinct policies remain named requirements. Do not manufacture an exact match where none exists.

| alcove-choice suffix and field | Existing options | Proposed mapping and missing information |
|---|---|---|
| 01 Edge condition | As cut / Deburred / Sanded 150 | As cut adds no process. Deburred needs a reviewed edge method. Sanded 150 proposes B01 at grit 150. Identify edges and fit limits. No implied radius. |
| 02 Shelf-pin boring | Class default / Adjustable columns / No bores | Compare to actual confirmed features. Changed bores require definition review, locations, depth and support. D01 is no automatic substitute. Never drop existing spots. |
| 03 Hardware pack | No added pack / Yard-sourced pack / I supply my own | D05 for counting only. New purchased items require an item-line revision. Customer-supplied items require explicit assignment and fit responsibility. |
| 04 Labels | Labels only / + Assembly sheet / + QR to record | E01 plus E07 or E08 as chosen. Identify parts, document version, access and incremental work beyond modeled labeling. |
| 05 Finishing | None — raw / Stain + clear | Latter disabled at baseline. Future F01 needs separate stain and clear specifications, compatibility, faces and coats. No automatic enablement. |
| 06 Offcuts | I take them / Disposal / Leave for remnant rack | C05, C06 or an expressly agreed title transfer with lot, owner and receipts. Rack retention grants no implicit credit. Respect confirmed return rules. |
| 07 Packaging | Loose on cart / Banded / Boxed | Cart is a handling option. Banded maps to A04 strap. Boxed requires a declared box policy and package size, not assumed protective crating. |
| 08 Handoff | Pickup / Pickup later / Curbside / Through the door | Clarify A01 or A02 and any A03 hold. For delivery select A06 curb or inside and obtain zone and access. Curbside pickup versus delivery must be resolved. |
| 09 Who collects | Me / Named agent / My contractor | Fulfillment recipient policy, per order. Seller verifies authorization at custody. No implied fee or authority from a name. Keep personal details out of comparison. |
| 10 If something is out of stock | Ask me first / Wait for stock / No substitutes | Seller stock-response policy, per job. Return shortage, review or proposed timing. No automatic substitution, hold, restock promise or charge. |

### N5.2. Outdoor and Window Seat

| Source control and present meaning | Required conversion and yard answer |
|---|---|
| Outdoor Store step `public/live/stb-outdoor-picnic-0.4.html:505–513,1310–1346,1377–1380,1453–1455`. Sanding, cart pickup and palletized. Cart and pallet are alternatives. | Sanding requires B01, B02 or B03 clarification and affected surfaces. Cart pickup needs pickup timing plus declared cart handling per order. Palletized requires A04 pallet variant. Preserve exclusivity. Resolve repeated selections once. |
| Outdoor serviceRequest(), selected.sanding and selected.handoff, linked fabrication ID and digest, separate evidence hash | Current CUSTOMER_SERVICE_REQUEST_NOT_SUBMITTED has no seller receipt or price. A pending choice blocks checkout. Preserve that gate until approved resolution. A hash is no submission. Never add work retrospectively. |
| Window Seat Intent `public/live/stb-window-seat-0.9.html:660–661,713–716,918–962,994–996,1745–1746`. KEPT_ASKS label, inspect, bundle, pack, other | Label every part → E01. Inspect the finished sizes → G01 all. Bundle by module → A05 with module IDs. Pack and protect → clarify A04, A10, F05 or F07. Other requires otherText and human classification. |
| Window Seat kept-asks count and KEPT · NOT SENT status | Bundle begins selected. A count does not identify the work. Carry actual keys and targets after explicit review. A blank Other remains blocking. Never infer a priced line from retained context. |

When two controls express the same request, retain both source references and one agreed line. Compare service ID, exact variant, target set, quantity, timing and fulfillment method. Merge only identical confirmed scope. Contradictory alternatives require an explicit choice. Do not merge two intentionally distinct operations or charge the same one twice.

## N6. Contract N-C4 — request, declaration and match

Use one shared semantic ID for each N9 row. System remains the owner of the customer vocabulary. Store publishes supported IDs, versions and rules. A changed meaning requires a new compatible version or new ID. Never recycle an ID. Validate the published list against the actual System list in conformance tests. No second hand-maintained customer menu.

| Source | Proposed field | Validation and return |
|---|---|---|
| System review | schemaVersion, projectId, definitionRevisionId, demandHash, manifestHash, scopeRevision, scopeDigest | Bind the exact manufacturing scope and a separately versioned service set. Compute the digest before adding its own value. Increment scopeRevision on service-only changes. |
| Existing checkbox or project option | lines[].lineId, serviceId, vocabularyVersion, sourceRefs, variant | Stable unique line ID, canonical service or named policy, source control and option. Preserve unclassified requests for review. |
| Customer | targetIds, quantity, unit, options, requestedWindow, fulfillmentRef | Resolve target IDs against the confirmed definition, job or package. Apply N9 fields. Distinguish requested quantity from seller-verified billable quantity. |
| Customer | need, assignment, consentRef | Explicit REQUIRED, OPTIONAL or PLANNING_ONLY. A plan is never sent. Missing priority needs clarification. Assignment uses applicable System secondary-work terms. No automatic reassignment. |
| Yard | nodeId, publicationId, serviceId, ruleVersion, enabled, variants, permittedUnits | One effective declared rule per location, variant and range. Enabled requires complete policy. An authoritative complete list distinguishes absence from a failed lookup. |
| Yard | requiredInputs, eligibleTargets, compatibleMaterials, limits, prerequisites, conflicts, method, registrationRef | Reject unsupported combinations and conflicts. Physical changes require definition review. A customer note cannot extend an envelope. |
| Yard | capacityBasis, effectiveFrom, validUntil, leadTime, calendar, coverage, reviewMode | Availability requires an effective rule, eligible target, timely evidence, location and sufficient capacity. No capacity evidence means review, never a promise. |
| Yard | chargeBasis, unitRateMinor, currency, minimumMinor, roundingRule, inclusionRef, reviewRole | Use the row's proposed billing basis. Approved formula only. Included or waived needs evidence. Unknown has no amount. Identify who may approve exceptions. |
| Store or authorized reviewer | lineId, serviceId, ruleVersion, status, reason, missingFields, approvedVariant, billableQty, unit, chargeDisposition, amountMinor, currency, validUntil, assignment, evidenceRef | One answer per submitted line. Preserve the original need and values. Never present a different variant as accepted. |
| Seller and fulfillment source | offerRef, obligationId, targetIds, responsibleParty, dueWindow, completionEvidence, exceptionRef | Create an obligation only after applicable agreement. Keep quoted, assigned, performed, inspected and handed off distinct. |

An unselected option is absent. An expressly declined option remains in history. Terms such as “standard” require an identified rule. All customer corrections produce a new attributable scope or definition. Do not append opaque service comments to a manufacturing demand.

Positive: one required E07 printed cut list, one copy of the confirmed revision, with an enabled matching print rule. Negative: the same request duplicated by Alcove's assembly sheet is not identical unless document type and version match. An unmatched line, ambiguous target or mismatched unit prevents complete coverage. Accept only if every submitted line is answered once and all source references survive reconciliation.

## N7. Contract N-C5 — addressing and comparison

Choose one or more named locations explicitly. Show what will be transmitted. Do not distribute private source material or exact addresses where a service zone suffices. Use approved server routing, authenticated endpoints, finite timeouts and bounded concurrency. Initial testing may use isolated local processes. A directory is optional. No automatic allocation, cross-yard split or gateway pricing.

| Layer | Required contract |
|---|---|
| Zero | Existing System routes, inspected pin, exact four-field manufacturing body and existing receipt checks remain untouched. Do not claim that a System-added label is Store-issued evidence. |
| Participant | Proposed System POST `/api/nodes/{nodeId}/job` routes to an approved participant endpoint `/v2/requests`. Negotiate participant protocol 3 explicitly. No fallback to Zero on failure. A future offering lookup is separately scoped and carries no manufacturing Q. |
| Request | Closed outer fields protocolVersion, expectedNodeId, attemptId, inquiry, serviceScope. inquiry is exactly requestType, requestId, demand, manifest. serviceScope contains N-C4 and may have zero lines. Target pin and allowed source are server-owned. |
| Evaluation | Check node identity and release before dispatch and receipt. Resolve one publication at start. Run existing admission and planner on the unchanged inquiry. Match N-C4 lines against that publication. No caller-supplied rates or model. |
| Reply | protocolVersion, nodeId, attemptId, publicationId, publicationDigest, release, sourceDigest, evaluatedAt, manufacturing, serviceLines, coverage, sellerTerms or absent, nodeReceipt. Preserve the underlying Store response and exact bytes. |
| nodeReceipt | Bind request byte digest, requestId, definitionRevisionId, demandHash, manifestHash, scopeDigest, nodeId, attemptId, publication identity, all N-C1 version references, release, sourceDigest, evaluation time, applicable manufacturing receipt hash, status and service result digest. Hash canonical receipt fields excluding the receipt hash. No fabricated manufacturing receipt for a pre-evaluation rejection. |
| Verification | Verify identity, transport, release, protocol, source, snapshot references, timestamps, request linkage, complete line set, calculation and receipt under the applicable contracts. Existing System `src/system/store/interpret.ts:22–65,82–107` is strict. Do not insert fields into receipt 2. |
| Currentness | Index by project, definition revision, scope revision, node and attempt. Check expiry at display and decision. Newer edits supersede prior applicability. Unknown versions and mixed snapshots fail closed. Retain history, never reuse a whole cached answer. |

Manufacturing demand and manifest must match across nodes. Request IDs and receipts differ. A location-specific item requirement must stay intact. If it cannot be mapped without changing meaning, report the limitation. A layout, substitution or different section proposed by a yard is an explicit alternative requiring new review. Never overwrite the originating job.

Positive: distinct nodes answering the same demand with different eligible parents. Negative: swap receipts or return B's last reply after a new scope. Reject current use, keep evidence and leave A unaffected. A timeout is no verified response. Retry evaluation with a new attempt. A seller operation with uncertain acknowledgment requires reconciliation under its original idempotency key.

### N7.1. Proposed validation profile and approval boundary

Before implementation approve closed schemas, size and precision bounds, vocabulary versions, canonical test vectors and authentication policy on both sides. These rules constrain that decision.

- Protocol version is integer 3 on this proposed path only. Objects have unique known keys. IDs and references are opaque nonempty strings. System owns project, definition revision, scope revision, request, line and attempt identities. Store owns node, publication, rule and evaluation evidence. Seller owns terms and obligations. Bind a fresh attempt to each destination and retry. A service-only change advances scopeRevision (positive integer), preserves reviewed manufacturing meaning and requires a new evaluation. A controlling change requires a new reviewed definition, manifest, scope and answer. Preserve protocol 2 identity rules inside inquiry.
- Use booleans for flags, UTC RFC 3339 timestamps with exclusive expiry, explicit units, positive integral counts, exact decimal strings for fractional measures and integer minor units with ISO currency for money. Credits require a separately typed adjustment. Never coerce display text. Use exact N6 need, N8 status, coverage and charge enums. No null, blank or inferred zero for unknowns. Preserve absent conditional values and record unresolved reasons explicitly.
- Require N7 request keys and N6 review fields plus a lines array. Each sent line needs unique identity, service and vocabulary identity, source references, need and applicable targets. Require variant, options, unit, quantity, window, assignment and consent where the selected rule demands them. Keep missing inputs visible. Exclude planning lines from transmission and hash only the submitted projection. Validate authoritative enabled declarations against N6 and N9. Unknown eligibility never grants support.
- For evaluated replies require all N7 reply fields except conditional sellerTerms. Require one result per submitted ID with matching service, status, reason, disposition and evidence. MissingFields must identify input gaps. Supply rule and variant where matched, quantity and unit when billable, validity on availability, amount and currency for separate charges, authorizing evidence for inclusion or waiver, reviewer for referral and fulfillment references only where applicable. Reject missing, additional, duplicate or mismatched results. Reject malformed envelopes before evaluation. Retain the error separately without fabricating lines, coverage, Q or receipt.
- Preserve native hashes, encodings and exact request bytes. For new semantic digests propose SHA-256 (lowercase hexadecimal) over UTF-8 RFC 8785 canonical JSON of the identified versioned projection, excluding its own digest and signatures. Preserve ordered arrays and specify stable ID ordering for sets before hashing. Bind service results including coverage to the receipt. Test key reordering, units, duplicates, changed target, tampered fee and cross-node replay. A digest proves neither sender identity nor authorization. Authenticate endpoints, publishers and reviewers separately.
- Archive original bytes, versions, validity, approvals and verification result subject to approved retention and access. Historical verification uses the recorded context. Require fresh current authority, publication, scope and evaluation for new reliance. Resolve version negotiation, exact projections, replay windows, clock tolerance, key rotation, error envelopes, retention and disclosure before accepting participant traffic.

## N8. Contract N-C6 — disposition, money and fulfillment

Return manufacturing status and reasons exactly. A complete supportable Q is a budgetary manufacturing amount. Missing material, unavailable stock, unsupported operations, unresolved evidence and transport failure have separate causes. Never price a favorable subset as the complete job.

| Proposed service status | Meaning and effect |
|---|---|
| NOT_OFFERED | Authoritative publication lacks or disables this service or variant. Show the requested line, location and reason. |
| INELIGIBLE | The yard offers the service but the material, target, access or combination fails a declared restriction. |
| UNAVAILABLE | An otherwise eligible service lacks capacity or availability for the requested period. Show an alternative only as a proposal. |
| NEEDS_INPUT | State missing details. Keep the request open. |
| REVIEW_REQUIRED | Named reviewer must resolve evidence, method, fee or timing. No inferred amount. |
| DEFINITION_REQUIRED | The requirement could change geometry, material, operations, fit or other controlling facts. Return through A8. No automatic mutation. |
| AVAILABLE | An eligible current rule and known charge treatment support this request. State validity. This creates neither a hold nor an accepted obligation. |
| DECLINED | The yard explicitly declines the identified request. Retain its reason and scope. |

Check controlling changes first. After verifying the publication, check declared coverage, required fields, eligibility, current capacity and price or reviewer decision in that order. Preserve secondary reasons. Missing or stale publication evidence precludes an authoritative NOT_OFFERED finding. For failed manufacturing, mark any informational service answer conditional and never claim readiness.

Coverage is BLOCKED for a controlling change or failed required manufacturing, INCOMPLETE for any required unavailable or unresolved service, and COVERED only when required manufacturing and every required service are supported. Show all excluded optional work explicitly. An unanswered optional item remains visible. Obtain an explicit narrower scope before a customer proceeds without requested work. COVERED describes evaluated scope only. Seller offer, allocation and completed fulfillment are separate.

Use the existing seller dispositions INCLUDED, SEPARATE, WAIVED, UNRESOLVED and OUTSIDE_SCOPE. INCLUDED requires a documented inclusion basis. SEPARATE requires a known, itemized amount and currency. WAIVED needs explicit seller authority and no incremental charge. UNRESOLVED has no invented zero. OUTSIDE_SCOPE identifies a known exclusion. Availability and price treatment are independent. A required exclusion cannot become complete by changing its label.

Keep manufacturingQMinor, extra lines, taxes, freight, fees, discounts or credits, seller amountMinor, currency, validity, terms, seller and location distinct. Store supplies Q. Seller owns the final total. System displays and checks evidence. The participant trial issues no seller offer. Existing `MANUFACTURING_MODEL_ONLY` simulation may preserve unresolved extras under its contract. A broader offer cannot contain unresolved extras. A decision on a narrow offer never accepts excluded work.

For subsequent fulfillment attach each agreed obligation to its exact node, offer version, definition, scope, targets, method, actor and due date. Record exceptions, inspection and custody with independent source events. Preserve existing role checks, timestamps, expected prior sequence, causal IDs and idempotency. For live stock, the authoritative system must serialize conditional updates and reject overselling. A required reservation follows seller order acceptance in the existing event sequence. Commit both atomically in causal order where required or keep the transaction pending. Expiry releases only the appropriate hold. Never count a hold twice. Without durable reconciliation, stay inquiry-only.

Positive: Q remains unchanged when a seller separately prices a cut-list print. Negative: an unavailable mandatory print cannot become a delivered total, be assigned to the customer without agreement, or be treated as free. Accept only with one attributable disposition per line and no premature seller, financial, inventory, completion or machine authority.

## N9. Field-by-field service schedule

This schedule is part of the Store specification. The first column reproduces the exact current checkbox ID and label from System `public/live/stb-additional-services.js:5–13`. All rows share the five locations in N5. Remaining columns are proposed declarations and minimum detail fields. They do not describe installed prices or promises.

For every row apply the N6 service record, N7 location and version checks and N8 status and coverage rules. An absent service on a verified complete publication returns NOT_OFFERED. A temporary shortage returns UNAVAILABLE. Ineligible targets retain the failed restriction. Required gaps block full coverage. The last column names evidence due if agreed, never proof created by checking a box.

- A means automatically calculable only with complete facts, eligible resources, a validated deterministic rate and current capacity. Otherwise require review.
- R means seller review is required. The basis is a proposed way to quote after review.
- D means screen as a controlling requirement before pricing. Where an operation or requirement changes, return through Intent or an existing permitted control, obtain review and fresh evaluation. If formally classified as noncontrolling secondary work, require seller review. Never bill the same operation in Q and as an extra.
- Charge units identify a basis, never a price. Linear and area measurements require an explicit common unit and approved conversion. Each declaration must specify permitted variants and limits. The customer identifies scope and preferences. Store derives billable counts from the confirmed targets where available.


N9 is the sole governing Store schedule. [STB-Service-Crosswalk.csv](STB-Service-Crosswalk.csv) is a derived verification export. Never edit it independently. For each source group in order pair its two-digit ordinal ID and exact System label with the corresponding N9 row. Export group, declaration, customer inputs, review and billing basis and fulfillment evidence verbatim, then the common N5–N8 annotations and source line. Compare all fields and order, fail on a missing, duplicate, renamed or reassigned entry, and reconcile meaning with System before regenerating. A source reorder never authorizes ID reassignment. The nine groups and 62 mappings are a completeness requirement for the schedule, not a minimum offering per yard.

### A · Pickup, packing & delivery

Source line 5. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| A01 Counter pickup — ASAP | Counter hours, eligible orders, readiness cutoff | Pickup location, recipient, earliest time | A per order | Ready notice and counter receipt |
| A02 Scheduled pickup | Slot duration, calendar, order limits | Date, time zone, window, collector | A per slot | Reserved window and collection event |
| A03 Will-call hold | Hold space, maximum days, grace period | Start, end, package count, collector | A per package-day | Hold reference, expiry and release |
| A04 Palletize / wrap / strap | Pallet, wrap and strap variants, load limits | Packages, method, handling restrictions | A per pallet or package by method | Pack IDs and packing confirmation |
| A05 Bundle by assembly | Assembly grouping allowed, bundle limits | Assembly IDs and grouping preference | A per bundle | Bundle-to-part manifest |
| A06 Delivery — curb / inside / room | Curb, inside or room zones, distance, access and size limits | Zone, destination type, stairs, access, recipient | R per trip plus declared access units | Delivery method, recipient and proof of delivery |
| A07 Liftgate / boom | Liftgate or boom availability, rated load and site limits | Load, access, drop location and window | R per visit or equipment-hour | Equipment dispatch and completed handling |
| A08 Load vehicle | Vehicle loading policy, weight and size limits | Vehicle class, load dimensions, contact | R per load | Loading disposition and custody |
| A09 Returnable pallet / crate | Returnable container types, deposit and return period | Type, quantity and return preference | R per container with separate deposit | Asset IDs, return and deposit settlement |
| A10 Protective crating | Crating sizes, protection and handling standard | Part set, destination and protection level | R per crate plus materials | Crate contents and condition |
| A11 Delivery time window | Eligible delivery zones, available windows, booking cutoff | Linked delivery, date, time zone, window | A per confirmed window | Appointment reference and delivery time |

### B · Sanding & preparation

Source line 6. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| B01 Sand cut ends / edges — grit | Grit list, end and edge methods, permitted removal | Part IDs, ends or edges, grit and fit limits | D per linear foot or end | Treated edges, grit and fit review |
| B02 Scuff-sand surfaces — grit | Compatible surfaces, coatings and grit limits | Faces, material, current finish, grit | D per square foot | Scuffed area and surface condition |
| B03 Full sanding — faces / grit | Permitted faces, grit sequence and stock loss | Face IDs, final grit, thickness tolerance | D per square foot per pass | Face and final dimension check |
| B04 Break sharp edges — 1/16 / 1/8 | Permitted edge profiles and dimensions | Edges, 1/16 or 1/8 in, radius versus bevel, datum | D per linear foot | Approved profile and measured result |
| B05 Remove mill marks / snipe | Removal limits, minimum remaining section | Defect areas, required final sizes and limits | D per part or labor-minute | Defect disposition and final sizes |
| B06 Remove grade / pencil marks | Allowed markings, traceability and removal restrictions | Which marks, permission and affected faces | D per mark or part | Preserved grade evidence and removal log |
| B07 Raise grain and re-sand | Material suitability, wetting and drying policy | Surfaces, grit, finish and fit limits | D per square foot per cycle | Drying and sanding inspection |
| B08 Vacuum / clean parts | Dust cleanup methods and excluded contaminants | Parts, required cleanliness and packaging | A per part or batch | Cleaned batch and exceptions |

### C · Panels & sheets

Source line 7. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| C01 Remove tabs — snap / trim / sand | Post-release tab methods and supported edges | Tab IDs, snap, trim or sand, final condition | D per tab | Separate release, tab disposition and edge inspection |
| C02 Remove onion skin | Eligible panels and secondary release process | Skin locations, thickness and final part requirements | D per panel or linear foot | Release record and final dimensions |
| C03 Edge band — veneer / PVC / wood | Band material, thickness, adhesion and finish limits | Edge IDs, veneer, PVC or wood, finished width | D per linear foot plus band | Band identity and finished size |
| C04 Fill plywood-edge voids | Filler compatibility and defect limits | Edges, void size, acceptable appearance | D per void or labor-minute | Fill and surface inspection |
| C05 Keep / label offcuts | Return rules, minimum usable size and label policy | Piece IDs or size threshold, labels and recipient | R per retained piece | Remnant inventory and transfer |
| C06 Scrap / recycle offcuts | Disposal streams, ownership and treatment exclusions | Piece IDs, authority to dispose and material class | R per weight unit or batch | Authorized disposition and disposal record |
| C07 Seal sheet edges | Sealer compatibility, coat count and cure limits | Edge IDs, coating, coats and fit limits | D per linear foot per coat | Product, cure and edge condition |

### D · Holes & hardware

Source line 8. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| D01 Drill final diameter | Registered final-bore method, material and dimensional range | Hole IDs, diameter, depth, axis, datum and tolerance | D per hole | Bore and depth inspection |
| D02 Deburr / chamfer holes | Permitted hole finishing methods and chamfer limits | Hole IDs, face, method, dimension and tolerance | D per opening | Finished edge and hole verification |
| D03 Countersink / counterbore | Supported seat forms and tool registration | Hole IDs, seat angle or bore diameter, depth and face | D per seat | Seat geometry and fit check |
| D04 Install inserts / T-nuts | Approved hardware, bore and insertion method | Insert or T-nut specification, count, positions and orientation | D per installation plus hardware | Installed item and fit record |
| D05 Counted hardware kit | Kit contents, sourcing and pack conversion | Item references, pieces per kit, number of kits | A per kit for counting only | Contents, source and counted quantity |
| D06 Preinstall hardware | Supported mounting methods and compatibility | Hardware IDs, positions, orientation and fastening requirements | D per fitted item | Installation evidence and inspection |
| D07 Test-fit hardware | Fit criteria, test method and sample availability | Mating components, fit standard, sample count | R per tested pair | Pass, failure or corrective disposition |

### E · Identification & grouping

Source line 9. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| E01 Part labels — tag / pencil / laser | Tag, pencil or laser methods, material restrictions | Part IDs, text, placement and permanence | R per incremental label, laser requires D | Label list and traceability |
| E02 Mark top / face / end | Permitted marking methods, protected surfaces | Part IDs, top, face or end reference and legend | R per mark | Orientation mark record |
| E03 Mark grain direction | Grain verification and marking policy | Part IDs, visible face and direction convention | R per part | Verified grain arrow or exception |
| E04 Number for build guide | Guide versions and numbering format | Guide ID, revision and part-to-step mapping | A per numbered piece | Number-to-step index |
| E05 Bag / label small parts | Bag sizes, contents and separation limits | Item IDs, count per bag and text | A per bag | Bag contents and labels |
| E06 Group subassemblies | Grouping capacity and module sizes | Subassembly IDs and group sequence | A per group | Subassembly packing manifest |
| E07 Printed cut list / guide / answer | Printable document types, paper sizes and copy limit | Cut list, guide or answer, exact revision and copies | A per copy by document type | Document ID, revision, copies and handoff |
| E08 QR / barcode labels | Code standards, access policy and label sizes | Target IDs, allowed destination and access scope | A per code label after destination validation | Code-to-record mapping and access check |

### F · Finish & protection

Source line 10. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| F01 Prime / paint / stain / clear — coats | Coating system, materials, process and cure limits | Prime, paint, stain or clear, color, surfaces, coat count and fit | D per square foot per coat plus supplies | Product, batch, coats and cure record |
| F02 Seal end grain | End-grain products and compatible wood | Ends, exposure, product and coating thickness | D per treated end | Product and sealed-end verification |
| F03 Treat pressure-treated cuts | Treatment compatibility and approved cut-end process | Stock treatment evidence, cut ends and required system | D per cut end | Treatment, batch and application record |
| F04 Back-prime trim | Approved primer, substrate and drying requirements | Trim IDs, back faces, coats and installation clearances | D per square foot per coat | Primed area and cure record |
| F05 Film / slip sheets | Film or slip-sheet sizes and surface compatibility | Faces, coverage and protection method | A per sheet or square foot | Protection applied and package IDs |
| F06 Covered dry staging | Dry storage conditions, capacity and maximum time | Package count, dates and moisture constraints | A per package-day | Location, interval and storage exceptions |
| F07 Wrap finished parts | Wrapping method, finish compatibility and cure prerequisite | Parts, finish, packing method and timing | R per package | Cure clearance and wrap record |

### G · Inspection & quality

Source line 11. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| G01 Dimensions — sample / all | Inspection method, sample plans and measurement capability | Dimensions, existing tolerances, sample or all, lot | R per inspected dimension | Measured results linked to part IDs |
| G02 Check square / diagonals | Squareness and diagonal methods, supported sizes | Reference corners, diagonals, limits and sample | R per assembly or part | Comparison values and deviations |
| G03 Moisture reading | Measurement method, species range and sampling limits | Material, location, count and acceptance range | R per reading | Reading, method, time and location |
| G04 Appearance-selected stock | Selection rules, grade and appearance eligibility | Faces, defect criteria, grain and quantity | D per selected board | Selection basis and identified stock |
| G05 Finished-part photos | Photo policy, permitted storage and retention | Parts, views, consent and recipient | R per approved view | Private image reference and delivery |
| G06 Recorded tolerance report | Report formats, inspection capability and qualification | Features, stated tolerances, sample and required format | R per report plus uncovered inspections | Versioned inspection report and exceptions |

### H · Assembly

Source line 12. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| H01 Dry-fit at yard | Assembly space, compatible joints and fixture capacity | Assembly IDs, sequence and fit criteria | R per assembly or labor-minute | Fit result and disassembly condition |
| H02 Glue-up / preassembly | Adhesive compatibility, assembly capacity and cure policy | Joint IDs, surfaces, orientation and tolerances | D per joint plus supplies | Joint, cure and assembly inspection |
| H03 Knock-down / reassembly marks | Permitted removable marks and sequence conventions | Assembly IDs, matched pairs, placement and method | R per marked pair | Pairing key and reassembly guide |
| H04 Assembly jigs / templates | Supported template classes, materials and limits | Purpose, interfaces, geometry, count and tolerance | D per approved jig or separate job | Separate definition, acceptance and jig transfer |

### I · Paperwork & closeout

Source line 13. Apply N5–N8 to each row.

| Current checkbox | Yard declaration and eligibility | Customer facts and options | Review and price basis | Fulfillment evidence |
|---|---|---|---|---|
| I01 Credit unused material / hardware | Credit policy, title, eligible returns and valuation basis | Original line IDs, owner, condition and quantities | R per eligible unit as separate adjustment | Approved credit reference and reconciliation |
| I02 Recycle packaging | Accepted packaging streams, size and collection limits | Package IDs, material, volume and pickup preference | A per package or declared volume unit | Recycling disposition |
| I03 Finish safety data sheets | Product-document availability, language and revision | Product or finish ID, jurisdiction and format | R per document subject to applicable obligations | Correct revision and delivery evidence |
| I04 Digital job / build records | Export formats, access, redaction and retention policy | Record IDs, permitted recipient, format and scope | A per approved export after access checks | Version, digest and delivery acknowledgment |
### N9.1. Rules across the schedule

Each row inherits a negative test. Remove its declaration, exhaust its declared capacity and omit a required input in separate trials. Expect NOT_OFFERED, UNAVAILABLE and NEEDS_INPUT respectively after the controlling-work screen. For D rows first test the mandatory definition referral, then exercise the service cases with reviewed, eligible secondary work. No unsupported procedure becomes valid through this test.

A01 is not an ASAP guarantee. A11 requires delivery. A02, A03 and F06 may share time but must not duplicate storage fees. C05 and C06 conflict on the same piece. Return-all or customer-owned material cannot be discarded by a fee choice. D05 purchasing new hardware requires the item requirement first. E01–E03 and H03 permanent marking, G01–G03 and G06 new tolerances, H01 changes to joints, and any other new controlling condition override the normal row classification and trigger A8. E07 printing cannot retroactively alter a document. I01 is a financial adjustment outside Q. I03 and I04 must never condition required documentation, safety evidence or existing record rights on a new optional fee.

## N10. First two-node demonstration

Use Start Your Own because it already exposes the common menu. Use the existing manual 16-inch centered SPF specimen as the controlled source. Preserve its two 16-inch braces, 30° face miters, parallel end relation, long-long reference, two centered spots with the confirmed depths, actual workpiece constraints and original manifest. Capture the admitted inquiry from the existing path. Never retype a simplified equivalent or let AI generate the Store body.

Two simulated participants A and B run the same approved candidate evaluator in isolated contexts. Keep the existing pinned Zero path as a separate regression control. This avoids claiming that today's Zero has evaluated a service it never received. The two participant profiles are the entire comparison. Do not modify Zero or send its historical answer as either participant's response.

| Fixture | A — simulated location | B — simulated location |
|---|---|---|
| Material | Construction SPF nominal 2×4, actual 1.5×3.5 in, only 60-inch parent, 3 on hand, 0 allocated | Same required material and section, only 72-inch parent, 2 on hand, 0 allocated |
| Material pricing | Synthetic list $4.00, 5% mark-on, $4.20 per parent | Synthetic list $5.00, same rule, $5.25 per parent |
| Registration | Existing approved D-001 model and all required modeled operations, plus registered longitudinal milling where eligible | Same registered model narrowed to crosscut, limited miter and spot work. No longitudinal milling. Neither yard gains physical authority. |
| Existing form | E07 printed cut list enabled for this evaluated job, maximum two copies, USD 50 cents per copy, current capacity two | E07 explicitly disabled in a complete publication |
| Fulfillment | Pickup only, illustrative printed copy handed over with the parts | Pickup only, no printed copy |
| Scope | Same reviewed job and REQUIRED E07, one copy of the exact cut list | Identical job, target, quantity and priority |

Preflight the actual admitted request and permitted offering operations. If another requirement prevents either parent from working, record the exact refusal and seek a fixture-only decision. Do not change the job, planner, tooling or economics to force the example. Preserve any physical gaps. Use a fixed test clock and eligible count windows.

| Run | Deliberate change | Expected evidence |
|---|---|---|
| N1 | Evaluate both as published | Equal demand and manifest hashes, separate fresh attempts and receipts. Verify selected parents, material extensions and complete independently calculated Q values. A reports E07 AVAILABLE and SEPARATE 50 cents. B reports NOT_OFFERED, no extra amount and INCOMPLETE overall scope despite any valid Q. Neither has a seller offer or payment. |
| N2 | Publish B with zero available eligible boards | B reports actual stock failure with no complete Q. No inventory borrowed from A. A remains supportable. |
| N3 | Restore B stock and remove only SPOT_ON_LOCATION eligibility from its permitted offering | B cannot complete the unchanged required spots. Preserve unsupported-operation reasons. No silent feature removal, substitute hole or partial total. |
| N4 | Restore stock and operation profiles. Exhaust A print capacity while keeping E07 declared | A reports UNAVAILABLE for E07, distinct from B NOT_OFFERED. Manufacturing inputs and Q remain unchanged under the same manufacturing facts. No complete requested fulfillment. |
| N5 | Restore capacity. Customer explicitly changes only copies from one to two | A returns 100 cents separately. B still lacks E07. Scope revision changes, prior composite answer retires, definition and manifest remain identical. No retroactive changes to a prior record. |
| N6 | Separately propose D03 counterbore | Preserve original job and request history. Stop before adding it. Require new definition review, then explicit refusal if unsupported. No changed requirement enters N1–N5. |
| N7 | Swap reply identity, delay one response, expire a count, replay an old publication and interrupt a publish | Block wrong or stale current use. Retain reasons and other node's independent answer. No half-publication or fallback. |

Capture raw inquiry and answer bytes, source and scope revisions, node profiles and diffs, hashes, control screenshot, reasons, material and service breakdowns, timestamps, commercial inactivity and physical blocks. Require mobile and desktop rendering. A separate approved scope accepting a digital copy in place of printing is a new customer choice. Never infer it from B's refusal.

## N11. Lifecycle, integration and readiness

Manual publication comes first. An authorized publisher can withdraw a SKU, pause an operation, close a service window, change a rate prospectively and inspect every resulting difference without developer assistance. Highlight stale counts and outstanding reviews. Never refresh validity simply because a staff member opened a screen.

Spreadsheet import uses the same draft workflow. Require source ID, column mapping, units, row identity, effective time, base version and batch digest. Reject executable content, duplicates, conflicts and invalid rows before publication. No implicit deletion by omission. An identical replay is idempotent. A changed batch under the same ID is a conflict. Report row-level errors.

Inventory integration follows measured need. Begin read-only, define one source owner per field, compare against sampled manual counts and detect sequencing gaps. Quarantine conflicting updates and require explicit reconciliation. Test recovery without rewriting accepted history. Do not promise stock from a nonauthoritative feed.

For supervised participation demonstrate two distinct named yard administrators, their independent accounts and restricted publication rights, audit export, revocation, isolated restoration, concurrent edit rejection and a customer-visible correction. Measure time to enroll, refresh stock and resolve a service exception. Restrict cross-location caches, logs and exports. Prefer managed hosting with location isolation. Independent hosts must meet the same contract, identity and conformance tests.

A demonstration, a usable manual editor, independently administered access, live commercial integration and commissioned physical work are separate approval gates. Current simulated checkout, virtual evidence and accepted packet paths grant no physical execution authority. Any future physical trial requires independent controls, equipment, workholding, clearance, inspection, fault-recovery and local release evidence under Store's governing specification and Program's supervised trial process. Stop at unresolved controls.
