# Accept binding, 24 December 2026

This note does not rewrite [STATUS-2026-12-23.md](STATUS-2026-12-23.md). That file still records the store accept as unbound. The observation was true on `40a2842be769e1e764b2835c37b3ee4e4b188bb4`.

On that commit, a direct accept of the brace package with `previewRevision` `made-up` and `previewExpiresAt` `2000-01-01T00:00:00.000Z` returned `SUPPORTABLE`, `accepted=true`, `state=RESERVED`. Jobs went from 0 to 1. Allocated stock went from 0 to 1. `physicalRelease` was false. The yard did not read the revision or the expiry.

After this change, that post is `PREVIEW_BINDING_MISSING` and leaves jobs, events, stock and service capacity unchanged. A wrong or stale `approvalRevision` is `PREVIEW_REVISION_MISMATCH`. An expiry at or before the yard clock is `PREVIEW_EXPIRED`. A matching revision and a later expiry still reserves the modeled brace at 1431 cents, reported as $14.31, and the receipt echoes that revision and expiry. `QUOTE_ONLY` and `OFF` still return `ADMIN_HOLD` and reserve nothing.

The hash is of the disclosed package only. It is not User-1's private `approvalRevision`, which includes measurements that are not sent. User-1 `0924870` still posts the package alone. That caller is refused until its own change sends this revision and the preview expiry.

Checked with Node v22.24.0. The contract-set manifest is not part of this note. The change is pull request 15, https://github.com/GeorgePlattDemo/store-one/pull/15, and it is not merged.
