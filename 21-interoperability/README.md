# 21 · Run Store One at a yard

Run from the repository root with Node.js 24 and Python 3.10 or newer. The local application needs only their standard libraries. No external accounts, Docker, cloud database or separate Store Zero checkout are needed.

```sh
node 36-api/server.mjs
```

Open the manager link printed in the terminal. Stop with Ctrl+C. On machines where the Python executable is named python, set the PYTHON environment variable to python. The server binds to 127.0.0.1 on an available port. Opening the HTML file directly cannot perform transactions.

![Yard desk with the simulated brace estimate](../37-yard/desk.png)

## Five-minute walkthrough

1. In Job desk leave the brace, sanding, two additional tags, one printed list, dust removal and pickup selected. Ask the yard. Check manufacturing $10.31, services $4.00 and total $14.31 before tax. The paper tags are additional to the model's part identity records.
2. In Yard policy include E01 with the sale, preview, then publish. Ask again with the same requirements. The new result is $13.81. The work still takes 324 staff seconds. Previous offers require a fresh inquiry. Use Review prior policy to reverse the change.
3. Choose a simulated referral if desired. Read the scope in the work record. Simulate acceptance, start virtual work, inspect, and record collection. Try the rework loop. Activity shows the routing of each update. No external message is sent.
4. On the Playhouse example clear printed copies and use pickup. Compare standard and close precision at $76.56 and $96.56. Request courier service. Vehicle review blocks a complete price for a panel.
5. In a second terminal start the [empty location](blank.json) with the command below. Ask for the same brace. In Inventory preview [the sample rows](../26-inventory/example.csv) and publish. Ask again. At the sample price the second location can now supply one order for $14.76. The two locations cannot share stock or credentials.

```sh
node 36-api/server.mjs 21-interoperability/blank.json
```

## Operating limits

This is a local single-operator integration study for fictitious data. Use a separate trusted OS account or environment for each operator test. Never expose the listener, copy a session link into messages or place private business data in this public repository. Sessions expire on restart. The database persists. Use a new YARD_HOME directory for an independent trial. Keep it outside Git. For role testing set SHOW_ROLES=yes in a trusted terminal before launching. Anyone with access to that terminal or the database is inside the trust boundary.

The [configuration](store.json) names one location and initial setup. The second example is an isolation test, not a commissioned Store 2. Choose a unique location and a fresh data directory for each enrollment. The empty profile carries the same mapped products with zero counts. It cannot quote until stock is declared. The seeded profile starts with a synthetic snapshot valid for 24 hours. Expired counts require a verified CSV update. Counts do not refresh merely by opening the screen. The labor pool represents one finite study period. There is no automatic shift renewal.

## Where to inspect the implementation

| Section | Responsibility and status |
| --- | --- |
| [22 · Data model](../22-data-model/domain.mjs) | Location, protocol, example definitions and supported service IDs |
| [23 · Persistence](../23-persistence/db.mjs) | SQLite state, transactions, versions, request retries and event history |
| [24 · Permissions](../24-permissions/README.md) | Server-side roles, location boundaries and operating limits |
| [25 · Network](../25-network/README.md) | Local HTTP client and opt-in System bridge |
| [26 · Inventory](../26-inventory/stock.mjs) | Reviewed CSV updates, price, expiry, availability and allocation |
| [27 · Workforce](../27-workforce/schedule.mjs) | Counter and shop task times against one simulated labor pool |
| [28 · Purchasing](../28-procurement/order.mjs) | Simulated replenishment and receipt for mapped items |
| [29 · Providers](../29-providers/referral.mjs) | Consent and local response for an assembly inquiry |
| [30 · Delivery](../30-delivery/fulfillment.mjs) | Counter pickup or modeled short-board courier |
| [31 · Accounting](../31-accounting/ledger.mjs) | Simulated clearing, cancellation and closeout |
| [32 · Notifications](../32-notifications/outbox.mjs) | Department messages recorded locally |
| [33 · Events](../33-events/history.mjs) | Durable role, action, job version and time |
| [34 · Commercial answer](../34-commercial/README.md) | Reconcile manufacturing Q, service scope and handoff |
| [35 · Equipment](../35-equipment/virtual.mjs) | Read-only modeled operations and inspection targets |
| [36 · Server](../36-api/server.mjs) | Loopback listener, session enforcement and [work order transitions](../36-api/workflow.mjs) |
| [37 · Yard Operations](../37-yard/index.html) | Job desk, work orders, inventory, policy, activity and connection directory |
| [38 · Verification](../38-integration/README.md) | Repeatable tests and boundaries |

## How a dealership adds another system

The [connection directory](connectors.json) distinguishes implemented local behavior from candidate providers. Its links open vendor pages manually. Adding a link grants no access. Epicor, Spruce, Square, ADP, UKG, labor providers, specialty dealers, couriers, accounting providers and messaging products have no live sessions here.

Begin with one named owner and source of truth per field. For inventory, map native SKU, branch, units, counts, held stock, unavailable stock, prices and timestamp. Compare a read-only snapshot against a physical count. Do not let two connectors publish the same field. Quarantine conflicts. A future outbound connector needs separate credentials, permitted actions, approval rules, provider request IDs, delivery receipts, retry limits, reconciliation and revocation tests. Link-only, read-only, sandbox and authorized live access must remain distinct.

## Scaling boundary

Today each location gets its own process, database file and credentials. SQLite serializes writes. A short transaction checks request identity, revalidates business state, writes the job and any resource changes, records the event and retains a replay result. A timeout never selects another supplier. There is no synchronized cloud inventory.

For higher throughput, move the synchronous evaluation and Python subprocess out of the write transaction into bounded workers. Recheck immutable publication and stock versions at commit. Preserve the transaction boundary with database constraints, row-level contention tests, separate per-location permissions, tenant-scoped queues and a durable provider delivery ledger. Exercise restoration, revocation, measured latency, load and duplicate-event recovery before shared hosting. No enterprise throughput claim is made.
