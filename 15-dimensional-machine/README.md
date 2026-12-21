# 15 · D-001 dimensional stock

Run `node 14-manufacturing-core/estimate.mjs 15-dimensional-machine/brace.json` from the root.

[The brace inquiry](brace.json) preserves the section 8.2 definition and manifest. Two 16-inch SPF parts have parallel 30° face miters, a long-to-long outer-edge reference and one centered spot each. The 60-inch requirement is a minimum. The local stock study selects an eight-foot board at $4.30. Modeled machine service of $6.01 gives $10.31. The reference dealer's $8.62 uses a different parent.

The [core](../14-manufacturing-core/core.mjs) retains the dimensional saw envelope, roller-control checks, reference-cut sequence, material allowances, spot point and full-diameter depth, registered milling and occupancy calculations. A spot cannot fulfill a through-hole. A missing operation or unsupported angle cannot be priced away. Price depends on a feasible complete plan within the declared search space.

The linear machining target is ±1/32 inch. Do not apply it as an angle, a guarantee of finished assembly fit or proof of repeatability. Record the datum, both finished lengths and end geometry, spot position and depth, actual stock and holding conditions before any physical assessment. The current inspection helper is a numerical study, with automatic inspection rows limited to panel saw passes.

[Full engineering source](../03-specifications/STORE-ZERO-MASTER.md) · [Inspection limits](../18-accuracy-and-inspection/README.md)
