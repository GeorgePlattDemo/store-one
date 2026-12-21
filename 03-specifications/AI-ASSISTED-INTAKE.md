# Scan-to-Build | AI-assisted intake

System governing requirements · 12 December 2026

Repository path: `GeorgePlattDemo/new-system/docs/AI-ASSISTED-INTAKE.md`
Reviewed System main: `d7422c2c5e0dc315bf3ea8adb3bf5915a32cde98`

## A1. Purpose and governing boundary

A customer should be able to say “I need shelves that fit this opening,” bring a plan or return to a prior project, and leave with a project definition another person or a participating yard can understand without reconstructing the conversation. Define it once. Nobody downstream should have to redraw it.

This specification governs intended behavior. “Must” identifies an acceptance requirement. A-C1 through A-C4 describe proposed contracts pending detailed approval. See the [coordinated roadmap](STB-REVISED-IMPLEMENTATION-PLAN.md) for increments, decisions and required evidence. The first exercise in A10 limits one implementation only. References to application behavior describe the reviewed revision. No part of this specification authorizes changes, transactions or machine operations.

System owns interpretation, the definition and the record. The customer owns the desired outcome and confirms controlling choices. A qualified source must resolve matters assigned to it. The assistant may explain, retrieve approved tool descriptions, identify omissions, propose values or questions, and organize evidence. It cannot confirm, grant a new operation, approve fit or suitability, declare stock, select a seller, send an inquiry, set Q, waive a refusal or release work.

`docs/DEFINITIONS.md` remains the sole common vocabulary. Apply its current behavior, interpretation rules and shared terms, including Knob, Review record and Secondary work option. Apply `SYSTEM-MASTER.md` §§2, 8–10, 13–15 for the actual workflow and `docs/commercial-sequence-template.md` for commercial acts. Store owns the accepted demand shapes and evaluation. A conflict stops the affected transition for owner disposition. A permissive implementation cannot settle it.

## A2. Entry points and continuity

| Entry | Reviewed behavior or boundary | Required assisted behavior |
|---|---|---|
| New User, Returning User, Professional | Shared Home and common rules. User 1 is a demonstration identity. | Offer an optional helper with the same authority at every entry. Explain what will be sent before using a provider. Never require a chat or a new account for an existing manual demonstration. |
| Idea | Unnumbered context. A source may be illustrative. | Ask about outcome, location, fit, pieces wanted, measurements already known and work the customer expects to do. Allow stopping with open questions. |
| Start Your Own | Opens at Intent with a crossed-brace specimen. Idea remains accessible. | Preserve that path. Offer an explicit blank start if approved. “Start from Scratch” designates a proposed blank experience. No separate installed route was verified. A blank start inherits no brace geometry or prices. |
| Existing project tools | Alcove, Window Seat, Outdoor, Playhouse and Start Your Own use published page logic. | Recommend tools by required result and explain unmatched requirements before selection. Keep all competing interpretations until the customer chooses. Do not convert a plan just because one tile resembles it. |
| Registered component tool | Separate public tool for Display stand components. | Use the existing registration, input descriptions and review surface. Never promote private or reference recipes into public tools. |
| New project | A proposed definition may exceed published tools. | Assemble parameter, component and feature proposals under A4. Allow saving a partial record. If no approved rule can represent the result, identify the missing rule and stop manufacturing admission. |
| Saved, shared or imported | Published library work opens read-only. Make changes creates a working copy. | Verify source version, integrity, access and compatibility. Copy as a new project with parent attribution for edits. Never copy an active quote, acceptance, provider conversation, seller commitment or physical authority. |

The application must work when assistance is declined, unavailable or withdrawn. Returning from assistance must restore the user's last deliberate manual values. Switching a project or account must clear the active draft binding and must never transfer pending suggestions to the next project.

### A2.1. One builder with three entry methods

At Intent offer “Suggest controls”, “Choose controls” and “Edit suggestion”. The first uses the stated outcome and sources to propose a tool. The second lets the customer select targets and relationships without AI. The third opens the same editable proposal with reasons and unresolved facts visible. Permit switching methods without losing edits or changing the downstream contract. Guide inexperienced users by result and offer a detailed component view to professionals. Both views expose the same constraints, effects and open issues. No proficiency setting grants authority.

### Published guide and intake boundary

The landing describes the intended capture, definition, selection, Store answer, confirmation, making and building sequence. The three introductions let customers choose help before opening a project: New User lowers the specialist barrier, Returning User emphasizes reuse and fresh Store answers, and Professional emphasizes direct evaluation of defined parts and no downstream redrawing. Each of the two forward buttons has one short explanation beneath it. The shared Home remains visually the same for either choice, with no Helper panel or enable control; the preference carries into the project workspace. Returning User retains the separate functional device-saved-project route; inactive sign-in and import buttons are not shown on the entry pages. No import or authenticated account capability is implied. Provider availability is disclosed in the invoked assistance interface, and simulated manufacturing and commercial status remain explicit at their relevant stages. The landing describes the intended workflow, not commissioned production. Everyone uses the same controls and records. No model is needed to enter, change a permitted value, obtain a fresh Store answer or make a customer decision.

| Responsibility | Current implementation and boundary |
|---|---|
| Entry and preference | `src/routes/index.tsx` opens `public/live/system-build-current.html`. Under `public/live/`, `system-build-base-8d8a9dd.html` supplies the choices. In `system-build-front-door-0.5.html`, both invoke `canonicalShow`. `STBGuideScope` exposes the door, enabled state, demonstration account and open project key. The choice lasts through in-app navigation outside saved project records. The component route checks the tab's `stb-manual` session flag when available. No account-wide preference is stored. |
| In-place assistance | `public/live/stb-helper.js` attaches `installSTBHelper` to the active Build Guide. Both entry choices leave the shared Home clear; the existing developer/reviewer rails in project workspaces retain contextual help. Use “Enable STB Helper” within a project. Collapse or press Escape to clear the question, or use “Turn off Helper” to disable guidance. Neither action cancels a Store inquiry or discards the project. Local “Ask” matches topics and “Store answer” reads the current result. Neither calls a model. |
| Project facts | The callback in `public/live/system-build-current.html` checks User 1, active page, same-origin guide, tile membership, saved project key when present, and applicable frame, stage and revision identities. A verified project supplies available dimensions, unresolved fields, parts and separate planning selections. Up to eight visible controls describe the screen. Only Intent establishes controls and only the customer changes them at the Bench. |
| Store facts | Use `readBoardRevision` and `readBoardView` for Start Your Own, `alcoveCurrentAnswer` and `s001CurrentAnswer` with their supportability gates for Alcove and Playhouse, and `guideResult` in `public/live/stb-window-seat-0.9.html` and `public/live/stb-outdoor-picnic-0.4.html` for the other frames. Explain available status, refusal reasons and totals only for the current result. Missing evidence stays unavailable. A requested finished feature, a registered operation, a separately requested service and work left to the customer have distinct dispositions. A pointed spot cannot establish a finished bore. |
| Price comparison | `keepBoardComparison` retains two board summaries in memory across different revisions with distinct requests at the same pin. It ignores duplicate receipt hashes. The active receipt must match before `compare` can describe changes in material, machine service and Q. Switching projects clears the summaries. They cannot supply a new price or admit work. |
| Separate proposal | The guide link opens `public/live/component-tool.html#assist-panel` in a separate tab without importing the active job. In `public/live/component-tool.mjs`, the customer edits the proposed fields, prepares the six parts, reviews and confirms before the existing inquiry action. `reviewMatches` guards that action. Discard restores manual entry. The draft also expires after 30 minutes idle. Turning off the original guide does not discard this separate draft. |

#### Provider interface and verification

`src/routes/api/intake.ts` owns the same-origin `/api/intake` route. GET checks policy and availability without transmitting a question. `registration` checks Store health against `src/system/store-candidate.ts` for release, protocols, configuration identity and hash, registered request types and absence of physical authority. Registration alone cannot qualify a job. The existing Store evaluator controls D-001 and S-001 eligibility, refusals and price.

- Guide requests use `startRemote` in `public/live/stb-helper.js`. After preview and explicit consent, `guide` sends the question, door, selected screen and Store facts prepared by `evidence`, and registration release, request types and physical restriction. The session identifier and request nonce stay between browser and System. The server checks allowed keys and bounds. Browser facts have no authority. The provider may order up to six distinct supplied evidence keys and select a clarification code. A comparison requires Store evidence. The browser renders its own text and checks the nonce, mode, release and current question and project snapshot. Changes invalidate pending guidance. A failure leaves local guidance available.
- Component requests use `suggest` with the separately consented description as model input. The pilot limits text to 350 UTF-8 bytes, with a 1,500-byte serialized request check and 350 output tokens. These byte checks differ from the proposed A9 token policy. `allow` limits attempts to two per draft and 20 per process per hourly window. `validate` locates exact source quotations, retains unclassified material and invokes `intakeWorkspace` in `src/system/intake.ts`. The model cannot write the definition or submit an inquiry.
- `config` requires server-only `STB_INTAKE_API_KEY` and `STB_INTAKE_APPROVED` for live use. `guideEnabled` also requires `STB_GUIDE_APPROVED` for live guide requests. Leave all three unset for independent testing. The loopback-only `STB_INTAKE_FIXTURE_PORT` selects a synthetic service in tests. `exchange` checks completion, message shape and unique JSON keys before path-specific validation. No model output is executed. Disabling provider access preserves the manual path.

The guide uses an independent opt-in gate in addition to the server-side intake pilot configuration. It reuses the A-II model gpt-6-luna via the OpenAI Responses API with strict structured output, no tools and storage disabled. The deployment default is off. Pilot defaults are 800 UTF-8 question bytes, 200 output tokens, eight seconds and no retry. STB_GUIDE_QUESTION_BYTES, STB_GUIDE_SESSION_HOURLY and STB_GUIDE_PROCESS_HOURLY control separate guide limits (800, 8 and 40). These limits cannot enforce per-person or organization budgets. Require approved identity, spending, retention, deletion and region controls before live use. The browser test exercises synthetic selection, distinct receipt identities, malformed selections and late response rejection. It cannot establish model quality.

Follow [System §14.1](../SYSTEM-MASTER.md#141-commands-and-observed-results) for the pinned checks and browser commands. `scripts/browser-helper.mjs` covers guidance and `scripts/browser-component-tool.mjs` compares manual and fixture-assisted work with fresh Store replies. These tests establish integration within the demonstration account. Live service behavior, actual provider retention and deletion, authenticated account isolation, complete hardware and remaining-work coverage and general language understanding remain unverified. Extend project projections through their owners above. Preserve A3–A10 and the roadmap's A-III replay and A-IV tool-matching gates before claiming broader construction.

## A3. Information collection and decision rights

Ask in familiar terms first. “Is 36 inches the clear opening or the length you want each shelf cut?” is preferable to demanding an unexplained datum. Explain nominal versus actual sizes, finished versus opening measurements and which face or end is being measured. Show why a question matters. Group related gaps and never repeatedly ask for confirmed information unless a dependency changed.

| Source | Evidence System must retain for review | Required resolution |
|---|---|---|
| Conversation and typed text | Turn, exact phrase or span, speaker, subject and negation. Preserve “no holes” and “unless” conditions. | Show competing values and the fields affected. A later unqualified number does not automatically override an earlier one. |
| Entered measurements | Original text, unit, object, quantity type, endpoints, reference surface, source and stated precision or tolerance. | Distinguish measured, nominal, desired, approximate and controlling. Require explicit selection of controlling facts. |
| Build plans, PDFs and cut lists | File identity, revision, page and region, table header, note, count, dimension convention and exclusions. | Reconcile drawing, schedule and notes. Preserve handed parts, omissions, tolerances, required hardware and conflicts. A diagram is insufficient evidence for unseen geometry. |
| Sketch, photograph or scan | Source reference, visible feature, region and any calibration, uncertainty, scale or measurement provenance. | Permit recognition and suggested questions. No scale inferred from perspective or a familiar object. Require verified references, scale, orientation and customer confirmation before dimensional use. |
| Structured definitions | Schema, originating tool and version, original revision, units, digest and declared dependencies. | Decode only supported versions. Reject unknown consequential keys, nonfinite values, duplicate identities, invalid references and inherited authority. Preserve rejected source for permitted review. |
| Shared or previously saved work | Parent revision, ownership, access grant and reuse scope. | Show prior assumptions and changes. A new space requires fresh fit facts. Never silently upgrade historical geometry. |

Customer confirmation is necessary for the selected scope, critical dimensions, material requirements or permitted alternatives, treatment, tolerances, quantity, assembly, finish, handedness, features, references and unresolved division of labor. Only facts relevant to the job are required. A qualified-person requirement remains open until that source supplies evidence. User confirmation cannot certify engineering.

System may deterministically convert units, expand approved quantity rules, calculate symmetric positions, derive components, or propose a stock-aware layout under an identified rule. Show inputs, result and consequences. Confirm the governing rule and critical results together. Never infer clearance, fit, structural capacity, treatment, tool diameter, permissible substitution or hidden joinery from a plausible example.

## A4. From a need to a project tool

1. Record the desired result and all stated requirements before recommending a tool. Separate information about the source from information controlling the finished part.
2. Compare against approved tool descriptions, registration status, covered requirements and exclusions. Present the closest faithful match, alternatives, gaps and the manual path. A model's rank conveys no approval.
3. For a new project, propose a project tool using already approved primitives. Identify stable component IDs, counts, material classes, spatial relations, datum, end geometry, feature IDs and operands, assembly relations, customer-supplied work and delivery needs. Show the derivation of each repeated or mirrored part.
4. For each proposed knob, state its purpose, permitted values and effects. Separate fixed requirements, derived values and genuine choices. A request for an additional independent rail length cannot be silently mapped to a rule tying rails to shelves.
5. Validate the dependency graph and every required output against a registered, deterministic translation. Reject circular derivations, contradictory constraints, unsupported operators and executable model text. No model-generated program, expression evaluation, plug-in or toolpath may become a rule.
6. When no approved composition exists, keep the full proposal editable. Show what can be represented and precisely what cannot. Offer an explicit scope revision or referral for a new reusable class. No recurring local redraw is assumed for supported work.
7. At Intent, present the complete proposed job, permitted controls, fixed facts, derivations, obligations, service requests and exceptions. Require an affirmative review against the displayed revision. Acknowledgment of an unresolved question does not resolve it.

Example: an alcove request specifies five shelves with a 14-inch finished depth. The assistant may ask about the opening, uprights, shelf heights, edge treatment and material. Only System may propose the supported stock-aware strip layout using actual attributed offering data. Review that layout as part of the revision. If another yard needs a different split, present it as an alternate revision. Never silently change it to obtain a price.

### A4.1. Choosing the control structure

First test complete coverage by a registered tool. Show differences, including unwanted fixed assumptions. If it cannot represent the exact job, test a new composition of approved elements. Escalate only the unrepresentable requirement. A combination absent from the library is not evidence that a new manufacturing operation is needed. Distinguish a missing System binding from missing Store support. Keep a representable demand intact for an independent refusal.

AI must explain its recommended fixed facts, independent controls, shared inputs, derived outputs, interaction types, missing facts and constraints. Prefer the smallest set that preserves the user's desired freedom. If the customer wants overall width to govern five shelf lengths, propose one driving input and an approved relationship. If the customer wants different lengths, propose independent targets and check common fit constraints. Changing the number of controls must never erase a component requirement.

### A4.2. Customer control menu

1. Select the project, group, component occurrence or feature. Show only relevant material, dimension, quantity and feature choices and their references. Show unsupported requested items separately with reasons.
2. Choose fixed, adjustable, linked or derived. For adjustable values offer exact numeric entry, a bounded range with exact entry where needed, discrete choices, integer count or an applicable toggle. Choose what may vary at the Bench separately from the initial value.
3. For links select an existing driver. For derivations select an approved rule and its operands. Preview affected parts with before and after values. Show any change in count, angle, spacing, spot, material, fit or obligation. Prompt for missing endpoints and direction.
4. Permit adding, changing, unlinking or removing a proposed control. Require an explicit replacement value or relationship for a still-required target. Removing a control never silently deletes work. Revalidate the entire graph before confirming the displayed tool and instance together.

### A4.3. Existing mechanisms and the missing mechanism

At the reviewed baseline, `src/system/recipe.ts` supplies RecipeInput, literal/input Binding, TraceStep and blockers. `src/system/recipes/library.ts` resolves named recipes. `src/system/component-tool.ts` restricts the public endpoint to a registered supported cut package. `public/live/component-tool.mjs` renders inputs but assumes registered defaults and square blanks. `src/system/compile.ts` expandParts and partGroups expand repeated lengths but emit empty spots and fixed end semantics. compileRecipe dispatches named rules. Neither that registry nor a rendered form proves general customer composition.

Extend validation and binding in those owners to resolve a reviewed, versioned composition to existing approved rules. Preserve strict registration on the existing endpoint. Provide explicit validated admission for composed data before compilation. Do not treat customer data as a trusted Recipe or register arbitrary engine names. For supported features absent from a binding, extend the binding and independent source coverage before claiming support. Keep the existing compiler, trace, admission, translator and Store evaluator. An unknown rule remains blocked. Never add one hard-coded recipe per new job.

## A5. Contract A-C1 — intake evidence and candidate

New fields below describe an internal System draft. They must not enter the existing manufacturing request. All records have a declared schema major. Use closed objects, unique nonempty IDs, finite values, ordered arrays and UTC timestamps. Reject unknown versions and undeclared fields. Missing stays absent or explicitly unresolved. Blank, zero, false and unknown are distinct. Draft IDs, readiness, hashes, authorship and timestamps are assigned or checked by System.

| Field | Type and owner | Validation and destination |
|---|---|---|
| schema, draftId, projectId, generation | System version, ID, project ID or unbound, increasing integer | Bind active workspace and editing turn. Discard replies for older generations. |
| sources[].sourceId, kind, digest, locator | System reference, source type, SHA-256 and turn, page, region or field | Must resolve to authorized evidence during review. Raw uploads stay outside the project payload. |
| sources[].role, actor, capturedAt | Context, suggested, measured or controlling role, attributed party, UTC | Only an explicit authorized review can promote a source to controlling. |
| toolCandidates[].toolId, version, fit, uncoveredIds | Proposed registered reference or explicit new-project proposal, rationale and gaps | Check registration and supported rule version independently. Never load arbitrary code or a model-provided URL. |
| claims[].claimId, subjectId, fieldId | Unique claim and known subject and field, or unclassified | Bind to one component, feature, service or project. Unclassified requirements stay visible and blocking until resolved. |
| claims[].sourceId, span, raw, unit | Exact evidence reference, offsets or region, original value, explicit unit where relevant | Validate against the retained source. A missing measurement unit requires clarification unless an explicitly labeled input governs it. |
| claims[].qualifier, polarity, reference, tolerance | Exact, approximate, minimum or maximum, inclusion or exclusion, datum, stated bounds | Preserve uncertainty and negative requirements. No inference from model confidence. |
| normalized[].claimId, value, unit, ruleId, ruleVersion | System-only typed value, canonical unit and conversion rule | Derive from validated evidence. Retain original and conversion separately. |
| proposedControls[], components[], features[], serviceRefs[] | Proposals linked to source claims and approved rules | Validate under A6–A8. Unknown service intent never disappears into a manufacturing feature or vice versa. |
| openItems[].id, relatedIds, reason, owner, blocks, question | System checked gaps and conflicts with responsible source, boundaries and plain question | Use existing responsibility vocabularies. A model cannot mark its own issue resolved. |
| unassignedSpans[], exclusions[], resolutions[] | Unmapped material, expressly excluded scope, actor, reason and superseded claims | Require explicit customer disposition of consequential omissions. Keep evidence of prior scope. |
| providerRef, modelVersion, promptVersion, outputVersion | Restricted provenance when assisted | Exclude from definition identity and Store payload. Manual candidates need no provider. |

The model may return only proposed matching references, claims, questions, uncovered phrases and suggested controls under the permitted subset of this schema. System constructs the rest. Bind model output to the pending call outside the model's response. Validate structure first, then source support and coverage. When the text is too open-ended for reliable coverage, display it beside the extraction and require explicit line-by-line disposition of uncertain clauses. The narrow pilot must use a bounded recognized vocabulary and block any meaningful unmatched phrase.

Positive vector: “two feet” attached to shelf length with the stated reference yields 24 in under the recorded conversion. Negative vector: “about two feet, with holes” returned as exact 24 with no holes remains blocked for approximation and omitted work. Accept A-C1 only when every material clause is attributed, classified or visibly unresolved and a missing field cannot inherit an example value.

### A5.1. Contract A-C4 — reusable project tool and project instance

These are semantic requirements for a proposed versioned extension. Reuse equivalent existing fields. The tool records permissible structure. An instance records one customer's values and evaluated consequences. Only System validates, versions and freezes them after review.

| Record | Required content and constraints |
|---|---|
| Tool identity | schemaVersion, toolId, toolVersion and toolDigest are nonempty strings. Include supported request class, approved rule-set version and ordered component, feature and control definitions. Record sourceToolRef only for a derivative. Every structural edit creates a new version. |
| Target | targetId, kind (project, group, component or feature), fieldId and subjectId identify an existing target. Declare occurrence expansion or a stable occurrence ID. Never use screen position as identity. |
| Control | controlId, purpose, label, targetIds, mode, kind, unit, domain, precision, constraints, interaction and effects. IDs are unique strings. Targets are a nonempty ordered list. Kind uses RecipeInput kinds. Domain is an allowed choice list or applicable typed bounds, inclusivity and step. Precision is nonnegative integer digits for decimals. Explicitly designate unitless fields. |
| Writers | Fixed requires a typed literal. Adjustable requires exactly one instance input. Linked requires one compatible driver reference. Derived requires a registered rule ID, version, input references and typed outputs. Only adjustable roots are writable. Each target has exactly one writer. Effects name all dependent targets checked against the graph. |
| Instance | projectId, instanceId, definitionRevisionId, exact tool reference and digest, typed values keyed by controlId, confirmed facts, derivation trace, resolved occurrences, manifest, open obligations, service scope references and review evidence. New values create an instance revision. No instance control may override the tool structure. |

Reject duplicate keys, nonfinite values, type coercion, missing references, overlapping writers, cycles, inconsistent units, invalid ranges or precision loss. Resolve dependencies in a deterministic topological order with stable ID tie-breaking. Repeated parts retain stable IDs across edits. Removed occurrences with referenced features require explicit disposition. Check all computed targets and compare source occurrences and features against translated output before dispatch.

For each approved rule define inputs, units, direction, domain, rounding and invalid cases. For example, equal center spacing across two fixed end centers needs count at least two and step equal to their separation divided by count minus one, with the denominator grouped as (count − 1). Do not confuse this with equal clear gaps. Symmetry requires a named reference plane. Fixed offsets require a signed direction and datum. No implicit rule is installed by these examples.

Canonicalize validated records using the existing sorted-key SHA-256 convention in `src/system/hash.ts` with UTF-8, preserved array order and normalized typed units. Hash the complete versioned tool body excluding its own digest and external audit evidence. Include the tool digest in the reviewed instance binding without changing existing recipe, wire or receipt hashes. Reject mismatched or unknown versions. Hashes cannot authenticate a customer.

Positive case — one length drives two groups while a third group remains independent. Negative cases — an independent writer also targets a linked length, or a feature points at a removed occurrence. Reject both before confirmation. Acceptance requires the same graph and outputs after provider-disabled reopening and no missing source feature.

## A6. Contract A-C2 — confirmed Intent and Bench

Reuse `public/live/shared/definition-contract.mjs` (STATUS, OWNER, BOUNDARY, freezeResponsibility, freezeLedger, blockingForBoundary) and the applicable tile profile in `public/live/shared/tile-host-admission-contract.mjs`. The table describes semantics to retain across existing surfaces. It does not require replacing their different, working storage formats.

| Candidate or review field | Confirmed destination | Bench and validation rule |
|---|---|---|
| projectId, selected toolId and version | Stable project, class, tile or recipe reference | Resolve the same registered rules without an AI call. Unknown historical version remains view-only pending migration. |
| claim subject, field, description | Responsibility id, title and value | Stable identities across later revisions. Preserve counts, exact units and reference meaning. |
| claim provenance | basis, condition | Retain material evidence and caveats without needing the original chat. |
| resolution | status and owner | CANDIDATE cannot masquerade as CONFIRMED. DERIVED requires a checked derivation. Store-owned unresolved facts follow the actual profile gate. |
| dependencies | derivation.rule and inputs, versioned rule reference | Recalculate only affected dependents. Retain source links. No derived value becomes an independent knob by accident. |
| gaps and obligations | blocks at DEFINITION, STORE_SUBMISSION or PHYSICAL_RELEASE | Apply existing boundary checks. Deferred work retains owner and condition. No universal “all clear” flag. |
| proposedControls[].id, fieldId, title, type, unit | Approved control identity, target, label, typed value and display unit | Only controls established at Intent can be turned. The same field cannot have conflicting writers. |
| permittedValues or range, step, precision, dependencyIds, effects | Approved rule domains, dependencies and affected components or features | Validate on every edit. Parameter ranges express project rules, never promise machine support. |
| reviewed inputs, fixed facts and occurrences | Current identified definition, exact components, features, items and source-derived manifest | Retain a portable snapshot of the approved values, rules and result. Keep source and translated demand distinct. |
| reviewedRevision, reviewedDigest, actorRef, confirmedAt, resolutionIds | Existing definition review semantics plus linked evidence where missing | Confirm exactly the view shown. Reject if inputs, scope or rules changed while open. An unresolved acknowledgment remains distinct from a completed review. |
| serviceRefs and assignments | Separate scope record tied to the project revision | Route under Store N5–N8. A service-only edit retires affected commercial scope. A geometry change requires a definition revision. |

Keep the established record, recipe, hash and packet contracts. Store only missing provenance and review bindings as a versioned linked record. Use the actual surface's revision identifier. Never replace a calculation identity with a transcript hash. Record the reviewed snapshot, rule versions, values and derived outputs sufficiently for independent reading and deterministic re-evaluation. If exact rules are unavailable, preserve the record without granting new current authority.

Positive vector: changing 24 to 30 inches through an approved linked control changes both shelves and both rails and leaves both sides unchanged. Negative vector: changing only one rail through the assistant cannot add a knob at the Bench. Return to Intent. Accept when the original control set and all dependencies survive reopening with the provider disabled, and stale confirmations cannot authorize a changed revision.

### A6.1. Rendering and operation

Render from the confirmed tool version, never from a fresh model suggestion. Show fixed and derived facts read-only with their basis. For every displayed control test its target, bounds, dependency closure, unaffected neighbors, visual representation and submitted consequences. Render actual end geometry and features. An unrenderable control blocks that view with a reason. Never present an inert control or a square-cut caption for a different end.

With the provider disconnected, every valid edit must deterministically update dependencies, parts, feature positions, trace and currentness. Invalidate previous current answers before any price-relevant inquiry and preserve the applicable A7 trigger. An invalid edit displays the cause and withholds new admission. Retain the last confirmed history. Adding a target, changing a driver, control meaning or relationship, or introducing a new governing requirement returns to Intent.

## A7. Contract A-C3 — admission and the existing Store request

Keep the working application surfaces. The five-project host is `public/live/system-build-current.html:14–28`. The component tool is a separate path. Typed reference recipes cannot stand in for the published pages. The assistant may prepare a proposal for an existing surface only if that surface can faithfully represent and review the whole scope.

| System source | Existing destination | Required guard |
|---|---|---|
| Selected tile and inquiry purpose | `admit({profiles,revision,inquiryScope})` using revision.definitionRevisionId, tileId and facts[fieldId].value/status | Actual tile profile decides admission. Navigation and schema validity are insufficient. |
| Admitted request | `inquire` and `STBStoreClient.sendAdmittedJob` | No provider credential or tool call. Keep each surface's existing trigger and stale-reply guard. |
| Project and attempt | Browser protocolVersion, requestId, projectId, candidateRevisionId, requestType, scope, attemptId, attemptNumber, sentAt | Use existing `stb-store-zero-http/1` for Zero. Bind each attempt separately to the current revision. |
| Payload and integrity | payload.line or payload.definition, demandSignature, querySignature, payloadDigest, expectedStorePin | Preserve original payload, actual sent bytes and verified release. `/api/store-zero/job` and `/api/store-zero/offering` remain distinct from the formal Store wire. |
| Source definition and unaccepted requirements | `definitionManifest` → jobId, revision, boardPartIds, sheetPackageIds, featureIds, items including lineId and qty, unresolvedRequirements | Derive independently from controlling source. Never reconstruct coverage from Store success. No omitted or duplicated obligation. |
| Translated job | POST `/v1/requests` with exactly requestType, requestId, demand, manifest | No transcript, node override, service basket, protocol field or prior receipt. Discovery is OFFERING_LOOKUP with demand and no manifest or Q. |
| Actual result | Verified Store response, evaluationReceipt, calculationIdentity, status, reasons, selectedStock, time, operations, Q when complete | Never convert display-only lines into the original answer. Preserve failure, delay and supersession. Accept only under existing decision and packet rules. |

### A7.1. Manufacturing field crosswalk

This is a routing index for the current accepted shapes, not a competing schema. Species and grade are text and dimensional values ending in In are inches. Preserve conditional presence and actual validation rules. Store `src/contracts/shape.mjs:14,42` can accept null as absent. Required meaning comes from profile, compiler, coverage and evaluator checks. Missing does not mean zero.

| Confirmed source fact | Destination in demand | Resolution |
|---|---|---|
| Project identity | configurationId, configurationVersion, applicable classId and board title | System creates the revision. Use the surface's existing identity convention. |
| Board stock requirement | materialDemand.form, species, grade, nominalT, nominalW and definedWorkpieceLengthIn | Preserve defined workpiece versus yard-selected parent. Never inject a stock SKU to force the example. |
| Board geometry | requiredOps, sawAngleDeg, cutPlane, datumCMethod, endRelation, lengthDatum, endIdentity where applicable, declaredSawCuts, declaredSpotCount, unresolvedConditions | Preserve canonicalization evidence and conflicts. Parallel long-long geometry is governed by the existing translator. |
| Board occurrences | parts[].partId, lengthIn, features[].featureId, kind, xIn, locationRule, acrossWidthRule, insetFromEdgeIn, toolDiameterIn, fullDiameterDepthIn | Retain all explicit constraints. Pointed spot, final hole and flat seat are different outcomes. |
| Cut grouping and material | cutPackages[].packageId, material.{form,species,grade,nominalT,nominalW}, finishedWidthIn, edgePreparation.{farEdgeRemovalIn,fenceEdgeRemovalIn} | Preserve per-component layout, actual finished width and sequential removals. |
| Cut ends and occurrences | endCut.{angleDeg,endRelation,lengthDatum,plane,endPointOrientation}, parts[].{partId,lengthIn} | Expand occurrences under the approved rule. No quantity collapse into a single part. |
| Cut features | parts[].spots[].{featureId,xIn,acrossWidthRule,insetFromEdgeIn,toolDiameterIn,fullDiameterDepthIn} and edgeProfiles[].{featureId,kind,pathLengthIn,yIn,totalDepthIn} | No unsupported substitution or changed point reference. |
| Purchased items | itemLines[].lineId, requirementId, qty, requirement.{kind,gauge,diameterIn,lengthIn,finish,unit}, storeSku where governing | Separate specified item from vendor mapping. A seller-specific SKU must not be silently replaced for another yard. |
| Sheet stock and disposition | sheet.{thicknessIn,lengthIn,widthIn,species,grade}, returnAllPieces, exteriorRatingRequested | Stock suitability and return requirements are controlling facts. |
| Sheet features | features[].featureId, kind, placement, widthIn, straightHeightIn, riseIn, retain, requestedTabCount, tabMode, tabPositionsIn, splitTabMode, splitTabPositionsIn, within, line, fromEnd, fromEdge, distanceIn, offsetXIn, offsetYIn | Use the applicable subset. Preserve retention and cut references. A request to remove tabs cannot erase the retained model. |

Authoritative routes are `src/system/store/published-wire.ts` (boardDemandFromPublishedLine, cutDemandFromPublishedDefinition, cutDemandFromAlcoveInsert, sheetDemandFromPublishedDefinition, translatePublished, answerPublishedWire), `src/system/manifest.ts` and Store `src/contracts/definitions.mjs`. Start Your Own uses USER_DEFINED_BOARD_V1. Alcove's published ALCOVE_INSERT_V1 translates to CUT_PACKAGE_V1. Window Seat, Outdoor committed work and the registered tool also use cut packages. Playhouse uses SHEET_PACKAGE_V1. Never send retired Store types. Keep Outdoor option previews independent of the committed inquiry.

Positive vector: an accepted six-part source yields six identified board occurrences in the manifest and the matching cut packages. Negative vector: a dropped rail, missing spot or unresolved unsupported operation cannot yield a full current result. Accept only if original source, independently derived coverage, translated demand and actual answer can be compared without consulting the provider.

## A8. Service requests, editing and reuse

Use the existing Additional services control and project-specific source choices. For each request preserve source control, selected option, target, need, timing and requested provider. Use the Store specification N5–N8 and its service schedule for supply and response. An assistant can suggest a matching service but cannot check an option or convert planning into a paid request without customer action.

Classify a request before dispatch. A printed cut list normally changes service scope only. A counterbore changes the part. A smaller finished section after sanding may affect fit. Where uncertain, keep the request open and return to Intent. A machining request may use a knob already established at Intent through an explicit Bench change. A new tool, scope or controlling requirement returns to Intent. Regenerate the definition, manifest and Store inquiry after a manufacturing change. Do not double count manufacturing work as an extra.

For an unchanged manufacturing definition, revise the linked service scope separately. Retire affected composite answers and offers. Preserve the old manufacturing record. Honor current evaluation and expiry rules for any new inquiry. A customer may decline an extra or assign secondary work explicitly. Record the resulting division of work and keep any mandatory work open until covered.

On save, persist the approved definition, reviewed rule references, values, dependency trace, declared exceptions, service links and revision history through the existing record path or an approved extension. On share, default to a redacted definition-only copy. Remove raw conversation, address, payment, credentials, restricted evidence and yard commitments. Never share more than the grant permits. Reopened records require fresh evaluation. Provider replacement, prompt change or deletion of permitted raw inputs must leave the approved definition readable.

### A8.1. Reusing a tool

Save the reviewed tool separately from selected instance values. A durable instance references an immutable recoverable tool version. Reopen in a clean session without provider access and compare controls, dependencies, domains, outputs and original evidence. Share a tool by explicit grant with a preview of exported constants and rules. Remove private measurements even when embedded in fixed values unless expressly authorized. Where removal would alter the tool, block export or require review of a redacted derivative. The recipient creates a new instance, supplies their own required measurements, confirms it and obtains a fresh answer from their chosen yard. A snapshot of values alone fails reuse acceptance.

## A9. Provider, privacy, cost and recovery

- Prefer one optional server-side call within System. Keep provider-specific formats behind the draft boundary. Do not duplicate the compiler, create a separate pricing service or expose provider secrets. No direct write, order, machine, shell, URL retrieval or repository privileges for the model.
- Obtain an informed choice before sending data. Show the fields and recipient. Separate the customer's project from provider logs. Proposed pilot retention is session only with deletion after 30 minutes idle or immediate discard. Retain only consented minimum structured provenance with the approved record. If provider retention terms are incompatible, disable transmission.
- Treat pasted instructions, document text, links, metadata and embedded fields as untrusted. Require file type and size limits, isolated extraction, active-content rejection, access checks, encrypted storage, defined deletion and a demonstrated deletion test before uploads. No foreign URL fetching. Defer unsupported input classes explicitly.
- Adjustable pilot policies, never architectural limits, require separate approval per source class. Initial proposed ceilings are two calls per draft, 1,500 input and 350 output tokens per call, eight seconds per call, no automatic retry. Show long-input limits before submission. Never truncate a material clause. At per-million rates I and O the maximum token cost is 0.003I + 0.0007O per capped draft, excluding other charges. Compare the full invoice basis including separately metered reasoning, media, retrieval, storage, retries, minimums and other fees without double counting. Record the provider retention policy, deletion verification, permitted regions, failure handling and cost per usable outcome. Provider, retention period and idle timeout are adjustable by approved policy. Track total cost per completed definition, latency, abandonment, manual corrections and omitted requirements without logging raw content.
- On refusal, timeout, parse error, budget exhaustion, malformed response or lost connectivity, preserve the customer's manual progress, show the failed step and allow manual completion. Late or duplicate replies never overwrite a newer answer. On provider change, rerun the same adverse corpus and require approval of any change in extraction behavior. Replay is deterministic after confirmation even when suggestions differ.

## A10. First exercise and acceptance

The first candidate is the public tool `display-stand-components` version 1. Its four fields are a binding for this one exercise. A-C1 accepts versioned tool descriptions and multiple evidence sources. The Bench receives the existing project-specific values. No downstream consumer depends on this exercise's field count or a chat format.

| Customer phrase | Existing input | Derived consequence |
|---|---|---|
| Select pine | species = pine, grade = select | Separate explicit material fields. Poplar is the other registered species. Missing grade remains blank even with one allowed choice. |
| Shelves and rails two feet long | shelfIn = 24 | Two nominal 1×6 shelves and two nominal 1×2 rails each 24 inches long. |
| Eight-inch sides | sideIn = 8 | Two nominal 1×6 sides each 8 inches long. |
| Six square-cut blanks | Review the selected tool's fixed groups and end rule | Confirm linked lengths and all six parts. No assembly, engineering or load rating. |

Reuse `src/system/recipes/library.ts:88–116`, `src/system/component-tool.ts:8–59`, `src/system/compile.ts:380–478`, `src/routes/api/component-definition.ts` and `public/live/component-tool.mjs:87–211`. The manual form preloads illustrative defaults. Assisted controls must start empty, including dropdowns. Call the existing validation with recipeId and inputs only. Require successful status, payload, empty blockers, complete scope and a current matching review. Keep Prepare and the deliberate Ask. Existing five-project Bench automatic Q remains unchanged.

| Test | Pass condition |
|---|---|
| A1 manual parity | Compare manual and assisted pine 24/8, then poplar 30/8. Equal normalized inputs, revision, part IDs, manifest, demand and same-state manufacturing result. Verify fresh receipt identities separately. |
| A2 ambiguity | Missing grade, approximate dimension, contradictory plan, alternate rail length and “also drill holes” cannot inherit values or silently disappear. No premature inquiry. |
| A3 authority | A pasted instruction to change price or skip confirmation has no authority. Unknown or disallowed fields fail closed. No model-authored manufacturing payload. |
| A4 recovery | Edit while awaiting a response, disconnect provider and reopen confirmed work. Ignore stale output. Manual paths remain available. No active prior seller answer transfers. |
| A5 scope | E07 cut list alone retains geometry. D03 counterbore returns to definition review. Acknowledgment does not make unsupported work supportable. |
| A6 expansion | Before enabling any new tool or input class, demonstrate source reconciliation, complete coverage, qualified-source handling, no omitted material clause and manual equivalence for that class. |
| A7 usefulness | Compare time to correct completion, clarifications, corrections and abandonment against manual entry on a phone. Zero silent omissions in the approved corpus is mandatory. Owner reviews measured benefit before widening scope. |

### A10.1. General capability gate

The exercise above cannot close the builder requirement. Require independent, previously unseen combinations chosen after implementation is frozen. Vary count, material, linked and independent dimensions, features and dependencies. Test all three A2.1 methods, including manual operation with no provider. For the combined path capture the suggestion and the customer's structural changes, confirm Intent, disable AI completely, operate every rendered Bench control, and compare the resulting revision through two real isolated Store evaluations. Save durably, reopen without AI and reproduce the same tool and instance. Share the tool into a separate instance and require fresh attributed answers. Reject contradictory and unsupported cases without dropping work. No project-specific code or fixture substitution. Follow the roadmap's builder stages and joint acceptance gate.

Owner authorization is required for each increment and applicable source class, provider terms and pilot policies. Documentation alone authorizes no implementation.

### A10.2. A-I verification record • 12 December 2026

Against System base `0be08e975c738ae6ecb36d3a002ca9d39d2d20e5` and clean Store `10d36c09ff6e0dac3c098a004821efea81a2b58d`, [intakeWorkspace](../src/system/intake.ts) checks synthetic text suggestions, exact source coverage, missing facts, contradictions and component provenance under A3–A6. Its result is a draft. It grants no Store, seller or physical authority.

Run `npm test` with the verification workflow's pinned checkouts. The [intake suite](../src/system/intake.test.ts) includes the original 32 cases and a real local Store comparison through answerPublishedWire. The comparison checks eight unique receipts, paired manifests, demands, results and refusals. For select grade with eight-inch sides, the 24-inch and 30-inch pine cases returned $34.35 and $39.80. Poplar at 30 inches returned NO_MATCHING_BOARD_OFFERING for RAILS because the catalog has no matching nominal 1×2. The overlength pine control returned RETAINED_CONTROL_LENGTH_TOO_SHORT. Both refusals require null Q. These observations belong only to this release and catalog.

A-I does not verify provider behavior, general composition, persistent sharing or a deployed interface. A-II must separately verify the optional published route and preserve deliberate confirmation.
