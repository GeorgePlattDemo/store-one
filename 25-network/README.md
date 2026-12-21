# 25 · Local supplier connection

The [client](client.mjs) is pinned by the caller to one loopback URL, location, release and protocol STB-YARD-LOCAL-1. The startup release is a digest of local runtime and fixture files, distinct from a Git commit. System's Store Zero protocol and release pin remain unchanged.

| Method and path | Purpose |
| --- | --- |
| GET /health | Identity, simulation boundary, current publication and supported routes |
| GET /v1/yard | Authenticated branch view |
| POST /v1/requests | New or revised quote |
| POST /v1/publication | Manager preview or publication with expected version |
| POST /v1/commercial-events | Role-gated simulated job, purchasing and referral actions |
| POST /v1/machine-evidence | Virtual evidence for an identified job |

POST JSON contains protocol, node, release, key and action. The key identifies one attempt. Reuse the same key and identical command after transport uncertainty. A changed payload under that key conflicts. A new customer decision uses a new key. Cached responses reproduce a past result and cannot substitute for a live status check. An acceptance requires matching job, version, scope, definition and explicit consent. The server re-evaluates the selection before committing. See [tests](../38-integration/yard.test.mjs) for working request bodies.

A quote input carries project, increasing revision, the inquiry including its manifest, selected service IDs and method. The definition digest excludes the transport request ID. The scope digest also binds the requested services, method and revision. The service revision retires the earlier unaccepted offer. Any live network contract must additionally implement the adopted publication identities and the complete N6–N8 validation and disposition requirements.

## System-side test

The [bridge](system-bridge.mjs) imports the external System checkout's actual session functions, opens Project 1, sets SPF, 16 inches and 30 degrees, saves and obtains the serialized inquiry. It preserves the manifest and sends the resulting request through the new local client. No code or flags in System are changed. For a repeatable run see [section 38](../38-integration/README.md).

An optional standalone bridge run uses SYSTEM_ROOT, YARD_URL, YARD_NODE, YARD_RELEASE and YARD_TOKEN for a private local system session. Do not check credentials into source control. The bridge does not replace System's published interpreter. Selection from the public landing page, full standard receipt verification, discovery, live vendor writes and production machine admission remain outside this release.
