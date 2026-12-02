import { CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, Vector3, mergeGeometries } from './frame-three.mjs';

import { buildFinishing } from './finishing.mjs';
import { buildFlanges } from './flange.mjs';
import { buildHeatedBed } from './heated-bed.mjs';
import { addLowerElectronics } from './lower-electronics.mjs';
import { addSkirtTrim } from './skirt-trim.mjs';
import { buildTransmission } from './transmission.mjs';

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
    beamWidth,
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

// Match the motor face, shim and shaft in frame_motor.scad. The pulley is only a silhouette.
const motorFace = 44 + 1.6;
const motorWidth = 42.2;

function motorWithPulley() {
    const half = motorWidth / 2;
    const edge = half - 4;
    const outline = new Shape([
        [-edge, -half], [edge, -half], [half, -edge], [half, edge],
        [edge, half], [-edge, half], [-half, edge], [-half, -edge],
    ].map(([x, y]) => ({ x, y })));
    const body = new ExtrudeGeometry(outline, { depth: 47, bevelEnabled: false }).rotateX(-Math.PI / 2);
    function cylinder(radius, length, y) {
        const indexed = new CylinderGeometry(radius, radius, length, 24);
        const mesh = indexed.toNonIndexed().translate(0, y, 0);
        indexed.dispose();
        return mesh;
    }
    const pieces = [
        body,
        cylinder(2.5, 35, -17.5),
        cylinder(9.5, 2, -22.1),
        cylinder(6.4, 9, -16.6),
        cylinder(9.5, 2, -11.1),
    ];
    const geometry = mergeGeometries(pieces, true);
    for (const piece of pieces) piece.dispose();
    return geometry;
}

export function buildFrame(cornerGeometry, footGeometry, trimGeometry = {}, plateGeometry) {
    const { uprightLength, towerPitch } = frameLayout;
    cornerGeometry?.computeBoundingBox();
    const frame = new Group();
    frame.name = 'frame';
    const groups = [
        { id: 'uprights', label: '3030 uprights' },
        { id: 'lower-ring', label: 'Lower 2040 ring' },
        { id: 'upper-ring', label: 'Upper 2040 ring' },
        ...(cornerGeometry ? [{ id: 'corners', label: 'Motor corners' }, { id: 'motors', label: 'Motors and pulleys' }] : []),
    ].map(spec => {
        const object = new Group();
        object.name = spec.id;
        frame.add(object);
        return { ...spec, object };
    });
    const [uprights, lower, upper, corners, motors] = groups;
    const cornerRings = corners ? [new Group(), new Group()] : [];
    const motorRings = motors ? [new Group(), new Group()] : [];
    corners?.object.add(...cornerRings);
    motors?.object.add(...motorRings);
    const motorGeometry = motors && motorWithPulley();
    const motorMaterial = motors && new MeshStandardMaterial({ color: 0x303540, metalness: 0.35, roughness: 0.55 });
    const shaftMaterial = motors && new MeshStandardMaterial({ color: 0x9ca5ae, metalness: 0.55, roughness: 0.42 });
    const accentMaterial = new MeshStandardMaterial({ color: 0xed1c24, roughness: 0.66 });
    const lowerAssembly = new Group();
    lowerAssembly.name = 'lower';
    const upperAssembly = new Group();
    upperAssembly.name = 'upper';
    const trimMaterial = new MeshStandardMaterial({ color: 0x4c454e, roughness: 0.8 });
    const feet = [];
    const upperCorners = [];
    const limitMounts = [];
    // The STL's M5 bore is centered at (73.665, 40.216); its beam seating ledge is at Z = 66.019.
    const footSeat = 66.019;
    footGeometry?.computeBoundingBox();
    const footMount = beamInset - beamHeight / 2;
    const skirtBottom = footMount - footSeat + (footGeometry?.boundingBox.min.z ?? 0.019);
    const floor = footGeometry || plateGeometry ? skirtBottom : 0;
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
        for (const [assembly, geometry, parts, label, mount] of [
            [lowerAssembly, footGeometry, feet, 'Lower skirt foot', footMount],
            [upperAssembly, trimGeometry.upperCorner, upperCorners, 'Upper skirt corner', uprightLength - footMount],
        ]) {
            if (!geometry) continue;
            const skirt = new Mesh(geometry, trimMaterial);
            skirt.name = `${label} ${i + 1}`;
            skirt.rotation.set(-Math.PI / 2, radialYaw, Math.PI, 'YXZ');
            if (assembly === upperAssembly) skirt.rotateY(Math.PI);
            skirt.position.copy(tower).setY(mount);
            skirt.position.sub(new Vector3(73.665, 40.216, footSeat).applyQuaternion(skirt.quaternion));
            assembly.add(skirt);
            parts.push(skirt);
        }

        if (trimGeometry.limitMount) {
            const mount = new Mesh(trimGeometry.limitMount, trimMaterial);
            mount.name = `Limit switch mount ${i + 1}`;
            mount.rotation.set(Math.PI, radialYaw, 0, 'YXZ');
            // Match the STL's inward edge (local Z = 53.5) to the top plate's 160 mm apothem.
            mount.position.copy(tower).setY(uprightLength - beamInset - beamHeight / 2);
            mount.translateZ(radius - 160 - 53.5);
            mount.translateX(-(154.874 + 26.991) / 2);
            mount.translateY(-6);
            upperAssembly.add(mount);
            limitMounts.push(mount);
        }

        for (const [level, ring] of cornerRings.entries()) {
            const corner = new Mesh(cornerGeometry, accentMaterial);
            corner.name = `Tower ${i + 1} ${level === 0 ? 'lower' : 'upper'} motor corner`;
            const printBottom = cornerGeometry.boundingBox.min.z;
            corner.position.set(tower.x, level === 0 ? -printBottom : uprightLength + printBottom, tower.z);
            corner.rotation.order = 'YXZ';
            corner.rotation.set(-Math.PI / 2, radialYaw, 0); // SCAD +Z up, +Y toward frame center
            if (level === 1) corner.rotateY(Math.PI); // Flip top/bottom without turning the motor outward.
            corner.translateY(socketOffset);
            ring.add(corner);

            const motor = new Mesh(motorGeometry, [motorMaterial, shaftMaterial, shaftMaterial, shaftMaterial, shaftMaterial]);
            motor.name = `Tower ${i + 1} ${level === 0 ? 'lower' : 'upper'} NEMA 17 and pulley`;
            const axisZ = printBottom + motorWidth / 2;
            motor.position.copy(corner.localToWorld(new Vector3(0, motorFace, axisZ)));
            motor.quaternion.copy(corner.quaternion);
            motorRings[level].add(motor);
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
    const trim = addSkirtTrim([
        { assembly: lowerAssembly, beams: lower.parts },
        { assembly: upperAssembly, beams: upper.parts },
    ], trimGeometry, trimMaterial, beamHeight);
    const plateMaterial = (plateGeometry || trimGeometry.topPlate) && new MeshStandardMaterial({ color: 0x4c5562, metalness: 0.35, roughness: 0.7 });
    const plate = plateGeometry && new Mesh(plateGeometry, plateMaterial);
    if (plate) {
        plate.name = 'Bottom electronics fixing plate';
        // Keep the long DXF edge at the screen, but flip the plate over to match the hole pattern.
        plate.rotation.set(-Math.PI / 2, lower.parts[0].rotation.y + Math.PI / 2, 0, 'YXZ');
        plate.rotateY(Math.PI);
        plateGeometry.computeBoundingBox();
        plate.position.y = skirtBottom + 4 + plateGeometry.boundingBox.min.z;
        lowerAssembly.add(plate);
    }
    const topPlate = trimGeometry.topPlate && new Mesh(trimGeometry.topPlate, plateMaterial);
    const baseConnector = topPlate && trimGeometry.baseConnector && new Mesh(trimGeometry.baseConnector, trimMaterial);
    if (topPlate) {
        topPlate.name = 'Top electronics fixing plate';
        // Turn one rail side counterclockwise as seen from above (every other hex edge has rail holes).
        topPlate.rotation.set(-Math.PI / 2, upper.parts[0].rotation.y + Math.PI / 2 + 2 * Math.PI / 3, 0, 'YXZ');
        topPlate.geometry.computeBoundingBox();
        topPlate.position.y = upper.parts[0].position.y - beamHeight / 2 - topPlate.geometry.boundingBox.max.z;
        upperAssembly.add(topPlate);
    }
    if (baseConnector) {
        baseConnector.name = 'Base plate connector';
        // The three holes repeat every 120°. Use the pose that points local +Y (the raised clip) to the rear.
        baseConnector.rotation.set(-Math.PI / 2, upper.parts[0].rotation.y + Math.PI / 2, 0, 'YXZ');
        baseConnector.position.copy(topPlate.localToWorld(new Vector3(0, 0, topPlate.geometry.boundingBox.max.z)));
        baseConnector.translateX(-40);
        baseConnector.translateY(-40);
        upperAssembly.add(baseConnector);
    }
    const electronics = plate && addLowerElectronics(plate, lowerAssembly);
    const frontBeam = upper.parts[0];
    const lidBase = frontBeam.position.y + beamHeight / 2 + 66 - 4; // Flush with the upper skirts.
    const flange = buildFlanges(uprights.parts, trimGeometry, trimMaterial, accentMaterial, cornerHeight);
    const finishing = buildFinishing(trimGeometry, trimMaterial, frontBeam, topPlate, lidBase);
    const transmission = buildTransmission(uprights.parts, uprightLength - cornerHeight, trimGeometry.railStop, accentMaterial);
    const heatedBed = buildHeatedBed(lower.parts, trimGeometry, trimMaterial, beamHeight, beamWidth);
    const offsets = [[lower.object, -1], [upper.object, 1], [lowerAssembly, -1], [upperAssembly, 1],
        [finishing, 1], [heatedBed.assembly, -1]];
    for (const rings of [cornerRings, motorRings]) {
        for (const [level, ring] of rings.entries()) offsets.push([ring, level === 0 ? -1 : 1]);
    }
    return {
        frame,
        groups,
        lowerAssembly,
        upperAssembly,
        finishing,
        flange,
        heatedBed: heatedBed.assembly,
        transmission: transmission.assembly,
        feet,
        lowerParts: [...feet, ...trim.parts.lower, ...(plate ? [plate, ...electronics.parts] : [])],
        upperParts: [...upperCorners, ...trim.parts.upper, ...limitMounts, ...(topPlate ? [topPlate] : []), ...(baseConnector ? [baseConnector] : [])],
        floor,
        separateRings: distance => { for (const [object, sign] of offsets) object.position.y = sign * distance; },
        dispose: () => {
            post.dispose();
            beam.dispose();
            material.dispose();
            cornerGeometry?.dispose();
            accentMaterial.dispose();
            motorGeometry?.dispose();
            motorMaterial?.dispose();
            shaftMaterial?.dispose();
            footGeometry?.dispose();
            trim.dispose();
            heatedBed.dispose();
            transmission.dispose();
            trimMaterial.dispose();
            plateGeometry?.dispose();
            plateMaterial?.dispose();
            electronics?.dispose();
        },
    };
}
