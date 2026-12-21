# 17 · Straight panel work

A yard can choose to include rough transport cuts under its [counter policy](../08-store-profile/README.md). A precision requirement cannot use that allowance. The current Store 1 study charges each uninterrupted saw pass alike in either direction.

| Customer selection | Numeric toleranceIn | USD per pass |
| --- | ---: | ---: |
| Standard | 0.0625 | 10.00 |
| Close | 0.03125 | 20.00 |

These are owner-selected study rates. The versioned model owns both prices. Change the publication and model identity when changing a tariff. No silent downgrade or assumed tolerance is allowed.

A CROSSCUT runs vertically from the sheet’s bottom edge to its top and is located from LEFT or RIGHT. A RIP runs horizontally and is located from BOTTOM or TOP. Every line retains its original sheet datum. FINISHED_EDGE locates the retained edge on the named datum side. KERF_CENTER locates the tool center explicitly. The fixed kerf is ⅛ inch. Minimum nominal separation must leave at least six inches after kerf and worst-case modeled saw error. Aperture separation includes an inch of clearance, half kerf, the selected saw tolerance and the router target.

## A line on a drawing can require two cuts

[Grid example](grid.json) · [Planner](panels.mjs)

A vertical line makes a 24-inch left panel at standard precision. A horizontal line makes a 12-inch bottom panel at close precision. Both lines extend across the parent. Each second-stage strip is handled individually with its original perpendicular datum retained. There is no stacking.

| Explicit panelSequence | Physical passes | Saw charge | Manufacturing Q |
| --- | --- | ---: | ---: |
| CROSSCUT_FIRST | One $10 cut then two $20 cuts | $50 | $79.33 |
| RIP_FIRST | One $20 cut then two $10 cuts | $40 | $69.33 |

Both paths return four panels with the same nominal bounds. The rate covers alignment and saw travel. Different sequences occupy different amounts of time. The current estimate follows the declared sequence. The yard should present alternatives for review before adopting one. Without a sequence a mixed layout remains unresolved.

The [grid](grid.json) is a local planning proposal. All first-stage lines are parallel. The second set spans every resulting strip. Partial lines, internal saw stops and arbitrary part nesting are outside this definition. No additional transfer time beyond the alignment allowance has been measured or charged. Re-referencing, support and inspection on the actual equipment remain unqualified.
