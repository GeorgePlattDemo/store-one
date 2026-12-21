# 20 · Reproduce the manufacturing study

Run from the root on Node 24 and Python 3.10+.

```sh
node 14-manufacturing-core/estimate.mjs
node --test 20-manufacturing-verification/check.test.mjs
python3 13-verification/check.py
```

[Tests](check.test.mjs) · [Recorded inquiries](inquiries.json) · [Reference candidates](reference.json) · [Store 1 entry](../14-manufacturing-core/README.md)

The six reference inquiries are the five projects and the 18-inch brace revision from [master section 8](../03-specifications/STORE-ZERO-MASTER.md). Their matching board families, half-inch sheets and hardware were extracted from the [donor catalog](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/data/store-zero-catalog.json) for tests only. The local supplier does not load these candidates. The legacy sheet replay explicitly identifies kerf centers and a new standard-precision revision to compare prices. It does not assert identical tolerances or wire compatibility.

| Reference inquiry | Regression Q |
| --- | ---: |
| Brace 16 / 18 | $8.62 / $9.13 |
| Alcove | $372.19 |
| Window seat | $1,313.61 |
| Outdoor Build | $293.28 |
| Playhouse | $76.56 |

Outdoor Build reaches the search limit. Its Q is a feasible result with incomplete search. Removing all unselected candidates changed the search order and produced $288.11 in an exploratory run. Retain alternatives and report search status. Never claim this price is a global minimum.

The Store 1 examples exercise independent stock selection, mixed precision, both grid sequences, kerf accounting, routing clearance, minimum sizes, review and refusal paths, stock exhaustion, manifest identity, inspection uncertainty and tampered billing. They do not run the complete upstream test suites, prove physical tolerance or connect to System. The next integration test must use a separate client process with supplier identity and a fresh scope revision.
