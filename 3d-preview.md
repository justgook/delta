---
title: 3D Preview
eyebrow: Raven Delta / Assembly
summary: Inspect Raven Delta’s uprights, triangular rings and printed corner prototypes.
status: in-progress
---

**Frame study · not fabrication CAD.** Drag to orbit, zoom in to inspect the slots, or use the top view to check the triangular layout. Expand or collapse folders in the table to browse parts. Use the checkboxes to show or hide an assembly, a group, or one part. Select a part by clicking its name in the table or by clicking it in the 3D view. Separate the rings to see how the frame fits together.

```assembly-preview
```

## Frame geometry

The [original assembly guide](https://micromake.github.io/docs/delta/1/1/) gives **750 mm between brackets** and shows the 3030 uprights flush with the bracket ends. With a 40 mm [motor corner](content/STL/frame/frame_motor_x6.stl) at each end, the derived upright cut length is **830 mm** (`750 + 2 × 40`). The upper corners are flipped upside down. The **400 mm** crossbeams lie flat (40 mm deep, 20 mm tall) against the outside faces of the corner wings. The extrusion slots are simplified. On the upper ring, the beam and corner bottoms are flush. On the lower ring, their tops are flush. The wing shoulders and beam length give about **456 mm** tower spacing in the preview; actual spacing remains unverified. The corner prototype is for fit checks only. The **Lower Assembly** currently shows only the three [printed skirt feet](content/STL/skirts/lower_skirt_foot_x3.stl), mounted under the lower beams. Their fit to the recreated motor corners is provisional. Foot pads, other skirts, fasteners, motors, and motion parts are not shown.

See [[Assembly/Frame|Frame Assembly]] for the reference instructions and [[BOM|Bill of Materials]] for the parts-list status.

## Extending the preview

The preview follows Tri-Zero’s interactive wiki viewer pattern. Here the extrusions are generated from two reusable profiles so each ring can move and each layer can be hidden independently. The `frame` scene group keeps the same top-level ID as the BOM. The viewer loads one corner STL and places it at the six tower ends. Verify its hardware fit and motor shaft position before adding the rest of the motion assembly. Use assembled transforms for imported CAD; print-ready STLs generally have their own local origins.
