---
title: SolidCraft Assembly Study
eyebrow: Raven Delta / CAD
summary: Editable frame geometry, fixing plates, top lid, and a library of unplaced STL parts.
status: in-progress
---

[Open the SolidCraft design](content/CAD/Raven%20Delta%20-%20Assembly%20Study.sc). In SolidCraft, expand **Frame** to inspect or move individual upright, crossbeam, and corner occurrences. The **Unplaced STL library** is hidden on open; turn on its visibility in the browser to see one mesh of each remaining part, grouped by assembly. Use Paste (Instance) for additional quantities as you fit parts. The library uses print-file coordinates recentered for staging, not inferred installed poses.

## Positioned so far

- Three 830 mm 3030 uprights, six 2040 crossbeams with their 40 mm side upright, and six copies of the Raven fit-prototype corner mesh. The frame parent is grounded but its individual components are not rigid-jointed.
- Both original fixing plate DXFs, made into solids with a provisional 3 mm thickness. Their vertical positions are fit-study assumptions. The plate outlines and holes are preserved.
- Three top lid panels located from their common seam intersection, and the center connector. The overall lid height is provisional until the skirt supports are located.
- The other 46 STLs are imported as unplaced mesh references. Motion hardware, the heated bed itself, electronics, and fasteners are not modeled or mated. This is not a finished printer assembly.

## First dimensions to check

The [[Assembly/Upper|upper guide]] shows the plate attaching to the top beam slots. The three pairs of mounting holes in its DXF sit **150 mm from center** along the three side normals. If the holes line up with the beam centerlines, the tower pitch is `2 × 150 × √3 ≈ 519.62 mm`. The saved CAD study uses that inference, which gives a **443.62 mm** crossbeam at a 38 mm setback per end. That is not the measured stock length: the 2040 crossbeams are **400 mm**, and the wiki preview now models them at that length. The CAD study has not been refit to the measured beams; check the corner, plate, and skirt interfaces. Change `tower_pitch` in SolidCraft to compare layouts; beam length and frame occurrences follow it.

The 3030 sketch comes from [Xem Studio’s 8 mm slot section](https://xemstudio.com/objects/3030-aluminum-extrusion/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), extruded to Raven’s length. The 2040 sketch was extracted from [Library of Everything’s 6 mm slot reference STEP](https://thelibraryofeverything.org/c/tslot-20.2040x100mm) and reoriented to make the 40 mm side vertical. It is an **open-slot proxy**, not the smooth-sided Venture profile. Both are editable sketches with length features. Check the actual slot family, corner clearances, and the NEMA 17 shaft/belt locations before treating this as fabrication CAD.

## Rebuild a clean study

From the repository root, run these commands with `solidcraft-cli` on PATH. Save to a new file so you don’t overwrite edits made in the app.

```sh
mkdir -p build.nosync
node .tools-src/raven-solidcraft.mjs > build.nosync/raven-assembly.json
solidcraft-cli run build.nosync/raven-assembly.json --save 'build.nosync/Raven Delta - Fresh Study.sc'
```
