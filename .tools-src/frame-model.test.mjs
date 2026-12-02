import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildFrame, frameLayout } from '../assets/frame-model.mjs';
import { STLLoader } from '../assets/frame-three.mjs';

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
        const [uprights, lower, upper, corners] = groups;
        assert.equal(corners.count, 6);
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
            }
        }
        separateRings(60);
        assert.equal(lower.object.position.y, -60);
        assert.equal(upper.object.position.y, 60);
        assert.deepEqual(corners.object.children.map(ring => ring.position.y), [-60, 60]);
    } finally {
        dispose();
    }
});
