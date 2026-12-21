# 13 · Reproduce the Store 1 study

From the repository root use Python 3.10+ with its standard library.

```sh
python3 12-service-evaluation/study.py
python3 13-verification/check.py
```

[Customer request and simulated reviews](brace.json) · [Checks](check.py) · [Wood worksheets](../09-inventory/wood/README.md) · [Start of study](../07-industry-research/README.md)

## What to inspect

1. Follow B01, E01, E07, A01 and B08 from the service crosswalk to the price book and paired request and review records. The service subtotal is 400 cents. The five activities take 324 modeled seconds and cost 267 cents in modeled labor after rounding by line. The difference does not account for supplies, overhead or other costs.
2. The autonomy test changes only the tag charging policy and publication identity in memory. The buyer pays 350 cents for the same five tasks. The labor entries, time and customer request must remain identical.
3. An unsupported change to sanding grit or laser marking must stop for definition review. Disabling printing, exhausting it and lacking a capacity count yield different outcomes. Missing charges remain unknown. No partial subtotal can be presented as a complete price.
4. Compare per-item courtesy allowances, the precision exclusion, the timed minimum and whole-unit stock checks independently. Confirm stock is never borrowed from incoming receipts.
5. Inspect the unknown forest leg in the route. Supplying a hypothetical 50 miles at 200 lb brings the example to 7.518 kg CO₂. This is a test value only.

## Evidence boundary

The twelve local tests cover registry integrity, stock arithmetic, courtesy terms, timed work, policy independence, minimum charges, revision handling, disabled and exhausted services, identity, invalid inputs and transport. These checks exercise trusted local records. They do not satisfy the full [integration plan](../05-integration/README.md) or N10. No live application, real vendor, manufacturing compiler, physical equipment, production authorization, lifecycle comparison or verified carbon footprint is represented.

For the next verification pass capture the actual System manifest, compare the unchanged manufacturing result with a separately reviewed service scope, and verify a late answer cannot be accepted after a scope change. Keep any published supplier and customer records separate from these fictional examples.
