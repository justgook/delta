import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, Vector3 } from './frame-three.mjs';

// Preview coordinates in mm (+Y up). Uprights sit flush with both 40 mm
// corners, which are the same height as the installed 2040 crossbeams.
const bracketGap = 750; // Venture Delta guide: clear distance between corners
const ringHeight = 40;
export const frameLayout = {
    uprightLength: bracketGap + 2 * ringHeight,
    ringHeight,
    towerPitch: 440, // provisional center-to-center spacing along a side
    beamSetback: 38,  // provisional prototype interface, matching beam_start in the corner SCAD
    ringInset: ringHeight / 2,
};

// Simplified exterior T-slots, not a vendor cross-section. Extrusion runs along +Z.
function profileGeometry(width, height, length, faceSlots, slotWidth) {
    const shape = new Shape();
    const faces = [
        [width, height, 0, 1, -1, 0],
        [height, width, -1, 0, 0, -1],
        [width, height, 0, -1, 1, 0],
        [height, width, 1, 0, 0, 1],
    ];
    for (const [i, [span, depth, nx, ny, tx, ty]] of faces.entries()) {
        const point = (u, recess = 0) => [tx * u + nx * (depth / 2 - recess), ty * u + ny * (depth / 2 - recess)];
        const inset = 0.9;
        const start = point(-span / 2 + inset);
        if (i === 0) shape.moveTo(...start);
        else shape.lineTo(...start);
        for (const slot of faceSlots[i]) {
            const lip = slotWidth / 2;
            const cavity = lip + 1.5;
            for (const [u, recess] of [[-lip, 0], [-lip, 1.5], [-cavity, 1.5], [-cavity, 4],
                [cavity, 4], [cavity, 1.5], [lip, 1.5], [lip, 0]]) {
                shape.lineTo(...point(slot + u, recess));
            }
        }
        shape.lineTo(...point(span / 2 - inset));
    }
    shape.closePath();
    return new ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }).translate(0, 0, -length / 2);
}

export function buildFrame(cornerGeometry) {
    const { uprightLength, ringHeight, towerPitch, beamSetback, ringInset } = frameLayout;
    const frame = new Group();
    frame.name = 'frame';
    const groups = [
        { id: 'uprights', label: '3030 uprights' },
        { id: 'lower-ring', label: 'Lower 2040 ring' },
        { id: 'upper-ring', label: 'Upper 2040 ring' },
        ...(cornerGeometry ? [{ id: 'corners', label: 'Prototype corners' }] : []),
    ].map(spec => {
        const object = new Group();
        object.name = spec.id;
        frame.add(object);
        return { ...spec, object };
    });
    const [uprights, lower, upper, corners] = groups;
    const cornerRings = cornerGeometry ? [new Group(), new Group()] : [];
    if (corners) corners.object.add(...cornerRings);
    const cornerMaterial = cornerGeometry && new MeshStandardMaterial({ color: 0xcc5239, roughness: 0.66 });
    const material = new MeshStandardMaterial({ color: 0x747b89, metalness: 0.28, roughness: 0.48 });
    const post = profileGeometry(30, 30, uprightLength, [[0], [0], [0], [0]], 8);
    const beam = profileGeometry(ringHeight, 20, towerPitch - 2 * beamSetback, [[-10, 10], [0], [], [0]], 6);
    const radius = towerPitch / Math.sqrt(3);
    const towers = [0, 1, 2].map(i => {
        const angle = Math.PI / 2 + i * 2 * Math.PI / 3;
        return new Vector3(radius * Math.cos(angle), 0, radius * Math.sin(angle));
    });

    for (const [i, tower] of towers.entries()) {
        const upright = new Mesh(post, material);
        upright.name = `Tower ${i + 1}`;
        upright.position.set(tower.x, uprightLength / 2, tower.z);
        upright.rotation.order = 'YXZ';
        const radialYaw = Math.atan2(tower.x, tower.z);
        upright.rotation.set(-Math.PI / 2, radialYaw, 0);
        uprights.object.add(upright);

        for (const [level, ring] of cornerRings.entries()) {
            const corner = new Mesh(cornerGeometry, cornerMaterial);
            corner.name = `Tower ${i + 1} ${level === 0 ? 'lower' : 'upper'} prototype corner`;
            corner.position.set(tower.x, level === 0 ? 0 : uprightLength - ringHeight, tower.z);
            corner.rotation.order = 'YXZ';
            corner.rotation.set(-Math.PI / 2, radialYaw, 0); // SCAD +Z up, +Y toward frame center
            ring.add(corner);
        }

        const next = towers[(i + 1) % towers.length];
        const center = tower.clone().lerp(next, 0.5);
        const direction = next.clone().sub(tower);
        for (const [ring, height] of [[lower, ringInset], [upper, uprightLength - ringInset]]) {
            const crossbeam = new Mesh(beam, material);
            crossbeam.name = `Crossbeam ${i + 1}`;
            crossbeam.position.set(center.x, height, center.z);
            crossbeam.rotation.y = Math.atan2(direction.x, direction.z);
            // Stand the 40 mm face upright, with the smooth local -Y face outward.
            crossbeam.rotateZ(Math.PI / 2);
            ring.object.add(crossbeam);
        }
    }
    for (const group of groups) {
        group.count = 0;
        group.object.traverse(object => { if (object.isMesh) group.count += 1; });
    }
    const offsets = [[lower.object, -1], [upper.object, 1]];
    for (const [level, ring] of cornerRings.entries()) offsets.push([ring, level === 0 ? -1 : 1]);
    return {
        frame,
        groups,
        separateRings: distance => { for (const [object, sign] of offsets) object.position.y = sign * distance; },
        dispose: () => {
            post.dispose();
            beam.dispose();
            material.dispose();
            cornerGeometry?.dispose();
            cornerMaterial?.dispose();
        },
    };
}
