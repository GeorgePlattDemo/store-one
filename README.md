# Scan-to-Build | Store One

What can this yard supply, what will it cost, and what work will the customer still have to do?

Store 1 is the first yard we intend to take through the entire process. A yard owner should be able to connect existing business software or bring a stock list, identify the work the yard offers, set limits and charges, and preview exactly what a customer will see. A customer should be able to change one requirement and see the consequences while the wood is still on the rack.

[Run Yard Operations locally](21-interoperability/README.md) with Node.js 24 and Python 3.10+ using `node 36-api/server.mjs`. Open the private manager link printed in your terminal. The local study connects inventory, manufacturing estimates, selected services and simulated fulfillment. No live order, payment, external provider or machine is authorized.

## Follow one job

A customer needs two 16-inch braces with parallel 30° face miters and a centered spot on each piece. System carries the confirmed dimensions, reference edge, spot locations and depths to the yard. The yard chooses suitable parent stock and checks whether it can hold, cut and spot the pieces as specified.

If the yard can cut the braces but cannot spot them, the customer needs to know that before deciding. The original requirement stays on the record. Any offer to do only part of the work must identify the unfinished work and require the customer's agreement. A spot cannot be represented as a finished hole.

Now change the length to 18 inches. Which board would the yard use? Would the price or completion time change? Could another yard supply the whole job? The customer should be able to ask those questions without redrawing either part.

## What belongs here

| Participant | Responsibility |
| --- | --- |
| [Program](https://github.com/GeorgePlattDemo/3d-solutions-program) | Sets out the research purpose, economic questions and proposed physical trials. |
| [System](https://github.com/GeorgePlattDemo/new-system) | Preserves the customer's definition, sends the inquiry, presents each answer and records the decision. |
| [Store Zero](https://github.com/GeorgePlattDemo/store-zero) | Remains the separate reference supplier for reproducible comparisons. |
| Store 1 | First complete supplier implementation planned here, with its own business connections, planning, verification and records. |
| Stores 2 and 3 | Later independent configurations of the same software for testing differences in inventory, geography, services and equipment. |

Store 1 must install, run and pass its own tests with Store Zero absent. Its first release must account for every required connection, from supplier registration and inventory through manufacturing, commercial decisions, inspection and handoff. Each connection must disclose whether it has been tested against a real system, exercised in simulation or remains unverified.

A small yard can participate with limited equipment. Its software still has to give a complete and truthful answer.

## Where to begin

1. [Read the full definitions](01-definitions/DEFINITIONS.md) used for this edition.
2. [Find the governing documents and their exact source revisions](02-governance/README.md).
3. [Follow the independent Store requirements](03-specifications/STORE-NODE-SPECIFICATION.md) from yard administration through the service schedule and comparison tests.
4. [Inspect the integration plan and acceptance tests](05-integration/README.md).
5. [Find a technical question in your field](06-participation/README.md).

The planned System landing page keeps the three customer entry choices and adds supplier selection below them. Store Zero remains the default. Store 1, Store 2, Store 3 and All Stores become available as their connections are verified. An unavailable yard must be identified. Another yard cannot silently answer in its place.

[Try the existing System demonstration](https://system-candidate-production.up.railway.app/). It is separate from this work. Commercial events and machine evidence in the demonstration are simulated. Only the yard can authorize physical production.

Define it once. Nobody downstream should have to redraw it.
