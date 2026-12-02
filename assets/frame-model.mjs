import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, Vector3 } from './frame-three.mjs';

// Preview coordinates in mm (+Y up). Uprights sit flush with the outer corner faces.
const bracketGap = 750; // Venture Delta guide: clear distance between corners
const cornerHeight = 40;
const socketOffset = 5; // frame_motor.scad: the socket center is at local Y = -5 mm
const beamLength = 400;
const beamWidth = 40;
const beamHeight = 20;
const beamInset = cornerHeight - beamHeight / 2;
// frame_motor.scad wing shoulder, measured from the upright axis along and across the beam.
const wingSetback = 27.923582;
const wingOutset = 8.165064;
export const frameLayout = {
    uprightLength: bracketGap + 2 * cornerHeight,
    towerPitch: beamLength + 2 * wingSetback,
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

export function buildFrame(cornerGeometry, footGeometry) {
    const { uprightLength, towerPitch } = frameLayout;
    cornerGeometry?.computeBoundingBox();
    const frame = new Group();
    frame.name = 'frame';
    const groups = [
        { id: 'uprights', label: '3030 uprights' },
        { id: 'lower-ring', label: 'Lower 2040 ring' },
        { id: 'upper-ring', label: 'Upper 2040 ring' },
        ...(cornerGeometry ? [{ id: 'corners', label: 'Motor corners' }] : []),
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
    const lowerAssembly = new Group();
    lowerAssembly.name = 'lower';
    const footMaterial = footGeometry && new MeshStandardMaterial({ color: 0x4c454e, roughness: 0.8 });
    const feet = [];
    // The STL's M5 bore is centered at (73.665, 40.216); its beam seating ledge is at Z = 66.019.
    const footSeat = 66.019;
    footGeometry?.computeBoundingBox();
    const footMount = beamInset - beamHeight / 2;
    const floor = footGeometry ? footMount - footSeat + footGeometry.boundingBox.min.z : 0;
    const material = new MeshStandardMaterial({ color: 0x747b89, metalness: 0.28, roughness: 0.48 });
    const post = profileGeometry(30, 30, uprightLength, [[0], [0], [0], [0]], 8);
    const beam = profileGeometry(beamWidth, beamHeight, beamLength, [[-10, 10], [0], [-10, 10], [0]], 6);
    const radius = towerPitch / Math.sqrt(3);
    const towers = [0, 1, 2].map(i => {
        const angle = Math.PI / 2 + i * 2 * Math.PI / 3;
        return new Vector3(radius * Math.cos(angle), 0, radius * Math.sin(angle));
    });

    for (const [i, tower] of towers.entries()) {
        const upright = new Mesh(post, material);
        upright.name = `3030 upright ${i + 1}`;
        upright.position.set(tower.x, uprightLength / 2, tower.z);
        upright.rotation.order = 'YXZ';
        const radialYaw = Math.atan2(tower.x, tower.z);
        upright.rotation.set(-Math.PI / 2, radialYaw, 0);
        uprights.object.add(upright);
        if (footGeometry) {
            const foot = new Mesh(footGeometry, footMaterial);
            foot.name = `Lower skirt foot ${i + 1}`;
            foot.rotation.set(-Math.PI / 2, radialYaw, Math.PI, 'YXZ');
            foot.position.copy(tower).setY(footMount);
            foot.position.sub(new Vector3(73.665, 40.216, footSeat).applyQuaternion(foot.quaternion));
            lowerAssembly.add(foot);
            feet.push(foot);
        }

        for (const [level, ring] of cornerRings.entries()) {
            const corner = new Mesh(cornerGeometry, cornerMaterial);
            corner.name = `Tower ${i + 1} ${level === 0 ? 'lower' : 'upper'} motor corner`;
            const printBottom = cornerGeometry.boundingBox.min.z;
            corner.position.set(tower.x, level === 0 ? -printBottom : uprightLength + printBottom, tower.z);
            corner.rotation.order = 'YXZ';
            corner.rotation.set(-Math.PI / 2, radialYaw, 0); // SCAD +Z up, +Y toward frame center
            if (level === 1) corner.rotateY(Math.PI); // Flip top/bottom without turning the motor outward.
            corner.translateY(socketOffset);
            ring.add(corner);
        }

        const next = towers[(i + 1) % towers.length];
        const center = tower.clone().lerp(next, 0.5);
        center.setLength(center.length() + wingOutset + beamWidth / 2);
        const direction = next.clone().sub(tower);
        for (const [ring, height] of [[lower, beamInset], [upper, uprightLength - beamInset]]) {
            const crossbeam = new Mesh(beam, material);
            crossbeam.name = `${ring === lower ? 'Lower' : 'Upper'} 2040 crossbeam ${i + 1}`;
            crossbeam.position.set(center.x, height, center.z);
            crossbeam.rotation.y = Math.atan2(direction.x, direction.z);
            ring.object.add(crossbeam);
        }
    }
    for (const group of groups) {
        group.parts = [];
        group.object.traverse(object => { if (object.isMesh) group.parts.push(object); });
    }
    const offsets = [[lower.object, -1], [upper.object, 1], [lowerAssembly, -1]];
    for (const [level, ring] of cornerRings.entries()) offsets.push([ring, level === 0 ? -1 : 1]);
    return {
        frame,
        groups,
        lowerAssembly,
        feet,
        floor,
        separateRings: distance => { for (const [object, sign] of offsets) object.position.y = sign * distance; },
        dispose: () => {
            post.dispose();
            beam.dispose();
            material.dispose();
            cornerGeometry?.dispose();
            cornerMaterial?.dispose();
            footGeometry?.dispose();
            footMaterial?.dispose();
        },
    };
}
