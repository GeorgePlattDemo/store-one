# Service disposition (Increment 42)

**Scope:** Demo path only. Not a full lumberyard service menu.

## Rule

Every secondary service a demo job may request has a declared disposition in `contracts/service-registry-v1.json`. The Store answers under that policy. It does not silently ignore unknown work.

## Dispositions

| Disposition | Effect on evaluate |
|---|---|
| `included_with_purchase` | SUPPORTABLE service line; price may be $0; capacity minutes still recorded |
| `available_extra_charge` | SUPPORTABLE service line with MODELED unit price |
| `available_staff` | SUPPORTABLE; staff capacity consumption |
| `available_machine` | SUPPORTABLE; machine capacity consumption |
| `requires_review` | **UNRESOLVED** — not auto-priced |
| `unsupported` | **REFUSED** |
| (missing id) | **REFUSED** `SERVICE_UNKNOWN` |

Price and capacity are separate fields. A yard may give away sanding (`unitPriceUsd: 0`) and still record staff minutes.

## Job shape

```json
{
  "jobId": "demo-1",
  "revisionId": "r1",
  "materialFamily": "pine",
  "grade": "select",
  "nominal": "1x6",
  "lengthIn": 72,
  "qty": 1,
  "services": ["COURTESY_ROUGH_CUT", "ACCURATE_CROSSCUT"]
}
```

## Out of scope

Scheduling, delivery routing, System UI, partner-specific service menus, and expansion beyond the demo registry.
