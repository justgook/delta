import { ExtrudeGeometry, Mesh, MeshStandardMaterial, Shape } from './frame-three.mjs';

export const skirtTrimFiles = {
    upperCorner: 'skirts/upper_skirt_corner_x3.stl',
    left: 'skirts/left_side_skirt_x6.stl',
    right: 'skirts/right_side_skirt_x5.stl',
    switchSkirt: 'skirts/lower_right_skirt_with_switch_x1.stl',
    middle: 'skirts/middle_skirt_x6.stl',
    bracket: 'lower/screen_mounting_bracket_x1.stl',
    bezel: 'lower/screen_front_bezel_x1.stl',
};

export function addSkirtTrim(rings, geometry, material, beamHeight) {
    const { left, right, switchSkirt, middle, bracket, bezel } = geometry;
    // Normalize the print poses to +Y up, +Z outward, X along the beam.
    left?.rotateX(-Math.PI / 2);
    for (const [mesh, turn] of [[left, 1], [right, -1], [switchSkirt, 1], [middle, -1]]) {
        mesh?.rotateY(turn * 2 * Math.PI / 3);
        mesh?.computeBoundingBox();
    }
    // Turn the bracket around the vertical axis so the four screen bores face outward.
    const screenTilt = Math.PI / 6;
    bracket?.rotateZ(screenTilt).rotateX(Math.PI).rotateY(Math.PI / 2);
    bezel?.rotateY(Math.PI).translate(71.5, -41, 0);

    const parts = { lower: [], upper: [] };
    let screen;
    const sides = rings.flatMap(({ assembly, beams }) => beams.map((beam, side) => ({ assembly, beam, side })));
    for (const { assembly, beam, side } of sides) {
        const upper = assembly.name === 'upper';
        const flip = upper ? -1 : 1;
        const front = !upper && side === 0;
        const mount = beam.position.y - flip * beamHeight / 2;
        const yaw = beam.rotation.y + Math.PI / 2;
        function place(mesh, name, x, y, z, surface = material, tilt = 0) {
            if (!mesh) return;
            const solid = new Mesh(mesh, surface);
            solid.name = name;
            solid.rotation.y = yaw;
            solid.translateX(x);
            solid.translateY(mount + y);
            solid.translateZ(z);
            solid.position.x += beam.position.x;
            solid.position.z += beam.position.z;
            solid.rotateX(tilt);
            if (upper) solid.rotateZ(Math.PI);
            assembly.add(solid);
            parts[assembly.name].push(solid);
            return solid;
        }
        // Center the straight skirt edges, not the interlocking honeycomb tongues.
        const sideCenter = (front ? 135 : 125) / 2 + 50;
        const switchSide = !upper && side === 2;
        for (const [mesh, name, x, center, top] of [
            [left, 'Left side skirt', -sideCenter, -59.164, 159.8],
            [switchSide ? switchSkirt : right, switchSide ? 'Right side skirt with switch cutout' : 'Right side skirt',
                sideCenter, switchSide ? 25.948 : -79.359, 66],
            [front ? null : middle, 'Middle skirt', 0, -81.679, 66],
        ]) {
            if (mesh) place(mesh, `${name} · ${assembly.name} side ${side + 1}`,
                flip * (x - center), -flip * top, 20.3 - mesh.boundingBox.max.z);
        }
        if (front) {
            const flangeHeight = 15.144;
            const flangeOutset = 28.613; // Puts the rail screws on the outer underside slot.
            place(bracket, 'Screen mounting bracket', 62.5, flangeHeight, flangeOutset);
            // STL bore seats: X = 9.016, Y = 18.913 / 80.914, Z = 6.508 / 118.492.
            const boreX = 9.016;
            const boreMidY = (18.913 + 80.914) / 2;
            const sin = Math.sin(screenTilt);
            const cos = Math.cos(screenTilt);
            const screenY = flangeHeight - (boreX * sin + boreMidY * cos);
            const screenZ = flangeOutset - (boreX * cos - boreMidY * sin);
            place(bezel, 'Screen front bezel', 0, screenY + 6 * sin, screenZ + 6 * cos, material, -screenTilt);
            if (bezel) {
                const panel = new Shape().moveTo(-63, -38).lineTo(63, -38).lineTo(63, 38).lineTo(-63, 38).closePath();
                const display = new ExtrudeGeometry(panel, { depth: 4, bevelEnabled: false });
                const glass = new MeshStandardMaterial({ color: 0x263244, roughness: 0.32 });
                screen = place(display, 'Touchscreen (preview model)', 0, screenY, screenZ, glass, -screenTilt);
            }
        }
    }
    return {
        parts,
        dispose() {
            for (const mesh of Object.values(geometry)) mesh?.dispose();
            screen?.geometry.dispose();
            screen?.material.dispose();
        },
    };
}
