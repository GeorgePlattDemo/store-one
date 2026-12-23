# Store One private wood service

This read-only service evaluates fictional budgets through the existing wood evaluator. It preserves simulated supplier and modeled cost labels, explicit refusals, customer work, physical holds and the prohibition on release. It never authorizes execution. Stock, equipment, roller contact and kit suitability remain unverified in the field.

## Build from the repository root

A build context limited to 20-runtime omits the manufacturing engine and its stock, panel, inspection and reconciliation dependencies. Use the whole repository as build input. Use Node 24 and a fresh output directory. The build refuses to overwrite a directory. It generates a disposable modeled catalog inside the output and checks both editions. Never use this generator against an operating yard's stock.

```sh
node 20-runtime/scripts/build-wood.mjs wood-artifact
node wood-artifact/20-runtime/system/window-http.mjs
```

For private operation set PORT to 8080 and retain the existing WINDOW_TOKEN. Supply a distinct 64-character lowercase hexadecimal WOOD_TOKEN shared only with User-1. Set WOOD_SERVICE to select for SELECT-1 or cut-only for the simulated restricted yard. The latter withdraws spotting from the base braces service. The mode belongs to the Store process. The user cannot select it in a payload. Omitting WOOD_TOKEN keeps the existing window-only service in place. No deployment settings are changed by this build.

## Contract

POST /v1/home-1/wood-budget accepts a maximum 32 KiB compact JSON owner definition through the authenticated private route. It rejects browser Origin headers. X-Wood-Request carries the lowercase SHA-256 digest of the exact body. The private service checks digest, job and revision consistency, demand bounds and confirmation before evaluation. The caller must use User-1's exact fictional projection. The credential authenticates the service, not an individual. The digest is an integrity check, not a signature.

A successful HTTP exchange returns the local evaluator's structured object unchanged. An HTTP 200 may contain a refusal. A transport or evaluator failure cannot be treated as a budget. There is no cached or alternate-yard fallback. The service has no ordering path and does not store revisions. User-1 owns decisions, history, replay checks for the current record and exports.

Run the paired User-1 D1.3 verification for real two-leg HTTP checks. A deployed verification must additionally check the approved public origin, TLS, private DNS, credentials, health, both existing windows and new wood paths, and a controlled outage on an isolated service. Local checks do not establish those deployment properties.
