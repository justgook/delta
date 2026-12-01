---
title: Original Drawings & Downloads
eyebrow: Venture Delta / Archive
summary: Official fixing plate DXFs, the wiring diagram, and an audit of Micromake’s repositories.
status: reference
---

## Electronics fixing plates

Micromake’s [Venture-Delta DXF directory](https://github.com/micromake/Venture-Delta/tree/e3993cca62584ce6f7df90384454b5d4f629281e/DXFs) contains the original 2D profiles and mounting holes. These are the plates in the electrical fixtures chapters, not the three-piece printed top lid.

| Drawing | Qty | Overall DXF bounds |
| --- | ---: | --- |
| [Bottom fixing plate V1.0 (DXF)](content/STL/lower/bottom_fixing_plate.dxf) · [[Assembly/Lower|Lower Assembly]] | 1 | 451.26 × 392.13 mm |
| [Top fixing plate V1.0 (DXF)](content/STL/upper/top_fixing_plate.dxf) · [[Assembly/Upper|Upper Assembly]] | 1 | 369.50 × 320.00 mm |

Both drawings declare millimetres. The dimensions are the bounds of the drawn geometry, not extrusion cut lengths. Verify material, thickness, countersinks, and fit on Raven Delta before ordering; the DXFs do not specify those as fabrication requirements.

## Other downloads

- [Venture Delta wiring diagram (PDF)](content/reference/venture-delta/files/line-connection/jxt.pdf) — see [[Assembly/Line Connection|Line Connection]].
- [[bom?kind=print|Printable parts in the BOM]] — includes all 48 original STL downloads and quantities.

## Micromake repository audit

| Repository | Build files found |
| --- | --- |
| [Venture-Delta](https://github.com/micromake/Venture-Delta/tree/e3993cca62584ce6f7df90384454b5d4f629281e) | The two plate DXFs above. `CADs/test.step`, `STLs/stl.stl`, and `firmware/printer.cfg` are placeholders. The earlier bottom DXF under `CADs/` is identical to the current one. No releases or tags found. |
| [docs](https://github.com/micromake/docs/tree/b75459bb2d3f83b01088cafd526412ec89aa324a/docs/delta) | English guide. Its 48 STL files and wiring PDF match the files in `micromake.github.io` byte for byte. |
| [micromake.github.io](https://github.com/micromake/micromake.github.io/tree/fab064438fbcfcf2625a99e9c2b067d46c7ee55b/docs/delta) | Source already used for this wiki’s archive; no separate plate or frame drawings found. |
| [wiki](https://github.com/micromake/wiki/tree/f69b5761b4ba5027e14da2ad66d081c28d7069f3/docs/delta) | Earlier guide text and illustrations; no additional CAD or cut files found. |
| [KlipperScreen](https://github.com/micromake/KlipperScreen/tree/d39af29624585aef62a5274a954bb3cce840f861) | Touchscreen UI fork; no printer drawings found. |
| [helixscreen](https://github.com/micromake/helixscreen/tree/a9482f19ed557c21d34a773ed774fcdcb6697e64) | Touchscreen UI fork with a [Venture Delta catalog entry and image](https://github.com/micromake/helixscreen/commit/c3ae1bef669869f1a9f74e87100e5292c9c6349d), not mechanical drawings. |

Still missing: original corner CAD, an assembled frame model, and a verified 2040 crossbeam cut length or tower spacing. The fixing plate outlines and mounting holes are useful references for checking the frame, but do not on their own establish those dimensions.
