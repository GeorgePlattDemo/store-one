# Registered capability, 23 December 2026

This file records the isolated Store One experiment. It is evidence of a modeled information path. It is not a physical trial, a live inventory count, or a commercial transaction.

The pre-publication note that contained local checkout paths is not committed. Its content hash was `sha256:4834223cfb579ae63fa7a4c6ee90f280fc455fbc21cfded4243444af6a3d83cd`. The measurements below are that record. This publication does not rehash itself.

## What was held constant

The job is inquiry 2 in [inquiries.json](../20-manufacturing-verification/inquiries.json): `CUT_PACKAGE_V1`, configuration `ALCOVE-USER1`, revision `MASTER-PUBLIC-ECONOMY-1`, pine select nominal 1×8, finished width 7.25 in, five far-edge feature ids. The test freezes that job text. Registration does not rewrite it.

The operation is the existing `MILL_LONGITUDINAL_PROFILE` record in [select-profile.json](../20-runtime/contracts/select-profile.json): edition `SELECT-1`, mode `PARENT_FAR_EDGE_ONLY`, sku `S1-PINE-1X8-120-001`, 1 in tool, 0.75 in pass, 48 in/min, 1 in maximum removal, `physicalRelease: false`. The reference [envelope](../20-runtime/contracts/envelope-v1.json) leaves that operation unregistered. The adapter only flips that existing flag, and the matching sku operation list, on a temporary copy of the catalog.

## Observed sequence

| Step | Result |
| --- | --- |
| Before | `OPERATION_NOT_REGISTERED` from the adapter. Allocation `CAPABILITY_NOT_REGISTERED`. No price. |
| Registered | `SUPPORTABLE`. `physicalRelease` false. `measured` false. |
| Disabled | `OPERATION_NOT_REGISTERED` again. Envelope hash and catalog pin return to the starting values. On-hand stays 13. Unit price stays $29.70. |

A record with `physicalRelease: true`, or removal above the select-profile bound, throws `CAPABILITY_OUTSIDE_ENVELOPE` and leaves the flag false.

The registered envelope hash matched the pin the existing select-profile path already publishes: `sha256:f263c9c4e09960875ce670ec619f9fa4bfcfc75c49c462fc6692ed74b9ce9e37`. The unregistered envelope hash was `sha256:5f8e2feb0819597f87949d8164f3e535257d716811684cf6ba6d06e3c9995d`.

Modeled yard A budget, price basis `MODELED`, serial occupancy, from that same run:

| Component | Value |
| --- | --- |
| Boards | 10 × `S1-PINE-1X8-120-001` at $29.70 = 29,700 cents |
| Hardware | `S1-HW-ALCOVE-PACK-001` = 1,980 cents |
| Machine | 1,310.909 seconds = 9,104 cents |
| Total | 40,784 cents |

Machine time in that occupancy: LOAD 360 s, INDEX 97.700 s, REFERENCE 44.462 s, MILL 507.947 s, SAW 60.800 s, RELEASE 240 s. Do not add load and release a second time.

Yard B used the same job, the same on-hand, and the same registration, with the unit price set to $31.70. Machine cents stayed 9,104. Hardware stayed 1,980. Material became 31,700 cents. Total 42,784 cents. The 2,000-cent gap is 10 boards × $2.00.

The test that remains in the repository does not treat those dollar totals as targets to force. It asserts that disabling restores the refusal and the prior pins, that the unit price is unchanged by disable, and that the second yard's material difference equals $2 times the board quantity while machine and hardware stay equal.

## Other observed refusals

| Case | Result |
| --- | --- |
| `CNC_POCKET` while the profile is registered | `OPERATION_NOT_REGISTERED` |
| Walnut | `SPECIES_NOT_OFFERED` |
| Profile request with no far-edge geometry | `SERVICE_UNSUPPORTED` |
| On-hand 0 | `STOCK_UNAVAILABLE`, no total |
| On-hand 1, two quotes | Both `SUPPORTABLE`. On-hand stays 1. A quote does not reserve the parent. |
| Same modeled price, two revision ids | Totals can match. The revision ids do not, so one is not acceptance of the other. |

Reference catalog, stock, and envelope files were unchanged after the isolated copies ran.

## What this is not

`physicalRelease` stays false. No payment method was called. No machine moved. The correspondence with US 10,768,609 B2 is the same limit already stated in the Project 1 review: a customer definition and a fresh estimate when a yard condition changes is not order acceptance, machine transmission, or a fabricated part. US 9,720,401 B2's complete tandem system is not this run.

Freight, packaging, pickup, actual labor hours, energy, and remnant value were not measured. The ledger in the Program map leaves them unknown.

## Reproduce

From this repository, Node 22:

```sh
cd 20-runtime && npm test
node --test tests/capability-registration.test.mjs
```

The runtime suite on the publication run was 84 pass, 0 fail. That count includes this test and the tests that already existed.
