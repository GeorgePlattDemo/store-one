# 18 · Specify the finished result

A finished edge 24 inches from the original datum at ±1/32 inch must fall between 23 31/32 and 24 1/32 inches. The blade center must account for the material removed. A positioning command alone cannot prove the result.

[Inspection helper](inspect.mjs) returns one uninspected target per saw pass. Compare measurements at both ends and the midpoint. Record datum identity, instrument, uncertainty, material condition, operator, time and observed readings. Check squareness and edge damage separately. A reading within the limit after including measurement uncertainty is WITHIN_MODEL. A reading entirely outside is OUTSIDE_MODEL. Overlap requires REVIEW. None of these states authorizes production.

| Feature | Boundary still requiring evidence |
| --- | --- |
| Cut from one verified datum | The selected tier applies to that finished edge at the specified distance. |
| Piece bounded by two cuts | Add both edge tolerances for the conservative cut contribution. Two ±1/16 cuts can give ±1/8 across the two cuts. |
| Uncut dimension | A null cut contribution means parent measurement is required. |
| Curved opening | Verify the finished profile against the confirmed contour, including flat-to-arc transitions and remaining tabs. |
| Dimensional component | Verify length, end angles, spot geometry and relevant surfaces against their own references. |

The model assumes nominally square, stable stock and a fixed kerf. Include actual parent error, kerf variation and datum transfer before claiming whole-piece fit. A tighter span between two cut edges needs separate review. The current interface does not accept a general assembly tolerance. No process capability study has been completed.
