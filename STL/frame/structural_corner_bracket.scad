// Raven Delta fit prototype, in millimetres. Z=0 is the print bed;
// +Y points toward the center of the printer. Not a validated structural part.
// Layout reference: Johann C. Rocholl's Mini Kossel frame_motor.scad and vertex.scad.
// Geometry redrawn for a flush 3030 tower and two 2040 beams in the same 40 mm band.

upright_width = 30;
beam_width = 20;
corner_height = 40;
fit_per_side = 0.25;
wing_thickness = 6;
wing_start = 10;
wing_end = 82;
beam_start = 38; // provisional assembly setback from the tower axis
beam_bolt_offset = 45; // along each beam from tower axis
beam_slot_pitch = 20;
frame_bolt_diameter = 4.4;
tower_head_recess_diameter = 8;
tower_grip = 5; // plastic under the head; verify screw length and washer fit

// This offset is a fit-study value, not a measured Venture Delta belt datum.
motor_face_offset = 63;
motor_plate_width = 48;
motor_plate_thickness = 6;
motor_bolt_pitch = 31;
motor_bolt_diameter = 3.4;
motor_opening = 24;

$fn = 64;
eps = 0.02;
socket_width = upright_width + 2 * fit_per_side;
socket_od = upright_width + 20;
wing_face = beam_width / 2 + fit_per_side;
nose_radius = 39;
nose_center_y = 12;
nose_tip_y = nose_center_y - nose_radius;
pocket_start = 41;
pocket_radius = 3;

module bore_y(y, depth, d) {
    translate([0, y, 0]) rotate([-90, 0, 0]) cylinder(d=d, h=depth);
}

// In wing coordinates +Y follows the beam and +X points into the triangle.
module at_wings() {
    rotate([0, 0, 30]) children();
    mirror([1, 0, 0]) rotate([0, 0, 30]) children();
}

// Half-width between the angled faces at height y in the plan view.
function web_half_width(y, face) = (y*sin(30) - face) / cos(30);

module trapezoid(y0, x0, y1, x1) {
    polygon([[-x0,y0], [x0,y0], [x1,y1], [-x1,y1]]);
}

module curved_nose() {
    hull() {
        circle(d=socket_od);
        translate([0, 26]) circle(d=26); // blend the collar shoulders into the wings
        intersection() {
            translate([0, nose_center_y]) circle(r=nose_radius);
            translate([-nose_radius, nose_tip_y-eps]) square([2*nose_radius, -nose_tip_y]);
        }
    }
}

module corner_plan() {
    web_end = motor_face_offset + motor_plate_thickness;
    web_start = max(socket_width/2, (wing_face+1)/sin(30));
    inner_face = wing_face + wing_thickness;
    difference() {
        union() {
            curved_nose();
            at_wings()
                translate([wing_face, wing_start]) square([wing_thickness, wing_end-wing_start]);
            trapezoid(web_start, web_half_width(web_start, wing_face),
                      web_end, web_half_width(web_end, wing_face));
            translate([-motor_plate_width/2, motor_face_offset])
                square([motor_plate_width, motor_plate_thickness]);
        }
        // Rounded triangular cavity, bounded by the wings and the motor bridge.
        offset(r=pocket_radius) offset(delta=-pocket_radius)
            trapezoid(pocket_start, web_half_width(pocket_start, inner_face),
                      motor_face_offset, web_half_width(motor_face_offset, inner_face));
        at_wings()
            translate([-wing_face, beam_start]) square([2*wing_face, wing_end]);
    }
}

assert(socket_od / 2 > sqrt(2) * socket_width / 2 + 2, "Socket wall too thin at square corners");
assert(corner_height >= motor_bolt_pitch + motor_bolt_diameter + 4, "Not enough edge clearance for the NEMA 17 holes");

difference() {
    linear_extrude(height=corner_height) corner_plan();
    translate([-socket_width/2, -socket_width/2, -eps])
        cube([socket_width, socket_width, corner_height+2*eps]);
    // M4 access from outside the tower into the outward-facing 3030 slot.
    translate([0, 0, corner_height/2]) {
        bore_y(nose_tip_y-eps, -nose_tip_y - socket_width/2 + 2*eps, frame_bolt_diameter);
        bore_y(nose_tip_y-eps, -nose_tip_y - socket_width/2 - tower_grip + eps,
               tower_head_recess_diameter);
    }
    // Two holes per 2040 end, matching the pitch of its two inward-facing slots.
    at_wings()
        for (z = [corner_height/2-beam_slot_pitch/2, corner_height/2+beam_slot_pitch/2])
            translate([wing_face-eps, beam_bolt_offset, z])
                rotate([0, 90, 0]) cylinder(d=frame_bolt_diameter, h=wing_thickness+4);
    // Motor sits on the inner side of the plate; shaft points out toward the tower.
    translate([0, 0, corner_height/2])
        bore_y(motor_face_offset-eps, motor_plate_thickness+2*eps, motor_opening);
    for (x = [-motor_bolt_pitch/2, motor_bolt_pitch/2])
        for (z = [corner_height/2-motor_bolt_pitch/2, corner_height/2+motor_bolt_pitch/2])
            translate([x, 0, z])
                bore_y(motor_face_offset-12, motor_plate_thickness+12+eps, motor_bolt_diameter);
}
