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

The [original assembly guide](https://micromake.github.io/docs/delta/1/1/) gives **750 mm between brackets** and shows the 3030 uprights flush with the bracket ends. With a 40 mm [motor corner](content/STL/frame/frame_motor_x6.stl) at each end, the derived upright cut length is **830 mm** (`750 + 2 × 40`). The upper corners are flipped upside down. The **400 mm** crossbeams lie flat (40 mm deep, 20 mm tall) against the outside faces of the corner wings. The extrusion slots are simplified. On the upper ring, the beam and corner bottoms are flush. On the lower ring, their tops are flush. The wing shoulders and beam length give about **456 mm** tower spacing in the preview; actual spacing remains unverified. The Frame Assembly includes six simplified NEMA 17 motors, each with a shaft and a three-cylinder pulley. The motors follow the corner model’s mounting face and shaft dimensions; the pulley is a visual proxy, not a verified belt alignment. The corner prototype is for fit checks only. The **Lower Assembly** shows the three printed skirt feet, the lower skirt panels, the screen mounting bracket and bezel, and one bottom electronics fixing plate. The plate preserves the [original DXF](content/STL/lower/bottom_fixing_plate.dxf) outline and holes, extruded to a provisional **3 mm**. Two power-supply placeholders (one optional) and a solid-state relay sit on the plate and follow the DXF mounting-hole patterns. Their enclosure sizes are approximate; wiring and cooling clearances are not modeled. The touchscreen is a simplified model sized to the bezel, not an electronics CAD model. The printed parts follow the original lower assembly layout, with the screen at the front and the switch cutout on the right. Fit is provisional; foot pads, the switch itself, fasteners, belts, and other motion hardware are not shown.

See [[Assembly/Frame|Frame Assembly]] for the reference instructions and [[BOM|Bill of Materials]] for the parts-list status.

The **Upper Assembly** includes three upper skirt corners, three skirt panels per side, and three printed limit switch mounts attached beneath the upper rails. The hexagonal [top fixing plate](content/STL/upper/top_fixing_plate.dxf) sits against the underside of the upper rails, modeled at a provisional **3 mm**. The printed base plate connector sits over its center opening, with the raised clip facing the rear. The sensors and Transmission Assembly are not shown yet.

**Transmission Assembly** shows three MGN12 rails with MGN12H carriages, centered on the inward faces of the uprights. The preview rails are **550 × 12 × 8 mm** with **25 mm mounting-hole pitch**; the 550 mm cut length matches the available documentation but requires physical validation. Each rail has a printed stop from the original STL, seated over the lower end with its screw hole aligned to the rail’s last mounting hole. The simplified carriages have steel bodies, green end caps, and red seals. The 9 mm GT2 belts are listed in the BOM but not modeled yet.

**Heated Bed Assembly** shows one printed mount centered on the inner T-slot of each lower rail. The steel ball placeholders are **10 mm** in diameter with a simplified blind bore for an M4 screw. The ball diameter is estimated from the reference images. The two side baffles and the rear baffle form a **310 mm nominal opening**, measured from the inner arcs of the STL files. The preview fits a **309 mm aluminum plate, 6 mm thick** and a separate PEI sheet with a front pull tab and two small holes, shaped from a V400 reference photo. That leaves **0.5 mm nominal radial clearance** at the baffles. Check clearance with the bed hot before committing to this diameter. The [bed plate DXF](content/STL/heated-bed/heated_bed_plate.dxf) includes three **3 mm through-holes** centered over the support balls; hide the PEI sheet to see them. The real mounting-pocket geometry, PEI tab and hole dimensions, and sheet thickness are not verified.

**Flange Assembly** shows the four trim pieces on each upright: two end edges and two accent-colored intermediate flanges. The trim stays with the uprights when the rings are separated. Fasteners are not shown.

**Final Touches** includes the three top cover plates, their center connector, and the motherboard fan bracket. Hide the cover plates to inspect the bracket. The motherboard, fans, and silencer aren’t modeled here yet; cover and bracket clearances still need a physical fit check.

## Extending the preview

The preview follows Tri-Zero’s interactive wiki viewer pattern. Here the extrusions are generated from two reusable profiles so each ring can move and each layer can be hidden independently. The `frame` scene group keeps the same top-level ID as the BOM. The viewer loads one corner STL and places it at the six tower ends. Verify its hardware fit and motor shaft position before adding the rest of the motion assembly. Use assembled transforms for imported CAD; print-ready STLs generally have their own local origins.
