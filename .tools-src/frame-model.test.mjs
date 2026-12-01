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

test('frame has three uprights and two independently movable 2040 rings', () => {
    const { frame, groups, dispose } = buildFrame();
    try {
        const [uprights, lower, upper] = groups.map(layer => layer.object);
        assert.equal(frame.name, 'frame');
        assert.deepEqual(frame.children.map(group => [group.name, group.children.length]), [
            ['uprights', 3], ['lower-ring', 3], ['upper-ring', 3],
        ]);
        const { towerPitch, beamSetback, uprightLength, ringInset } = frameLayout;
        assert.deepEqual(size(uprights.children[0].geometry), [30, 30, 830]);
        assert.deepEqual(size(lower.children[0].geometry), [40, 20, towerPitch - 2 * beamSetback]);
        for (let i = 0; i < 3; i++) {
            const tower = uprights.children[i].position;
            const next = uprights.children[(i + 1) % 3].position;
            const midpoint = tower.clone().lerp(next, 0.5);
            assert.ok(Math.abs(tower.distanceTo(next) - towerPitch) < 1e-9);
            assert.deepEqual(lower.children[i].position.toArray(), [midpoint.x, ringInset, midpoint.z]);
            assert.deepEqual(upper.children[i].position.toArray(), [midpoint.x, uprightLength - ringInset, midpoint.z]);
            for (const beam of [lower.children[i], upper.children[i]]) {
                const positions = beam.geometry.getAttribute('position');
                const point = beam.position.clone();
                const heights = Array.from({ length: positions.count }, (_, j) =>
                    beam.localToWorld(point.fromBufferAttribute(positions, j)).y);
                const [bottom, top] = beam === lower.children[i] ? [0, 40] : [790, 830];
                assert.ok(Math.abs(Math.min(...heights) - bottom) < 1e-9);
                assert.ok(Math.abs(Math.max(...heights) - top) < 1e-9,
                    'the 40 mm beam must sit flush with the upright end');
            }
        }
    } finally {
        dispose();
    }
});

test('the exported 40 mm corner fits at each upright end and follows its ring', () => {
    const file = readFileSync(new URL('../STL/frame/structural_corner_bracket_x6.stl', import.meta.url));
    const geometry = new STLLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    const { groups, separateRings, dispose } = buildFrame(geometry);
    try {
        assert.equal(size(geometry)[2], 40);
        const [uprights, lower, upper, corners] = groups;
        assert.equal(corners.count, 6);
        for (const [level, ring] of corners.object.children.entries()) {
            for (const [i, corner] of ring.children.entries()) {
                const tower = uprights.object.children[i].position;
                assert.deepEqual(corner.position.toArray(), [tower.x, level === 0 ? 0 : 790, tower.z]);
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
