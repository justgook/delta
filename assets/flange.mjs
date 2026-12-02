import { Group, Mesh, Vector3 } from './frame-three.mjs';

export const flangeFiles = {
    flangeEdge: 'flange/upper_and_lower_edges_x6.stl',
    flangeMiddle: 'flange/%5Ba%5D_intermediate_flange_x6.stl',
};

export function buildFlanges(uprights, geometry, edgeMaterial, accentMaterial, cornerHeight) {
    const assembly = new Group();
    assembly.name = 'flange';
    const { flangeEdge, flangeMiddle } = geometry;
    for (const [i, upright] of uprights.entries()) {
        const middle = upright.position.y;
        // Both STLs have the same 30 mm channel, at different radial offsets in their exports.
        for (const [mesh, material, label, y, radial, flipped] of [
            [flangeEdge, edgeMaterial, 'Lower flange edge', cornerHeight, 19.4786, false],
            [flangeMiddle, accentMaterial, 'Lower intermediate flange', middle, 10, true],
            [flangeMiddle, accentMaterial, 'Upper intermediate flange', middle, 10, false],
            [flangeEdge, edgeMaterial, 'Upper flange edge', 2 * middle - cornerHeight, 19.4786, true],
        ]) {
            if (!mesh) continue;
            const part = new Mesh(mesh, material);
            part.name = `Tower ${i + 1} ${label.toLowerCase()}`;
            part.rotation.set(-Math.PI / 2, upright.rotation.y, Math.PI, 'YXZ');
            if (flipped) part.rotateY(Math.PI);
            part.position.copy(upright.position).setY(y);
            part.position.sub(new Vector3(55.8964, radial, 0).applyQuaternion(part.quaternion));
            assembly.add(part);
        }
    }
    return assembly;
}
