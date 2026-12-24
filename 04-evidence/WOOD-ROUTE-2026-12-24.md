# Wood route, 24 December 2026

This note does not rewrite [VERTICAL-SLICE-2.md](VERTICAL-SLICE-2.md), [SEPARATION-2026-12-24.md](SEPARATION-2026-12-24.md), [STATUS-2026-12-23.md](STATUS-2026-12-23.md), or [STOCK-AS-DATA-2026-12-24.md](STOCK-AS-DATA-2026-12-24.md).

[VERTICAL-SLICE-2.md](VERTICAL-SLICE-2.md) still says the wood and window routes load a sibling User-1 envelope, and that select stock follows `selectProfile`, `SELECT_PROFILE=1`, or `SYSTEM_ROOT`. The sibling imports were removed in pull request 17, merged as `1b9974f58ce9bae71665064bd10c5179033330e6`. That fact is already in the separation note.

The separation note still says the yard honors `SELECT_PROFILE=1` and `x-select-profile: 1` as the way onto the select edition. That was true on that note. Pull request 18, merged as `ce46279b86621c7f1d3169540c15625c6c1236c1`, changed the wood route. The edition is `woodService` on the yard profile: `base`, `select`, or `cut-only`. A request header cannot turn it on. The same header remains a yard-side switch for the separate store-answer route. `SYSTEM_ROOT` still does not select the profile.

The measured results are in the stock-as-data note. Pine alcove at 65 and 66 inches is 41192 cents when the yard profile is `select`. Cherry stays refused. The 1431-cent brace was not changed.
