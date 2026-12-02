// Preview only: the drawing supplies the outline and holes, not the thickness.
linear_extrude(height = 3)
    translate([113.531, 164.368])
        import("../STL/lower/bottom_fixing_plate.dxf", $fn = 72);
