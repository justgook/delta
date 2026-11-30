---
title: 3D Preview
eyebrow: experiment.DELTA / Assembly
summary: A future full-assembly view with independently toggleable groups.
status: todo
---

```assembly-preview
```

See the [[Introduction|project overview]] or browse the [[BOM|Bill of Materials]].

## Preparing the model

Once we have CAD, place every part in its installed position in a common coordinate system. Individual print-ready STLs usually don't contain that placement, so simply converting them to GLB won't reconstruct the printer.

Export **one assembled GLB** with named groups matching the IDs above. Verify units and orientation at export. The viewer can then hide or show each group without moving the rest of the assembly. These same groups drive the BOM filters.
