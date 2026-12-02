import { ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Shape, Vector3 } from './frame-three.mjs';

// Estimated diameter; the guide specifies the M4 screw but not the ball size.
const ballDiameter = 10;
export const bedPlateDimensions = { diameter: 309, thickness: 6, holeDiameter: 3 };
const ballSeat = 6.4 - 1;

export function bedHoleCenter(beam, beamWidth) {
    return beam.localToWorld(new Vector3(-beamWidth / 4, 0, 0));
}

function bedPlateGeometry(centers) {
    const { diameter: bedDiameter, thickness: plateThickness, holeDiameter } = bedPlateDimensions;
    const outline = new Shape().absarc(0, 0, bedDiameter / 2, 0, 2 * Math.PI);
    for (const { x, z } of centers) {
        outline.holes.push(new Shape().absarc(x, -z, holeDiameter / 2, 0, 2 * Math.PI));
    }
    return new ExtrudeGeometry(outline, { depth: plateThickness, bevelEnabled: false, curveSegments: 64 })
        .rotateX(-Math.PI / 2).translate(0, -plateThickness / 2, 0);
}
function peiSheetGeometry(thickness, frontBeam) {
    const radius = bedPlateDimensions.diameter / 2;
    // shortcut: tab and hole dimensions are estimated from the V400 photo; replace with measurements if available.
    const shoulderAngle = Math.asin(90 / radius);
    const outline = new Shape().absarc(0, 0, radius,
        Math.PI / 2 + shoulderAngle, 5 * Math.PI / 2 - shoulderAngle);
    outline.lineTo(63, 168).lineTo(-63, 168).closePath();
    for (const x of [-59, 59]) {
        outline.holes.push(new Shape().absarc(x, 163, 1.5, 0, 2 * Math.PI));
    }
    return new ExtrudeGeometry(outline, { depth: thickness, bevelEnabled: false, curveSegments: 64 })
        .rotateX(-Math.PI / 2).rotateY(frontBeam.rotation.y - Math.PI / 2).translate(0, -thickness / 2, 0);
}

function ballGeometry() {
    const radius = ballDiameter / 2;
    const flat = radius * Math.sin(Math.PI / 3);
    const profile = [{ x: 0, y: 3 }, { x: 1.65, y: 3 }, { x: 1.65, y: 0 }];
    for (let i = 0; i <= 30; i++) {
        const angle = -Math.PI / 3 + i * Math.PI / 36;
        profile.push({ x: radius * Math.cos(angle), y: flat + radius * Math.sin(angle) });
    }
    profile.at(-1).x = 0;
    return new LatheGeometry(profile, 40);
}

export function buildHeatedBed(beams, geometry, mountMaterial, beamHeight, beamWidth) {
    const { bedMount: mountGeometry, bedBaffle, rearBedBaffle } = geometry;
    const assembly = new Group();
    assembly.name = 'heated-bed';
    const ball = mountGeometry && ballGeometry();
    const steel = ball && new MeshStandardMaterial({ color: 0xc3cbd3, metalness: 0.6, roughness: 0.24 });
    const surfaces = [];
    if (mountGeometry) {
        const centers = beams.map(beam => bedHoleCenter(beam, beamWidth));
        for (const [i, beam] of beams.entries()) {
            const mount = new Mesh(mountGeometry, mountMaterial);
            mount.name = `Heated bed mount ${i + 1}`;
            mount.rotation.set(-Math.PI / 2, beam.rotation.y - Math.PI / 2, 0, 'YXZ');
            // Center the STL's line of holes (Y = 10) on the inner slot of the flat beam.
            mount.position.copy(centers[i]);
            mount.position.y += beamHeight / 2;
            mount.translateX(-53);
            mount.translateY(-10);
            assembly.add(mount);

            const support = new Mesh(ball, steel);
            support.name = `M4 support ball ${i + 1} (${ballDiameter} mm)`;
            support.position.copy(mount.localToWorld(new Vector3(53, 10, ballSeat)));
            assembly.add(support);
        }

        ball.computeBoundingBox();
        let bedHeight = centers[0].y + beamHeight / 2 + ballSeat + ball.boundingBox.max.y;
        const { diameter: bedDiameter, thickness: plateThickness } = bedPlateDimensions;
        const sheetThickness = 0.5;
        for (const [name, mesh, thickness, color, metalness] of [
            [`Aluminum bed plate (${bedDiameter} × ${plateThickness} mm)`, bedPlateGeometry(centers), plateThickness, 0xc4c9cf, 0.55],
            ['PEI-coated print sheet (preview model)', peiSheetGeometry(sheetThickness, beams[0]), sheetThickness, 0xba9756, 0.3],
        ]) {
            const disc = new Mesh(mesh, new MeshStandardMaterial({ color, metalness, roughness: 0.45 }));
            disc.name = name;
            disc.position.y = bedHeight + thickness / 2;
            bedHeight += thickness;
            assembly.add(disc);
            surfaces.push(disc);
        }
    }
    for (const [i, beam] of beams.entries()) {
        // The rear wedge lies between sides 2 and 3, opposite the touchscreen.
        const rear = i === 1;
        const mesh = rear ? rearBedBaffle : bedBaffle;
        if (!mesh) continue;
        const baffle = new Mesh(mesh, mountMaterial);
        baffle.name = rear ? 'Rear heated bed baffle' : `Heated bed baffle ${i === 0 ? 1 : 2}`;
        baffle.rotation.set(-Math.PI / 2, beam.rotation.y - Math.PI / 2, 0, 'YXZ');
        baffle.position.y = beam.position.y + beamHeight / 2;
        // Both STLs share the same 155 mm inner arc centered at (0, 31.1426).
        baffle.translateY(-31.1426);
        assembly.add(baffle);
    }
    return {
        assembly,
        dispose() {
            ball?.dispose();
            steel?.dispose();
            for (const surface of surfaces) {
                surface.geometry.dispose();
                surface.material.dispose();
            }
        },
    };
}
