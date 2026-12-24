# Separation, 24 December 2026

This note does not rewrite [VERTICAL-SLICE-2.md](VERTICAL-SLICE-2.md). That record still says the wood and window routes loaded a sibling User-1 envelope module when the file was present.

On this date those imports are gone. A home envelope posted to the wood route is refused with 400. The route does not project it. The window route accepts only a job that already matches its contract.

`SYSTEM_ROOT` no longer selects the longitudinal profile. The yard still honors its own `SELECT_PROFILE=1` process setting and the `x-select-profile: 1` header. That header is a yard-side switch, not an owner instruction and not a System path.

The optional System session check moved from `38-integration/yard.test.mjs` to `38-integration/system-bridge.test.mjs`. The default yard run does not include it. A skip of that file is not a pass.

`YARD_JSON=1` makes `36-api/server.mjs` print one JSON line with the local base URL and keys, then stay up. It is for an operator process on the same machine. It is not a public API. `20-runtime/scripts/replay-check.mjs` answers a pinned integration check on stdin. User-1 may spawn it. This repository still does not import User-1.

The published contract set is `store-contracts-1` in `20-runtime/contracts/CONTRACTS-MANIFEST.json`. The update procedure is `20-runtime/docs/CONTRACT-PIN.md`.
