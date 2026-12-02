import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildFrame, frameLayout } from '../assets/frame-model.mjs';
import { finishingFiles } from '../assets/finishing.mjs';
import { flangeFiles } from '../assets/flange.mjs';
import { pickVisiblePart } from '../assets/frame-preview.mjs';
import { skirtTrimFiles } from '../assets/skirt-trim.mjs';
import { OrthographicCamera, STLLoader, Vector3 } from '../assets/frame-three.mjs';

function size(geometry) {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    return [max.x - min.x, max.y - min.y, max.z - min.z];
}

function verticalRange(mesh) {
    const positions = mesh.geometry.getAttribute('position');
    const point = mesh.position.clone();
    const heights = Array.from({ length: positions.count }, (_, i) =>
        mesh.localToWorld(point.fromBufferAttribute(positions, i)).y);
    return [Math.min(...heights), Math.max(...heights)];
}

test('frame has three uprights and two flat 2040 rings', () => {
    const { frame, groups, dispose } = buildFrame();
    try {
        const [uprights, lower, upper] = groups.map(layer => layer.object);
        assert.equal(frame.name, 'frame');
        assert.deepEqual(frame.children.map(group => [group.name, group.children.length]), [
            ['uprights', 3], ['lower-ring', 3], ['upper-ring', 3],
        ]);
        const { towerPitch } = frameLayout;
        assert.deepEqual(size(uprights.children[0].geometry), [30, 30, 830]);
        assert.deepEqual(size(lower.children[0].geometry), [40, 20, 400]);
        for (let i = 0; i < 3; i++) {
            const tower = uprights.children[i].position;
            const next = uprights.children[(i + 1) % 3].position;
            assert.ok(Math.abs(tower.distanceTo(next) - towerPitch) < 1e-9);
            assert.deepEqual(verticalRange(lower.children[i]), [20, 40]);
            assert.deepEqual(verticalRange(upper.children[i]), [790, 810]);
        }
    } finally {
        dispose();
    }
});

test('upper motor corners are flipped and both sets align with the uprights and rings', () => {
    const file = readFileSync(new URL('../STL/frame/frame_motor_x6.stl', import.meta.url));
    const geometry = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { groups, separateRings, dispose } = buildFrame(geometry);
    try {
        assert.equal(size(geometry)[2], 40);
        const [uprights, lower, upper, corners, motors] = groups;
        assert.equal(corners.parts.length, 6);
        assert.equal(motors.parts.length, 6);
        assert.equal(new Set(groups.flatMap(group => group.parts.map(part => part.name))).size, 21);
        for (const [level, ring] of corners.object.children.entries()) {
            for (const [i, corner] of ring.children.entries()) {
                const tower = uprights.object.children[i].position;
                const end = level === 0 ? 0 : 830;
                const socket = corner.localToWorld(tower.clone().set(0, -5, geometry.boundingBox.min.z));
                assert.ok(socket.distanceTo(tower.clone().setY(end)) < 1e-9,
                    'the print bottom faces out and the socket is centered on the upright');
                const cornerFace = verticalRange(corner)[1 - level];
                const beams = (level === 0 ? lower : upper).object.children;
                const beamFace = verticalRange(beams[i])[1 - level];
                assert.ok(Math.abs(cornerFace - beamFace) < 1e-9, 'beam and corner faces are flush');
                for (const [side, beam] of [[-1, beams[i]], [1, beams[(i + 2) % 3]]]) {
                    const shoulder = socket.clone().set(side * (level === 0 ? 1 : -1) * 21.032944, 15.1, 42.5);
                    beam.worldToLocal(corner.localToWorld(shoulder));
                    assert.ok(shoulder.distanceTo(tower.clone().set(-20, level === 0 ? 10 : -10, side * 200)) < 1e-5,
                        'beam end and inner face meet the wing shoulder');
                }
                const inward = corner.localToWorld(tower.clone().set(0, 1, 0)).sub(corner.position);
                assert.ok(Math.abs(inward.y) < 1e-9);
                assert.ok(inward.dot(tower) < 0, 'motor plate points into the triangle');
                const motor = motors.object.children[level].children[i];
                const centerZ = geometry.boundingBox.min.z + 42.2 / 2;
                const motorFace = corner.localToWorld(new Vector3(0, 45.6, centerZ));
                const shaftTip = corner.localToWorld(new Vector3(0, 10.6, centerZ));
                assert.ok(motor.position.distanceTo(motorFace) < 1e-8, 'motor is centered at the shimmed mounting face');
                assert.ok(motor.localToWorld(new Vector3(0, -35, 0)).distanceTo(shaftTip) < 1e-8, 'shaft reaches the bearing');
                assert.deepEqual(motor.geometry.groups.map(group => group.materialIndex), [0, 1, 2, 3, 4]);
            }
        }
        separateRings(60);
        assert.equal(lower.object.position.y, -60);
        assert.equal(upper.object.position.y, 60);
        assert.deepEqual(corners.object.children.map(ring => ring.position.y), [-60, 60]);
        assert.deepEqual(motors.object.children.map(ring => ring.position.y), [-60, 60]);
    } finally {
        dispose();
    }
});

test('three upright skirt feet sit beneath the lower beams and follow the lower ring', () => {
    const file = readFileSync(new URL('../STL/skirts/lower_skirt_foot_x3.stl', import.meta.url));
    const geometry = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { groups, lowerAssembly, feet, floor, separateRings, dispose } = buildFrame(undefined, geometry);
    try {
        assert.equal(lowerAssembly.name, 'lower');
        assert.equal(feet.length, 3);
        for (const [i, foot] of feet.entries()) {
            const tower = groups[0].parts[i].position;
            const beamBottom = verticalRange(groups[1].parts[i])[0];
            const seat = foot.localToWorld(tower.clone().set(73.665, 40.216, 66.019));
            assert.ok(seat.distanceTo(tower.clone().setY(beamBottom)) < 1e-8);
            const [bottom, top] = verticalRange(foot);
            assert.ok(Math.abs(bottom - floor) < 1e-8);
            assert.ok(Math.abs(top - 40) < 1e-3);
            const outward = foot.localToWorld(tower.clone().set(73.665, 85, 66.019)).sub(seat);
            assert.ok(outward.dot(tower) > 0);
        }
        separateRings(60);
        assert.equal(lowerAssembly.position.y, groups[1].object.position.y);
    } finally {
        dispose();
    }
});

test('lower trim takes the display and switch, and upper trim mirrors the full skirt', () => {
    const geometry = Object.fromEntries(Object.entries(skirtTrimFiles).map(([id, path]) => {
        const file = readFileSync(new URL(`../STL/${path}`, import.meta.url));
        return [id, new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))];
    }));
    const { groups, lowerParts, upperParts, lowerAssembly, upperAssembly, separateRings, dispose } = buildFrame(undefined, undefined, geometry);
    try {
        assert.equal(lowerParts.length, 11);
        assert.equal(lowerParts.filter(part => part.name.startsWith('Left side skirt')).length, 3);
        assert.equal(lowerParts.filter(part => part.name.startsWith('Middle skirt')).length, 2);
        assert.equal(lowerParts.filter(part => part.name.includes('switch cutout')).length, 1);
        assert.equal(upperAssembly.name, 'upper');
        assert.equal(upperParts.length, 12);
        for (const prefix of ['Upper skirt corner', 'Left side skirt', 'Right side skirt', 'Middle skirt']) {
            assert.equal(upperParts.filter(part => part.name.startsWith(prefix)).length, 3);
        }
        const beamTop = verticalRange(groups[2].parts[0])[1];
        for (const corner of upperParts.slice(0, 3)) {
            assert.ok(Math.abs(corner.localToWorld(new Vector3(73.665, 40.216, 66.019)).y - beamTop) < 1e-8);
            assert.ok(Math.abs(verticalRange(corner)[1] - (beamTop + 66)) < 1e-3);
        }
        for (const panel of upperParts.slice(3)) {
            const [bottom, top] = verticalRange(panel);
            assert.ok(Math.abs(bottom - (beamTop - 0.8)) < 0.01);
            assert.ok(Math.abs(top - (beamTop + 66)) < 0.01);
        }
        const front = groups[1].parts[0];
        const bracket = lowerParts.find(part => part.name === 'Screen mounting bracket');
        const bezel = lowerParts.find(part => part.name === 'Screen front bezel');
        const display = lowerParts.find(part => part.name.startsWith('Touchscreen'));
        const axis = front.position.clone().setY(0).normalize();
        const normal = new Vector3(0, 0, 1).applyQuaternion(display.quaternion);
        assert.ok(Math.abs(normal.y - 0.5) < 1e-8 && normal.dot(axis) > 0, 'display faces up and out at 30°');
        assert.ok(normal.distanceTo(new Vector3(0, 0, 1).applyQuaternion(bezel.quaternion)) < 1e-8);
        assert.ok(bezel.position.clone().sub(display.position).distanceTo(normal.clone().multiplyScalar(6)) < 1e-8);
        for (const [rawY, displayY] of [[18.913, 31.0005], [80.914, -31.0005]]) {
            for (const rawZ of [6.508, 118.492]) {
                // Compare both mounting rows and columns against the reference STL bore seats.
                const bore = new Vector3(9.016, rawY, rawZ)
                    .applyAxisAngle(new Vector3(0, 0, 1), Math.PI / 6)
                    .applyAxisAngle(new Vector3(1, 0, 0), Math.PI)
                    .applyAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
                const screen = display.localToWorld(new Vector3(62.5 - rawZ, displayY, 0));
                assert.ok(screen.distanceTo(bracket.localToWorld(bore)) < 1e-8, 'display seats on each bracket bore');
            }
        }
        separateRings(35);
        assert.equal(lowerAssembly.position.y, groups[1].object.position.y);
        assert.equal(upperAssembly.position.y, groups[2].object.position.y);
    } finally {
        dispose();
    }
});

test('each limit switch mount meets the top plate and keeps its holes over the inner slots', () => {
    const file = readFileSync(new URL('../STL/upper/limit_switch_mount_x3.stl', import.meta.url));
    const limitMount = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { groups, upperAssembly, upperParts, separateRings, dispose } = buildFrame(undefined, undefined, { limitMount });
    try {
        assert.equal(upperParts.length, 3);
        const beams = groups[2].parts;
        for (const [i, mount] of upperParts.entries()) {
            const radial = groups[0].parts[i].position.clone().setY(0).normalize();
            const edge = mount.localToWorld(new Vector3(90.9325, 6, 53.5));
            assert.ok(Math.abs(edge.dot(radial) - 160) < 1e-8, 'mount closes the gap to the DXF edge');
            for (const [rail, x] of [[beams[i], 26.991], [beams[(i + 2) % 3], 154.874]]) {
                const hole = rail.worldToLocal(mount.localToWorld(new Vector3(x, 6, 26.75)));
                assert.ok(Math.abs(hole.x + 10) < 1.1 && Math.abs(hole.y + 10) < 1e-8);
                assert.ok(Math.abs(hole.z) < 200, 'hole falls within the length of the rail');
            }
            const [bottom, top] = verticalRange(mount);
            assert.ok(Math.abs(top - 790) < 1e-8 && Math.abs(bottom - 773) < 1e-8);
        }
        separateRings(35);
        assert.equal(upperAssembly.position.y, beams[0].parent.position.y);
    } finally {
        dispose();
    }
});

test('the 3 mm DXF plate seats face-down in the lower skirt with its front holes open', () => {
    const file = readFileSync(new URL('../assets/bottom-fixing-plate.stl', import.meta.url));
    const geometry = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { groups, lowerParts, lowerAssembly, floor, separateRings, dispose } = buildFrame(undefined, undefined, {}, geometry);
    try {
        const [plate] = lowerParts;
        const [, main, optional, relay] = lowerParts;
        assert.equal(plate.name, 'Bottom electronics fixing plate');
        assert.ok(optional.name.includes('optional'));
        for (const [part, x, y] of [[main, -100.275, -2.6405], [optional, 69.468, -31], [relay, -37.262, -57.499]]) {
            const base = part.localToWorld(new Vector3(0, -size(part.geometry)[1] / 2, 0));
            assert.ok(base.distanceTo(plate.localToWorld(new Vector3(x, y, 0))) < 1e-8, 'placeholder sits on its DXF mounting pattern');
        }
        assert.ok(Math.abs(main.rotation.y - relay.rotation.y) < 1e-5);
        assert.ok(Math.abs(size(geometry)[2] - 3) < 1e-8);
        assert.ok(Math.abs(verticalRange(plate)[1] - (floor + 4)) < 1e-8);
        const front = groups[1].parts[0];
        const hole = plate.localToWorld(new Vector3(-12.5, -164, 0));
        assert.ok(hole.dot(front.position.clone().setY(0).normalize()) > 160, 'long edge faces the touchscreen');
        assert.ok(Math.abs(front.worldToLocal(hole.clone()).z + 12.5) < 1e-8, 'DXF holes are mirrored left to right');
        const camera = new OrthographicCamera(-10, 10, 10, -10, 1, 500);
        camera.up.set(0, 0, -1);
        camera.position.copy(hole).setY(100);
        camera.lookAt(hole);
        camera.updateMatrixWorld();
        assert.equal(pickVisiblePart([plate], camera, { x: 0, y: 0 }), null);
        assert.equal(pickVisiblePart([plate], camera, { x: 0.5, y: 0 }), plate);
        separateRings(35);
        assert.equal(lowerAssembly.position.y, front.parent.position.y);
    } finally {
        dispose();
    }
});

test('the hexagonal top plate seats beneath the rails and its six fixing holes line up with the inner slots', () => {
    const file = readFileSync(new URL('../assets/top-fixing-plate.stl', import.meta.url));
    const topPlate = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { groups, upperAssembly, upperParts, separateRings, dispose } = buildFrame(undefined, undefined, { topPlate });
    try {
        const [plate] = upperParts;
        assert.equal(plate.name, 'Top electronics fixing plate');
        assert.deepEqual(verticalRange(plate).map(Math.round), [787, 790]);
        const beams = groups[2].parts;
        for (const [x, y] of [[-106.810, 115], [-152.998, 35]]) {
            const hole = beams[0].worldToLocal(plate.localToWorld(new Vector3(x, y, 3)));
            assert.ok(Math.abs(hole.x + 10) < 0.3 && Math.abs(hole.z) < 200, 'the original left-side holes face the front');
        }
        for (const [x, y] of [[-46.188, -150], [46.188, -150], [106.810, 115], [152.998, 35], [-106.810, 115], [-152.998, 35]]) {
            const hole = plate.localToWorld(new Vector3(x, y, 3));
            assert.ok(beams.some(beam => {
                const local = beam.worldToLocal(hole.clone());
                return Math.abs(local.x + 10) < 0.3 && Math.abs(local.y + 10) < 1e-8 && Math.abs(local.z) < 200;
            }));
        }
        separateRings(35);
        assert.equal(upperAssembly.position.y, beams[0].parent.position.y);
    } finally {
        dispose();
    }
});

test('the base plate connector seats on all three holes with the raised clip facing rearward', () => {
    function load(path) {
        const file = readFileSync(new URL(path, import.meta.url));
        return new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    }
    const topPlate = load('../assets/top-fixing-plate.stl');
    const baseConnector = load('../STL/upper/base_plate_connector_x1.stl');
    const { groups, upperParts, dispose } = buildFrame(undefined, undefined, { topPlate, baseConnector });
    try {
        const [plate, connector] = upperParts;
        assert.equal(connector.name, 'Base plate connector');
        const center = connector.localToWorld(new Vector3(40, 40, 0));
        assert.ok(center.distanceTo(plate.localToWorld(new Vector3(0, 0, 3))) < 1e-8);
        const clip = connector.localToWorld(new Vector3(40, 65, 36.5)).sub(center);
        const front = groups[2].parts[0].position.clone().setY(0).normalize();
        assert.ok(Math.abs(clip.dot(front) + 25) < 1e-8 && clip.y > 0);
        const holes = [[0, 36], [-31.177, -18], [31.177, -18]];
        for (const [x, y] of holes) {
            const bore = connector.localToWorld(new Vector3(40 + x, 40 + y, 0));
            assert.ok(holes.some(([u, v]) => bore.distanceTo(plate.localToWorld(new Vector3(u, v, 3))) < 0.01));
        }
    } finally {
        dispose();
    }
});

test('the three covers share a center, and the fan bracket follows the motherboard hole pattern', () => {
    const files = { topPlate: '../assets/top-fixing-plate.stl', ...Object.fromEntries(
        Object.entries(finishingFiles).map(([id, path]) => [id, `../STL/${path}`]),
    ) };
    const geometry = Object.fromEntries(Object.entries(files).map(([id, path]) => {
        const file = readFileSync(new URL(path, import.meta.url));
        return [id, new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))];
    }));
    const { upperParts, upperAssembly, finishing, separateRings, dispose } = buildFrame(undefined, undefined, geometry);
    try {
        const [plate] = upperParts;
        const [a, b, c, connector, bracket] = finishing.children;
        assert.equal(finishing.children.length, 5);
        for (const cover of [a, b, c]) {
            assert.ok(cover.localToWorld(new Vector3(113.531, 168.5, 0)).distanceTo(new Vector3(0, 872, 0)) < 1e-8);
            assert.deepEqual(verticalRange(cover).map(Math.round), [872, 876]);
        }
        assert.ok(connector.localToWorld(new Vector3(20, 15, 6)).distanceTo(new Vector3(0, 872, 0)) < 1e-8);
        const boardHoles = [[-7.009, 72.0344], [-67.1725, 106.7699], [-78.146, -51.1785], [-138.3101, -16.4427]];
        for (const x of [6.5747, 148.8488]) {
            for (const y of [5.8025, 75.274]) {
                const foot = bracket.localToWorld(new Vector3(x, y, 0.0025));
                assert.ok(boardHoles.some(([x, y]) => foot.distanceTo(plate.localToWorld(new Vector3(x, y, 14.6))) < 0.01));
            }
        }
        separateRings(35);
        assert.equal(finishing.position.y, upperAssembly.position.y);
    } finally {
        dispose();
    }
});

test('each upright gets four flanges with matching tapers and a shared center seam', () => {
    const geometry = Object.fromEntries(Object.entries(flangeFiles).map(([id, path]) => {
        const file = readFileSync(new URL(`../STL/${path}`, import.meta.url));
        return [id, new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))];
    }));
    const { groups, flange, separateRings, dispose } = buildFrame(undefined, undefined, geometry);
    try {
        assert.equal(flange.children.length, 12);
        for (const [i, upright] of groups[0].parts.entries()) {
            const [lowerEdge, lowerMiddle, upperMiddle, upperEdge] = flange.children.slice(i * 4, i * 4 + 4);
            for (const [edge, middle] of [[lowerEdge, lowerMiddle], [upperEdge, upperMiddle]]) {
                const endTaper = edge.localToWorld(new Vector3(55.8964, 65.5786, 229.375));
                const midTaper = middle.localToWorld(new Vector3(55.8964, 56.1, 145.6267));
                assert.ok(endTaper.distanceTo(midTaper) < 0.01, 'tapers meet without an axial gap');
            }
            for (const middle of [lowerMiddle, upperMiddle]) {
                const seam = middle.localToWorld(new Vector3(55.8964, 56.1, 0));
                const outward = seam.clone().sub(upright.position);
                assert.equal(seam.y, upright.position.y);
                assert.ok(Math.abs(outward.length() - 46.1) < 1e-8 && outward.dot(upright.position) > 0);
            }
        }
        separateRings(35);
        assert.equal(flange.position.y, 0);
    } finally {
        dispose();
    }
});

test('the 309 mm bed stacks on the three 10 mm balls centered on the inner rail slots', () => {
    const file = readFileSync(new URL('../STL/heated-bed/heated_bed_mount_x3.stl', import.meta.url));
    const bedMount = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { groups, heatedBed, separateRings, dispose } = buildFrame(undefined, undefined, { bedMount });
    try {
        assert.equal(heatedBed.children.length, 8);
        const [plate, sheet] = heatedBed.children.slice(-2);
        assert.deepEqual(size(plate.geometry), [309, 6, 309]);
        assert.equal(verticalRange(plate)[1], verticalRange(sheet)[0]);
        const camera = new OrthographicCamera(-4, 4, 4, -4, 1, 200);
        camera.up.set(0, 0, -1);
        const front = groups[1].parts[0];
        const fromTab = (across, outward) =>
            new Vector3(outward, 0, across).applyAxisAngle(new Vector3(0, 1, 0), front.rotation.y);
        for (const [across, outward, expected] of [[0, 165, sheet], [-59, 163, null], [59, 163, null], [0, 170, null]]) {
            const point = fromTab(across, outward);
            camera.position.copy(point).setY(100);
            camera.lookAt(point);
            camera.updateMatrixWorld();
            assert.equal(pickVisiblePart([sheet], camera, { x: 0, y: 0 }), expected);
        }
        for (const [i, rail] of groups[1].parts.entries()) {
            const [mount, ball] = heatedBed.children.slice(i * 2, i * 2 + 2);
            for (const x of [4, 102]) {
                const hole = rail.worldToLocal(mount.localToWorld(new Vector3(x, 10, 0)));
                assert.ok(hole.distanceTo(new Vector3(-10, 10, x - 53)) < 1e-8);
            }
            const recessedSeat = mount.localToWorld(new Vector3(53, 10, 5.4));
            assert.ok(ball.position.distanceTo(recessedSeat) < 1e-8);
            const [width, , depth] = size(ball.geometry);
            assert.deepEqual([width, depth], [10, 10]);
            assert.ok(Math.abs(verticalRange(ball)[1] - verticalRange(plate)[0]) < 1e-8);
            camera.position.copy(ball.position).setY(100);
            camera.lookAt(ball.position);
            camera.updateMatrixWorld();
            assert.equal(pickVisiblePart([plate], camera, { x: 0.35, y: 0 }), null, '1.4 mm off center is open');
            assert.equal(pickVisiblePart([plate], camera, { x: 0.4, y: 0 }), plate, '1.6 mm off center hits the plate');
            assert.equal(pickVisiblePart([sheet], camera, { x: 0, y: 0 }), sheet, 'the PEI sheet does not copy the plate holes');
        }
        separateRings(35);
        assert.equal(heatedBed.position.y, groups[1].object.position.y);
    } finally {
        dispose();
    }
});

test('the three bed baffles form a 310 mm opening and fasten across the lower rails', () => {
    function load(name) {
        const file = readFileSync(new URL(`../STL/heated-bed/${name}`, import.meta.url));
        return new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    }
    const bedBaffle = load('heated_bed_baffle_x2.stl');
    const rearBedBaffle = load('rear_heated_bed_baffle_x1.stl');
    const { groups, heatedBed, dispose } = buildFrame(undefined, undefined, { bedBaffle, rearBedBaffle });
    try {
        const rails = groups[1].parts;
        assert.equal(heatedBed.children.length, 3);
        assert.equal(heatedBed.children[1].geometry, rearBedBaffle);
        for (const [i, baffle] of heatedBed.children.entries()) {
            for (const [rail, x, y] of [[rails[i], 106.1872, 180.9776], [rails[(i + 1) % 3], 182.8156, 48.2084]]) {
                const bolt = rail.worldToLocal(baffle.localToWorld(new Vector3(x, y, 0)));
                assert.ok(Math.abs(bolt.x + 10) < 0.1 && Math.abs(bolt.y - 10) < 1e-8 && Math.abs(bolt.z) < 200);
            }
            for (const [x, y] of [[150.1855, 69.4742], [131.0933, 113.8441], [89.6637, 157.576]]) {
                const edge = baffle.localToWorld(new Vector3(x, y, 0));
                assert.ok(Math.abs(Math.hypot(edge.x, edge.z) - 155) < 0.001);
            }
        }
    } finally {
        dispose();
    }
});

test('one vertical linear rail seats on each inward upright face', () => {
    const { groups, transmission, dispose } = buildFrame();
    try {
        assert.equal(transmission.children.length, 6);
        for (let i = 0; i < 3; i++) {
            const [rail, carriage] = transmission.children.slice(i * 2, i * 2 + 2);
            assert.ok(rail.worldToLocal(carriage.position.clone()).distanceTo(new Vector3(0, -120, 0)) < 1e-8);
            assert.deepEqual(size(carriage.geometry).map(n => Math.round(n * 10) / 10), [27, 45.4, 5]);
            assert.deepEqual(carriage.geometry.groups.map(group => group.materialIndex), [0, 1, 2, 3, 4]);
            const upright = groups[0].parts[i];
            assert.deepEqual(size(rail.geometry), [12, 550, 8]);
            const top = upright.worldToLocal(rail.localToWorld(new Vector3()));
            const bottom = upright.worldToLocal(rail.localToWorld(new Vector3(0, -550, 0)));
            assert.ok(top.distanceTo(new Vector3(0, 15, frameLayout.uprightLength / 2 - 40)) < 1e-8);
            assert.ok(bottom.distanceTo(top.clone().add(new Vector3(0, 0, -550))) < 1e-8);
        }
    } finally {
        dispose();
    }
});

test('each printed rail stop sits below its rail with the screw on the upright slot', () => {
    const file = readFileSync(new URL('../STL/transmission/%5Ba%5D_linear_rail_stop_x3.stl', import.meta.url));
    const railStop = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { transmission, dispose } = buildFrame(undefined, undefined, { railStop });
    try {
        assert.equal(transmission.children.length, 9);
        for (let i = 0; i < 9; i += 3) {
            const rail = transmission.children[i];
            const stop = transmission.children[i + 2];
            assert.equal(stop.geometry, railStop);
            const top = rail.worldToLocal(stop.localToWorld(new Vector3(0, 9.3, railStop.boundingBox.max.z)));
            assert.ok(top.distanceTo(new Vector3(0, -550, 0)) < 1e-8);
            const bore = rail.worldToLocal(stop.localToWorld(new Vector3(12.8, 9.3, 59.6)));
            assert.ok(Math.abs(bore.x) < 1e-8 && bore.y < top.y && Math.abs(bore.z - 12.8) < 1e-8);
        }
    } finally {
        dispose();
    }
});

test('picking selects the nearest visible part and ignores hidden meshes', () => {
    const { frame, groups, dispose } = buildFrame();
    try {
        const [, lower, upper] = groups;
        const parts = groups.flatMap(group => group.parts);
        const beam = upper.parts[0];
        const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 1500);
        camera.position.copy(beam.position).setY(1000);
        camera.up.set(0, 0, -1);
        camera.lookAt(beam.position);
        camera.updateMatrixWorld();
        frame.updateMatrixWorld();
        const pointer = { x: 0, y: 0 };
        assert.equal(pickVisiblePart(parts, camera, pointer), beam);
        beam.visible = false;
        assert.equal(pickVisiblePart(parts, camera, pointer), lower.parts[0]);
        lower.parts[0].visible = false;
        assert.equal(pickVisiblePart(parts, camera, pointer), null);
    } finally {
        dispose();
    }
});
