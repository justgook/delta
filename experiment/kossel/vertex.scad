include <configuration.scad>;

$fn = 24;
roundness = 6;

module extrusion_cutout(h, extra, size = extrusion, guide_angles = [0, 90, 180, 270], guide_width = 2.5, guide_radius = 0) {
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

module vertex(height, idler_offset, idler_space) {
  upright_size = 30;
  upright_opening = upright_size + 2 * extra_radius;
  collar_wall = 5;
  upright_y = -collar_wall; // Move the socket forward so its rear wall ends at the shoulders.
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
  union() {
    // Pads to improve print bed adhesion for slim ends.
    translate([-37.5, 52.2, -height / 2]) cylinder(r=8, h=0.5);
    translate([37.5, 52.2, -height / 2]) cylinder(r=8, h=0.5);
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
      difference() {
        // Round the corners by the upright without changing the existing rear edge.
        linear_extrude(height=height + 1, center=true) union() {
          offset(r=2) offset(delta=-2)
            shaft_pocket_profile(upright_opening, 2 * blend_x, collar_wall, upright_y);
          intersection() {
            shaft_pocket_profile(upright_opening, 2 * blend_x, collar_wall, upright_y);
            translate([0, 76]) square([120, 100], center=true); // Y >= 26
          }
        }
        // Idler support cones.
        translate([0, 26 + idler_offset - 30, 0]) rotate([-90, 0, 0])
            cylinder(r1=30, r2=2, h=30 - idler_space / 2);
        translate([0, 26 + idler_offset + 30, 0]) rotate([90, 0, 0])
            cylinder(r1=30, r2=2, h=30 - idler_space / 2);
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
      // Keep only the left and right guide ribs in the upright opening.
      translate([0, upright_y, 0])
        extrusion_cutout(height + 10, 2 * extra_radius, upright_size,
                         guide_angles=[0, 180], guide_width=7, guide_radius=0.75);
      for (z = mounting_rows) {
        translate([0, nose_tip_y + front_wall_depth / 2, z - height / 2])
          rotate([90, 0, 0]) cylinder(d=front_screw_diameter, h=front_wall_depth + 2, center=true);
        translate([0, nose_tip_y - 1, z - height / 2])
          rotate([-90, 0, 0]) cylinder(d=front_head_diameter, h=front_head_depth + 1, $fn=48);
      }

      for (a = [-1, 1]) {
        rotate([0, 0, wing_angle * a]) translate([-a * side_mount_face, 0, 0]) {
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

vertex_height = 40;
translate([0, 0, vertex_height / 2]) vertex(vertex_height, idler_offset=0, idler_space=10);
