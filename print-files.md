---
title: Print Files
eyebrow: Build resources / STLs
summary: Browse printable parts and reference models for the structural corners.
status: in-progress
---

[[bom?kind=print|Browse printable parts in the BOM]] for STL links and quantities, grouped by assembly. The Venture Delta files are organized by assembly in `STL/`, with upper and lower skirts collected in `STL/skirts/`. They are named from their BOM IDs and are not yet fit-tested for Raven Delta. The original fixing plate DXFs are listed in [[Reference/Venture Delta/Downloads|Drawings & Downloads]]. The frame corners below are Raven Delta prototypes.

## STL filename key

We follow the [Voron V0.2r1 manual](https://github.com/VoronDesign/Voron-0/blob/a0d5d1bc91d1b3bc0af6109384d8704f2bf97d10/Manuals/VORON_V0.2r1_Assembly_Manual.pdf) and its [released skirt filenames](https://github.com/VoronDesign/Voron-0/tree/a0d5d1bc91d1b3bc0af6109384d8704f2bf97d10/STLs/Skirts):

| Example | Meaning |
| --- | --- |
| `left_side_skirt_x6.stl` | Primary color (no prefix); print six for both assemblies. |
| `[a]_logo_x1.stl` | Accent color; print one. |
| `profile_cable_clip_3030.stl` | Primary color; quantity is as needed, so there is no `_xN` suffix. |

Raven Delta’s suggested accents are the **logo**, **connecting rod trim**, **linear rail stops**, and **intermediate tower flanges**, based on the [Venture Delta color examples](content/reference/venture-delta/files/line-connection/zj1.webp). `[a]_` is a color suggestion, not an optional marker. For example, `[a]_connecting_rod_trim_x12.stl` is optional and `_x12` is the count for a full set. Use the BOM for quantities and notes. DXF and OpenSCAD source filenames do not carry print markers.

## Skirts

| Shared STL | Upper | Lower | Total to print |
| --- | ---: | ---: | --- |
| [Middle skirt](content/STL/skirts/middle_skirt_x6.stl) | 3 | 2 | 6 (one spare) |
| [Left side skirt](content/STL/skirts/left_side_skirt_x6.stl) | 3 | 3 | 6 |
| [Right side skirt](content/STL/skirts/right_side_skirt_x5.stl) | 3 | 2 | 5 |

The shared middle skirt has been repaired into one watertight solid. The plain left and right meshes are unchanged. The lower right [switch-cutout skirt](content/STL/skirts/lower_right_skirt_with_switch_x1.stl) is a separate part.

## Frame Assembly

[OpenSCAD source](content/STL/frame/structural_corner_bracket.scad) · [Prototype STL](content/STL/frame/structural_corner_bracket_x6.stl)

The frame needs six corners, but **print just one for a bench fit check**. The prototype follows the Mini Kossel’s curved nose, angled wings, and rounded triangular opening, redrawn around a 30 mm upright, two 2040 beam faces, and a 40 mm corner height. It uses a provisional 38 mm setback from the tower axis to each beam end to leave room for the corner shoulders. The motor pattern stays 31 × 31 mm; the 63 mm offset to the shaft-side face of the plate is provisional, not a measured Venture Delta dimension.

Check the socket fit, T-nut engagement and screw lengths, motor and pulley clearance, and the belt centerline against the original hardware. The prototype has not been validated for rigidity or strength; don’t use it on a running printer yet.

### Motor corner prototype

[OpenSCAD source](content/STL/frame/frame_motor.scad) · [Prototype STL](content/STL/frame/frame_motor_x6.stl) · [GPLv3 license](content/STL/frame/frame_motor.LICENSE.txt)

This modified Mini Kossel motor corner is an alternative to the structural corner above, not an additional set. It adds an F695-2RS bearing seat and models a 1.6 mm shim for a motor with a 35 mm shaft. The shim, motor, and bearing are not part of the STL. Print one to check fit and alignment before making a set.

### Corner design references

- **Mini Kossel** — [`frame_motor.stl`](https://github.com/jcrocholl/kossel/blob/83b80e560b434d5352b9de0fbc87174bd02c059c/frame_motor.stl) integrates the NEMA 17 mount, so it’s the closer starting point. Its [OpenSCAD source](https://github.com/jcrocholl/kossel/blob/83b80e560b434d5352b9de0fbc87174bd02c059c/frame_motor.scad) is editable, but the stock design fits 15×15 mm extrusion, not Venture Delta’s 3030 uprights and 2040 crossbeams. Adapt the extrusion interfaces without scaling the motor holes. Measure the original motor shaft center relative to the extrusion mounting faces to preserve the belt path.
- **Doron‑Velta** — [`corner_block_x6.stl`](https://github.com/rogerlz/Doron-Velta/blob/a82c296ccb510cbbfe7076c85b129f3d522aef9e/STLs/Corners/corner_block_x6.stl) is a second reference. It uses a separate [NEMA 17 mount](https://github.com/rogerlz/Doron-Velta/blob/a82c296ccb510cbbfe7076c85b129f3d522aef9e/STLs/Corners/n17_stepper_mount_x3.stl) and is not a verified drop-in for Venture Delta.
