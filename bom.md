---
title: Bill of Materials
eyebrow: Build resources / BOM
summary: Search by part ID or standard, filter by assembly or type, and open part sources.
status: in-progress
---

Start with the frame hardware and the printable parts from the original Venture Delta guide. **This is not a verified shopping list:** frame fasteners may change with the printed corners, and the archived STLs are not yet validated for Raven Delta. A Part ID is either a standard plus size (for example, `ISO 4762 M4×10`) or a descriptive `snake_case` name. The fabrication files live under `STL/`, grouped by assembly except for the shared `STL/skirts/` folder. STL filenames use the Part ID with [Voron-style color and quantity markers](#/print-files). For a shared skirt, the filename gives the total print count and the BOM lists the number installed in each assembly.

```assembly-bom
part_id	assembly	quantity	kind	description	source	notes
aluminum_extrusion_3030_830mm	frame	3	hardware	3030 upright, 830 mm	guide	Derived cut length: 750 mm between brackets plus two 40 mm corners, flush with the upright ends.
aluminum_extrusion_2040_400mm	frame	6	hardware	2040 crossbeam, 400 mm	guide	Measured cut length: 400 mm. Three per ring.
structural_corner_bracket	frame	6	print	Printed structural corner bracket	content/STL/frame/structural_corner_bracket_x6.stl	Fit prototype only. Print one to check the interfaces; not validated for use on a running printer.
frame_motor	frame	6	print	Motor corner bracket	content/STL/frame/frame_motor_x6.stl	Alternative to structural_corner_bracket, not an additional set. Print one for a fit check; not validated for use on a running printer.
drop_in_t_nut_30_series_m4	frame	6	hardware	30-series M4 drop-in T-nut	guide	Original kit hardware; recheck for the printed corners.
t_nut_20_series_m4	frame	12	hardware	20-series M4 T-nut	guide	Original kit hardware; recheck for the printed corners.
ISO 4762 M4×10	frame	18	hardware	M4 × 10 hex socket head cap screw	guide	DIN 912 designation. Original kit: 6 for uprights, 12 for crossbeams. Recheck for the printed corners.
serrated_conical_washer_m4	frame	18	hardware	M4 serrated conical washer	guide	The original guide describes a toothed disc spring washer; exact standard unverified. Recheck for the printed corners.
stepper_motor	frame	6	hardware	Stepper motor	guide	Original kit; verify the mount for the printed corners.
stepper_motor_vibration_pad	frame	6	hardware	Stepper motor vibration pad	guide	Original kit; recheck for the printed corners.
ISO 4762 M3×10	frame	TBD	hardware	M3 × 10 hex socket head cap screw	guide	DIN 912 designation. Original guide lists 12 but calls for four per motor (24 total). Verify before ordering.
lower_skirt_foot	lower	3	print	Lower skirt foot	content/STL/skirts/lower_skirt_foot_x3.stl	—
left_side_skirt	lower	3	print	Left side skirt	content/STL/skirts/left_side_skirt_x6.stl	—
lower_right_skirt_with_switch	lower	1	print	Right skirt with switch	content/STL/skirts/lower_right_skirt_with_switch_x1.stl	—
right_side_skirt	lower	2	print	Right side skirt	content/STL/skirts/right_side_skirt_x5.stl	—
middle_skirt	lower	2	print	Middle skirt	content/STL/skirts/middle_skirt_x6.stl	Shared print set: three upper, two lower, one spare.
screen_mounting_bracket	lower	1	print	Screen mounting bracket	content/STL/lower/screen_mounting_bracket_x1.stl	—
screen_front_bezel	lower	1	print	Screen front bezel	content/STL/lower/screen_front_bezel_x1.stl	—
bottom_fixing_plate	lower	1	hardware	Bottom electronics fixing plate	content/STL/lower/bottom_fixing_plate.dxf	Original DXF V1.0. Preview assumes 3 mm thickness; verify thickness, material, and fit before cutting.
tower_linear_rail	transmission	3	hardware	MGN12H linear guide rail and carriage	guide	Rail: 550 × 12 × 8 mm with 25 mm mounting-hole pitch. The documents are consistent with a 550 mm cut length; physical validation required before ordering.
linear_rail_guide	transmission	2	print	Linear rail guide	content/STL/transmission/linear_rail_guide_x2.stl	Alignment tool; remove after mounting the rail.
linear_rail_stop	transmission	3	print	Linear rail stop	content/STL/transmission/%5Ba%5D_linear_rail_stop_x3.stl	—
slider_pad	transmission	3	print	Slider pad	content/STL/transmission/slider_pad_x3.stl	—
slider_decorative_block	transmission	3	print	Slider decorative block	content/STL/transmission/slider_decorative_block_x3.stl	—
gt2_timing_belt	transmission	3	hardware	9 mm neutral GT2 timing belt, open-ended	guide	2 mm tooth pitch; one length per tower. Cut length not verified.
belt_tension_adjuster	transmission	3	print	Belt tension adjuster	content/STL/transmission/belt_tension_adjuster_x3.stl	—
limit_switch_mount	upper	3	print	Limit switch mount	content/STL/upper/limit_switch_mount_x3.stl	—
upper_skirt_corner	upper	3	print	Upper skirt corner	content/STL/skirts/upper_skirt_corner_x3.stl	Skirt trim, not the structural frame corner.
left_side_skirt	upper	3	print	Left side skirt	content/STL/skirts/left_side_skirt_x6.stl	—
right_side_skirt	upper	3	print	Right side skirt	content/STL/skirts/right_side_skirt_x5.stl	—
middle_skirt	upper	3	print	Middle skirt	content/STL/skirts/middle_skirt_x6.stl	Shared print set: three upper, two lower, one spare.
top_fixing_plate	upper	1	hardware	Top electronics fixing plate	content/STL/upper/top_fixing_plate.dxf	Original DXF V1.0. Preview assumes 3 mm thickness; verify thickness, material, and fit before cutting.
base_plate_connector	upper	1	print	Base plate connector	content/STL/upper/base_plate_connector_x1.stl	—
short_isolation_column	upper	8	print	Short isolation column	content/STL/upper/short_isolation_column_x8.stl	—
long_isolation_column	upper	2	print	Long isolation column	content/STL/upper/long_isolation_column_x2.stl	—
fan_adapter	upper	As needed	print	Fan adapter	content/STL/upper/fan_adapter.stl	Preinstalled on the original kit’s CPAP fan; print as a replacement.
silencer	silencer	1	print	Silencer	content/STL/silencer/silencer_x1.stl	—
muffler	silencer	1	print	Muffler	content/STL/silencer/muffler_x1.stl	—
extruder_body	effector	1	print	Extruder body	content/STL/effector/extruder_body_x1.stl	—
extruder_idler	effector	1	print	Extruder idler	content/STL/effector/extruder_idler_x1.stl	—
cpap_pipe_mount	effector	1	print	CPAP pipe mount	content/STL/effector/cpap_pipe_mount_x1.stl	—
air_duct_guide	effector	1	print	Air duct guide	content/STL/effector/air_duct_guide_x1.stl	—
duct_connector	effector	1	print	Duct connector	content/STL/effector/duct_connector_x1.stl	—
air_duct_fixing_column	effector	2	print	Air duct fixing column	content/STL/effector/air_duct_fixing_column_x2.stl	—
air_blocking_ring	effector	1	print	Air-blocking ring	content/STL/effector/air_blocking_ring_x1.stl	—
air_duct	effector	1	print	Air duct	content/STL/effector/air_duct_x1.stl	—
decorative_front	effector	1	print	Decorative front	content/STL/effector/decorative_front_x1.stl	—
logo	effector	1	print	Logo	content/STL/effector/%5Ba%5D_logo_x1.stl	—
wire_threader_tool	effector	1	print	Wire threader tool	content/STL/effector/wire_threader_tool_x1.stl	—
pipe_clip	effector	4	print	Pipe clip	content/STL/effector/pipe_clip_x4.stl	Guide lists four; its note says three or four are sufficient.
connecting_rod_trim	effector	12	print	Connecting rod trim	content/STL/effector/%5Ba%5D_connecting_rod_trim_x12.stl	Optional; 12 for a full set, or fewer as accents.
heated_bed_mount	heated-bed	3	print	Heated bed mount	content/STL/heated-bed/heated_bed_mount_x3.stl	—
threaded_steel_ball_m4	heated-bed	3	hardware	M4 threaded steel ball	guide	Original guide specifies M4. Estimated ball diameter: 10 mm. Verify before ordering.
heated_bed_baffle	heated-bed	2	print	Heated bed baffle	content/STL/heated-bed/heated_bed_baffle_x2.stl	—
rear_heated_bed_baffle	heated-bed	1	print	Rear heated bed baffle	content/STL/heated-bed/rear_heated_bed_baffle_x1.stl	—
heated_bed_plate	heated-bed	1	hardware	Aluminum bed plate, Ø309 × 6 mm	content/STL/heated-bed/heated_bed_plate.dxf	Three Ø3 mm through-holes on a Ø299.51 mm bolt circle. 6 mm thickness per shop listing. Drawing based on the preview; verify hot clearance and hole fit before cutting.
pei_build_sheet	heated-bed	1	hardware	PEI-coated print sheet	guide	Preview uses a Ø309 mm round body with a pull tab and two small holes, based on a V400 reference photo. Verify the tab, holes, and thickness.
profile_cable_clip_2020	line-connection	As needed	print	2020 profile cable clip	content/STL/line-connection/profile_cable_clip_2020.stl	Qty and length depend on cable routing.
profile_cable_clip_3030	line-connection	As needed	print	3030 profile cable clip	content/STL/line-connection/profile_cable_clip_3030.stl	Qty and length depend on cable routing.
usb_c_clip	line-connection	As needed	print	USB-C clip	content/STL/line-connection/usb_c_clip.stl	No fixed quantity given.
upper_and_lower_edges	flange	6	print	Upper and lower edges	content/STL/flange/upper_and_lower_edges_x6.stl	—
intermediate_flange	flange	6	print	Intermediate flange	content/STL/flange/%5Ba%5D_intermediate_flange_x6.stl	—
fan_bracket	finishing	1	print	Fan bracket	content/STL/finishing/fan_bracket_x1.stl	—
cover_plate_connector	finishing	1	print	Cover plate connector	content/STL/finishing/cover_plate_connector_x1.stl	—
cover_plate	finishing	3	print	Cover plate	content/STL/finishing/cover_plate_x3.stl	—
filament_holder	finishing	1	print	Filament holder	content/STL/finishing/filament_holder_x1.stl	—
```

See [[3d-preview|3D Preview]] for the frame model or [[Print Files]] for the printed corner references.
