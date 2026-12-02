---
title: 3D Preview
eyebrow: Raven Delta / Assembly
summary: Inspect Raven Delta’s uprights, triangular rings and printed corner prototypes.
status: in-progress
---

**Frame study · not fabrication CAD.** Drag to orbit, zoom in to inspect the slots, or use the top view to check the triangular layout. Toggle the uprights, rings, and colored motor corners independently, or separate the rings to see how the frame fits together.

```assembly-preview
```

## What’s modeled

| Part | Count | Preview detail |
| --- | ---: | --- |
| 3030 uprights | 3 | 30 × 30 × 830 mm, simplified slots |
| 2040 crossbeams | 6 | 40 mm deep × 20 mm tall × 400 mm long; three per ring |
| Printed motor corners | 6 | The 40 mm [motor corner STL](content/STL/frame/frame_motor_x6.stl) at both ends of each tower, flipped upside down at the top |

The [original assembly guide](https://micromake.github.io/docs/delta/1/1/) gives **750 mm between brackets** and shows the uprights flush with the bracket ends. With a 40 mm corner at each end, the derived upright cut length is **830 mm** (`750 + 2 × 40`). The **400 mm** crossbeams lie flat against the outside faces of the corner wings. On the upper ring, the beam and corner bottoms are flush. On the lower ring, their tops are flush. The wing shoulders and beam length give about **456 mm** tower spacing in the preview; actual spacing remains unverified. The corner prototype is for fit checks only. Fasteners, motors, and motion parts are not shown.

See [[Assembly/Frame|Frame Assembly]] for the reference instructions and [[BOM|Bill of Materials]] for the parts-list status.

## Extending the preview

The preview follows Tri-Zero’s interactive wiki viewer pattern. Here the extrusions are generated from two reusable profiles so each ring can move and each layer can be hidden independently. The `frame` scene group keeps the same top-level ID as the BOM. The viewer loads one corner STL and places it at the six tower ends. Verify its hardware fit and motor shaft position before adding the rest of the motion assembly. Use assembled transforms for imported CAD; print-ready STLs generally have their own local origins.
