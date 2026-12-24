# Specialty manufacturer connections (Increment 45)

**Status:** Sandbox / MODELED. No live OEM API. No production or payment authority.

## Why this exists

Lumberyards already intermediate specialty-order merchandise. Store One models that role under the same **StorePort** answer contract used for dimensional lumber:

- Owner (or User-1 later) holds design references and any **Dealer Access Code**
- Public manufacturer design tools remain external (e.g. ProVia Envision)
- Store answers with MODELED product and local service lines
- Wood kits and specialty lines can share a package narrative without merging totals

## ProVia-language sampling (sandbox labels)

| Pathway | Catalog samples |
|---|---|
| Entry door | Prehung fiberglass 36×80, decorative glass bundle |
| Patio / storm | Vinyl sliding pair; full-view storm |
| Window series | Endure, Aspect, ecoLite, Aeris (labels only) |
| Window styles | Double-hung, casement, picture |
| Options | Factory finish, hardware, triple-pane, grids |
| Services | Field measure, delivery, remove/dispose, install, trim |

Configuration sequences and public design URLs are recorded in `contracts/manufacturer-connections-v1.json`.

## What is deliberately not claimed

- Live ProVia list pricing  
- Automated configuration pull from Envision / entryLINK  
- Order placement into manufacturer systems  
- Warranty issuance  

Future live path (documented only): manufacturer-issued application API key and validation under entryLINK `editunit` mode.

## Usage

```js
import { SpecialtyManufacturerAdapter } from '../adapters/specialty-manufacturer-adapter.mjs';

const specialty = new SpecialtyManufacturerAdapter(); // connectionId: provia-sandbox
const answer = await specialty.evaluate({
  jobId: 'front-door',
  revisionId: 'r1',
  productFamily: 'entry_door',
  style: '6-panel',
  optionSkus: ['PV-SB-OPT-FINISH-FACTORY'],
  services: ['FIELD_MEASURE', 'DELIVERY', 'STANDARD_INSTALL_DOOR'],
});
```

Package demo (wood + door + windows):

```bash
npm run example:specialty-package
```

## Window pilot • budget only

Run from 20-runtime with Node 22 or later. CI uses Node 22.

```sh
node --test tests/specialty-manufacturer.contract.test.mjs tests/window-pilot.test.mjs
node examples/window-pilot.mjs | diff -u examples/window-pilot.json -
```

The fixture contains exact requests and attributed modeled answers from the read-only consumer. The generator omits the two clocks for repeatability. No account, home export, dealer code or network is needed. Legacy dealerAccessCode input is ignored. Keep actual credentials outside the sandbox.

| Revision | Requested work | Modeled budget |
|---|---|---:|
| r1 | W-003, W-007 and W-014 with triple glass, three insert installations, one visit | $2,310 |
| mixed | Same three with the upgrade on W-003 and W-007 only | $2,215 |
| r2 | W-003 and W-007 only, both upgraded. No second visit | $1,490 |

The prior $75 visit remains a separate line on the earlier budget. If charged once, the combined expense with r2 would be $1,565. No payment, credit, field verification or acceptance is implied. The r2 request excludes W-014 after the fictional flashing finding. The owner keeps the outstanding scope. Each Store call is stateless, so a future scheduler must prevent repeat dispatch and duplicate billing.

Quantities count whole product units. A quantity-only request assumes one opening per unit and all options apply to all units. When units are supplied, each needs a distinct unitId and one openingId. Each option needs a nonempty optionUnits allocation with unique known unit IDs. All requested installation services cover all distinct openings in that request. Split different installation methods into separately scoped inquiries. FIELD_MEASURE and FIELD_MEASURE_PER_OPENING are alternative bases. DELIVERY covers one delivery per request. The service registry controls pricing and work minutes, including any zero-price waiver. Billing rules and services are included in the envelope pin. Compatibility is limited to explicitly modeled SKUs and makes no claim about manufacturer availability.

Compare the fixture byte-for-byte with User-1's 04-home/window-pilot.json when both revisions are checked out. A changed answer requires a reviewed fixture refresh and updated digest in User-1. The snapshot cannot authorize a purchase.

## Local Home-1 budget contract

From 20-runtime run `node system/window-http.mjs` with Node 24. The browser exercise at
`http://127.0.0.1:8091` can POST JSON to `http://127.0.0.1:8092/v1/home-1/window-budget`.
This is a loopback-only test boundary. Origin checking is not authentication. Never expose this server to a network.

Use the first job from `examples/window-pilot.json` as the request. Send a new numbered revision
for each request, with one unit per fictional opening W-001 through W-014. Triple-pane allocations
may cover any subset. Omit the option by sending an empty option list and empty allocation object.
Request standard installation with or without one measurement visit. Omitting a visit proves
nothing about payment, professional verification or approval. Only the fictional budget fields
are accepted. The response is SystemStoreConsumer's attributed Store answer, read from current
sandbox data on every request. A successful HTTP exchange can still carry a refusal or hold.

Carry catalogHash, stockHash and envelopeHash together from the previous answer on revisions.
Changed facts require explicit review and a new unpinned budget request. Never reuse the earlier
amount after a hold, transport error or stale revision. Run `node --test tests/window-http.test.mjs`
to exercise price changes and withdrawn installation against temporary Store data.

For the separate reference lumber catalog, generated manifests now include catalogHash, the
adapter's commercial fingerprint. Only the top-level generatedAt is excluded. The existing
files map still hashes each complete serialized object including timestamps. Regenerate the
manifest with the normal catalog build to see the new field. Older full-object hashes are
not interchangeable with the commercial fingerprint. Specialty catalog pins are unchanged.

## Project One private deployment

Run the same entry point from 20-runtime with PORT and a private WINDOW_TOKEN
(32 random bytes in lowercase hex) shared only with the User-1 server. Keep Store One
on private networking with no public domain. GET /healthz reports service readiness.
In this mode the budget endpoint requires bearer authentication and rejects browser
origins. Local development without PORT retains the loopback exercise.
