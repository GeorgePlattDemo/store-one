# 09 · What wood should I buy?

Start at the [ten-page wood worksheet](wood/README.md). This is the maintained Store 1 source for beginner material selection, suitability, sourcing questions and transport arithmetic. Use [stock.csv](stock.csv) for the price and inventory edition. The last field points to a worksheet page.

## How to read the rack

The 67 rows cover 37 dimensional combinations, 14 random-width lumber lines, seven panels and nine supplementary products. All counts, receipt states, branch assignments and SKU names are simulated. M denotes a modeled retail amount. H and P reproduce the small-quantity basis in the [evidence register](../07-industry-research/README.md). All amounts are integer US cents per purchase unit. The model does not infer dealer purchase costs. It cannot establish an area-wide low price.

A nominal 2×4 is a purchasing class. The [documented #1 yellow pine sizes](https://www.capitolcitylumber.com/product/2x4-1-yellow-pine-lumber-s4s/) inform the four 2×4 lengths. Other section and length combinations are test cases. Every actual section, grade, moisture reading and usable run needs verification before manufacture. SPF and southern yellow pine are separate requirements. Treated stock awaits classification. Never substitute based on price.

The stock study subtracts reserved and unavailable quantities from on-hand once. These sets must be disjoint. Incoming units do not contribute. A BF balance gives volume, never proof of a particular board width. Panel thickness and hardware compatibility need measurement. No material-only extension is a manufacturing answer.

Use three sensitivity cases for one SKU with a two-piece request. Zero usable means no immediate supply, one is short, and two covers quantity only. These values model the decision boundary. They do not estimate typical stock.

## Replace a scenario

Complete [one row per lot](intake.csv) from a count and dated sales record. Keep unavailable stock, separately identified remnants, incoming receipts and special orders distinct. Record the owner of any adjustment. Investigate negative balances or conflicting updates before using them. The blank worksheet has no live importer.

[Route example](route.json) · [Scope and capabilities](../10-capabilities/README.md)
