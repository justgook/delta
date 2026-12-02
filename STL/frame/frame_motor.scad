// Standalone modified Mini Kossel motor corner, based on Johann C. Rocholl's Kossel.
// Upstream: https://github.com/jcrocholl/kossel — see frame_motor.LICENSE.txt for GPLv3 terms.

$fn = 24;

// Configuration
// Increase this if your slicer or printer make holes too tight.
extra_radius = 0.1;

// Major diameter of metric 3mm thread.
m3_major = 2.85;
m3_radius = m3_major/2 + extra_radius;
m3_wide_radius = m3_major/2 + extra_radius + 0.2;

// NEMA17 stepper motors.
motor_body_size = 42.2;
motor_shaft_diameter = 5;
motor_shaft_length = 35; // From the motor mounting face to the shaft tip.
motor_offset = 44;
motor_length = 47;
motor_shim_thickness = 1.6; // Physical shim required with the modeled 35 mm shaft; preview only.

// Upright socket and its motor-facing wall.
upright_size = 30;
upright_opening = upright_size + 2 * extra_radius;
collar_wall = 5;
upright_y = -collar_wall;
upright_motor_face = upright_y + upright_opening / 2;
bearing_wall_face = upright_motor_face + collar_wall;

// F695-2RS: 5 mm bore, 13 mm body, 15 mm flange, 4 mm total width.
bearing_bore = 5;
bearing_od = 13;
bearing_flange_od = 15;
bearing_width = 4;
bearing_flange_width = 1;
bearing_diametral_clearance = 0.2; // Tune on a small fit print before forcing a bearing in.
bearing_face_recess = 0.2;
bearing_shaft_relief_diameter = 8; // Radial clearance for the inner ring and shaft tip.

// Frame vertex
leg_spread = 5; // Total extra width across the two 2040 legs; 0 restores the original.
roundness = 6;

module extrusion_cutout(h, extra, size, guide_angles = [0, 90, 180, 270], guide_width = 2.5, guide_radius = 0) {
  difference() {
    cube([size + extra, size + extra, h], center=true);
    for (a = guide_angles)
      rotate([0, 0, a]) {
        translate([size / 2, 0, 0]) {
          if (guide_radius > 0)
            linear_extrude(height=h + 1, center=true)
              offset(r=guide_radius)
                square([6 - 2 * guide_radius, guide_width - 2 * guide_radius], center=true);
          else
            cube([6, guide_width, h + 1], center=true);
        }
      }
  }
}

module screw_socket() {
  cylinder(r=m3_wide_radius, h=20, center=true);
  translate([0, 0, 3.8]) cylinder(r=3.5, h=5);
}

module upright_collar_profile(opening, width, wall, center_y) {
  translate([0, center_y])
    offset(r=wall) square([width - 2 * wall, opening], center=true);
}

module upright_collar(height, opening, width, wall, center_y) {
  linear_extrude(height=height, center=true)
    upright_collar_profile(opening, width, wall, center_y);
}

module shaft_pocket_profile(opening, collar_width, collar_wall, upright_y) {
  difference() {
    offset(r=roundness)
      intersection() {
        translate([0, 58]) rotate(-90) circle(r=55, $fn=3);
        translate([0, 26]) square([100, 16], center=true);
      }
    // Keep the pocket from opening the back of the upright socket.
    upright_collar_profile(opening, collar_width, collar_wall, upright_y);
  }
}

// Translate each half without scaling it, then fill the gap with the center slice.
module spread_legs(width) {
  assert(width >= 0, "Leg spread cannot be negative.");
  clip_extent = 200; // Larger than the bracket shell in all axes.
  if (width == 0) {
    children();
  } else {
    for (side = [-1, 1])
      translate([side * width / 2, 0, 0]) intersection() {
        children();
        translate([side * clip_extent / 2, 0, 0])
          cube([clip_extent, 2 * clip_extent, 2 * clip_extent], center=true);
      }
    rotate([0, 90, 0])
      linear_extrude(height=width, center=true)
        projection(cut=true) rotate([0, -90, 0]) children();
  }
}

module vertex(height) {
  front_screw_diameter = 4.4; // M4 upright screws into T-nuts.
  front_head_diameter = 7.5; // Clearance for a 7 mm socket head.
  front_head_depth = 4.5; // Recesses a 4 mm head below the curved nose.
  side_extrusion = 20;
  wing_angle = 30;
  side_mount_face = 8.5; // Offset from the origin to each wing face in beam-local X.
  // Keep the beam-end shoulders fixed; the shifted collar's rear wall meets this line.
  blend_y = upright_opening / 2;
  blend_x = (side_mount_face + blend_y * sin(wing_angle)) / cos(wing_angle);
  side_beam_start = blend_x * sin(wing_angle) + blend_y * cos(wing_angle);
  shoulder_length = 5; // Straight run along the outside face, ahead of the beam end.
  nose_extra = 5; // Extra material at the tip of the oval.
  nose_radius_y = upright_opening / 2 + collar_wall + nose_extra;
  // Size the oval so its tangent planes match the outside faces of the beams.
  nose_support = side_mount_face + side_extrusion + upright_y * sin(wing_angle);
  nose_radius_x = sqrt(pow(nose_support, 2) - pow(nose_radius_y * sin(wing_angle), 2)) / cos(wing_angle);
  front_wall_depth = collar_wall + nose_extra;
  nose_tip_y = upright_y - nose_radius_y;
  side_screw_positions = [side_beam_start + 6, 67];
  side_beam_preview_length = 200;
  // One row per stacked side beam (10 and 30 mm from the bottom at 40 mm).
  mounting_rows = [side_extrusion / 2 : side_extrusion : height - side_extrusion / 2];
  module original_shell() {
    difference() {
      union() {
        // Hull the front half of the oval into the existing beam shoulders.
        hull() {
          upright_collar(height, upright_opening, 2 * blend_x, collar_wall, upright_y);
          translate([0, upright_y, 0]) linear_extrude(height=height, center=true)
            intersection() {
              scale([nose_radius_x, nose_radius_y]) circle(r=1, $fn=144);
              translate([0, -nose_radius_y / 2]) square([2 * nose_radius_x, nose_radius_y], center=true);
            }
          for (a = [-1, 1])
            rotate([0, 0, wing_angle * a])
              translate([-a * (side_mount_face + side_extrusion / 2), side_beam_start - shoulder_length / 2, 0])
                cube([side_extrusion, shoulder_length, height], center=true);
        }
        translate([0, 38, 0]) intersection() {
            rotate([0, 0, -90]) cylinder(r=55, h=height, center=true, $fn=3);
            translate([0, 10, 0]) cube([100, 100, 2 * height], center=true);
            translate([0, -10, 0]) rotate([0, 0, 30]) cylinder(r=55, h=height + 1, center=true, $fn=6);
          }
      }
      // Round the corners by the upright without changing the existing rear edge.
      linear_extrude(height=height + 1, center=true) union() {
        offset(r=2) offset(delta=-2)
          shaft_pocket_profile(upright_opening, 2 * blend_x, collar_wall, upright_y);
        intersection() {
          shaft_pocket_profile(upright_opening, 2 * blend_x, collar_wall, upright_y);
          translate([0, 76]) square([120, 100], center=true); // Y >= 26
        }
      }
      translate([0, 58, 0]) minkowski() {
          intersection() {
            rotate([0, 0, -90])
              cylinder(r=55, h=height, center=true, $fn=3);
            translate([0, 7, 0])
              cube([100, 30, 2 * height], center=true);
          }
          cylinder(r=roundness, h=1, center=true);
        }
    }
  }

  union() {
    // Pads to improve print bed adhesion for slim ends.
    for (side = [-1, 1])
      translate([side * (37.5 + leg_spread / 2), 52.2, -height / 2]) cylinder(r=8, h=0.5);
    difference() {
      spread_legs(leg_spread) original_shell();
      // Keep the 3030 socket and its fasteners centered and at their original size.
      // Only the left and right guide ribs are used in the opening.
      translate([0, upright_y, 0])
        extrusion_cutout(height + 10, 2 * extra_radius, upright_size,
                         guide_angles=[0, 180], guide_width=7, guide_radius=0.75);
      for (z = mounting_rows) {
        translate([0, nose_tip_y + front_wall_depth / 2, z - height / 2])
          rotate([90, 0, 0]) cylinder(d=front_screw_diameter, h=front_wall_depth + 2, center=true);
        translate([0, nose_tip_y - 1, z - height / 2])
          rotate([-90, 0, 0]) cylinder(d=front_head_diameter, h=front_head_depth + 1, $fn=48);
      }

      // Beam previews and screw patterns move rigidly with their respective legs.
      for (a = [-1, 1]) {
        translate([-a * leg_spread / 2, 0, 0]) rotate([0, 0, wing_angle * a])
          translate([-a * side_mount_face, 0, 0]) {
            for (z = mounting_rows)
              %translate([-a * side_extrusion / 2, side_beam_start + side_beam_preview_length / 2, z - height / 2])
                rotate([90, 0, 0]) extrusion_cutout(side_beam_preview_length, 0, side_extrusion);
            for (z = mounting_rows, y = side_screw_positions)
              translate([0, y, z - height / 2]) rotate([0, a * 90, 0]) screw_socket();
          }
      }
    }
  }
}

// Preview motor
module nema17(shaft_length = motor_shaft_length) {
  // NEMA 17 stepper motor.
  difference() {
    union() {
      translate([0, 0, -motor_length/2]) intersection() {
        cube([motor_body_size, motor_body_size, motor_length], center=true);
        cylinder(r=25.1, h=motor_length+1, center=true, $fn=60);
      }
      cylinder(r=11, h=4, center=true, $fn=32);
      // Shaft length is measured from the motor mounting face (Z=0).
      cylinder(d=motor_shaft_diameter, h=shaft_length, $fn=24);
    }
    for (a = [0:90:359]) {
      rotate([0, 0, a]) translate([15.5, 15.5, 0])
        cylinder(r=m3_radius, h=10, center=true, $fn=12);
    }
  }
}

// Cut the bearing seat from the motor side, coaxial with the shaft.
module bearing_seat() {
  flange_depth = bearing_face_recess + bearing_flange_width;
  body_depth = bearing_face_recess + bearing_width;
  overlap = 0.02;
  translate([0, bearing_wall_face, 0]) rotate([90, 0, 0]) {
    translate([0, 0, -overlap])
      cylinder(d=bearing_flange_od + bearing_diametral_clearance, h=flange_depth + overlap, $fn=64);
    translate([0, 0, flange_depth - overlap])
      cylinder(d=bearing_od + bearing_diametral_clearance, h=body_depth - flange_depth + overlap, $fn=64);
    translate([0, 0, body_depth - overlap])
      cylinder(d=bearing_shaft_relief_diameter, h=collar_wall - body_depth + 2 * overlap, $fn=64);
  }
}

module bearing_preview() {
  translate([0, bearing_wall_face - bearing_face_recess, 0]) rotate([90, 0, 0])
    difference() {
      union() {
        cylinder(d=bearing_od, h=bearing_width, $fn=64);
        cylinder(d=bearing_flange_od, h=bearing_flange_width, $fn=64);
      }
      translate([0, 0, -0.02]) cylinder(d=bearing_bore, h=bearing_width + 0.04, $fn=64);
    }
}

// Package-style up arrows on the motor mounting face, just outside the motor body.
module motor_orientation_marks(motor_axis_z) {
  depth = 0.8;
  overlap = 0.05;
  arrow_x = motor_body_size / 2 + 2.7;
  arrow_z = motor_axis_z + 11; // Tips align with the upper motor screws.
  for (side = [-1, 1])
    translate([side * arrow_x, motor_offset + overlap, arrow_z])
      rotate([90, 0, 0])
        linear_extrude(height=depth + overlap)
          polygon([[-0.9, -4.5], [0.9, -4.5], [0.9, 0.8], [2.4, 0.8],
                   [0, 4.5], [-2.4, 0.8], [-0.9, 0.8]]);
}

// Motor corner
module frame_motor(height = 40) {
  motor_axis_z = (motor_body_size - height) / 2; // Motor and bracket bottom faces share a plane.
  shaft_tip = motor_offset + motor_shim_thickness - motor_shaft_length;
  bearing_back = bearing_wall_face - bearing_face_recess - bearing_width;
  assert(shaft_tip > upright_motor_face && shaft_tip <= bearing_back,
         "Adjust motor shim thickness so the shaft passes through the bearing without touching the 3030 upright.");
  difference() {
    vertex(height);
    translate([0, 0, motor_axis_z]) bearing_seat();
    motor_orientation_marks(motor_axis_z);

    translate([0, motor_offset, motor_axis_z]) {
      // Motor shaft/pulley cutout.
      rotate([90, 0, 0]) cylinder(r=12, h=20, center=true, $fn=60);
      // NEMA 17 stepper motor mounting screws.
      for (x = [-1, 1]) for (z = [-1, 1]) {
        scale([x, 1, z]) translate([15.5, -5, 15.5]) {
          rotate([90, 0, 0]) cylinder(r=1.65, h=20, center=true, $fn=12);
        }
      }
    }

  }
  %translate([0, motor_offset + motor_shim_thickness, motor_axis_z]) rotate([90, 0, 0]) nema17();
  %translate([0, 0, motor_axis_z]) bearing_preview();
}

translate([0, 0, 22.5]) frame_motor();
