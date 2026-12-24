# Contract pin

`20-runtime/contracts/CONTRACTS-MANIFEST.json` is the published Store One contract set. `contractSet` is `store-contracts-1`. Each file name is paired with the SHA-256 of its exact bytes.

## Check

From `20-runtime`:

```sh
node --test tests/separation.test.mjs
```

The check reads every `*.json` in `contracts/` except the manifest. It fails when a file hash does not match the manifest. It also fails when the file list or a hash differs from the previous manifest while `contractSet` is unchanged.

## Update

1. Change the contract file.
2. Recompute its SHA-256.
3. Put that hash in the manifest.
4. Change `contractSet` to a new value. Do not reuse the old value.
5. Record the Store One commit the set was taken from.
6. Run the check above.

User-1 keeps its own copy and its own `PIN.json`. Updating User-1 is a separate change in that repository. This repository does not read User-1.

## What this set does not do

`x-select-profile: 1` is a yard-side switch for the store-answer route only. The wood route reads `woodService` on the yard profile. `SELECT_PROFILE=1` does not turn that edition on. `SYSTEM_ROOT` does not change an answer. The optional System bridge stays in `38-integration/system-bridge.test.mjs` and is not part of `npm test`.
