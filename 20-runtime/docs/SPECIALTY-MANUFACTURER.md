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
  dealerAccessCode: 'owner-supplied-code',
  optionSkus: ['PV-SB-OPT-FINISH-FACTORY'],
  services: ['FIELD_MEASURE', 'DELIVERY', 'STANDARD_INSTALL_DOOR'],
});
```

Package demo (wood + door + windows):

```bash
npm run example:specialty-package
```
