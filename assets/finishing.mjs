import { Group, Mesh, Vector3 } from './frame-three.mjs';

export const finishingFiles = {
    cover: 'finishing/cover_plate_x3.stl',
    coverConnector: 'finishing/cover_plate_connector_x1.stl',
    fanBracket: 'finishing/fan_bracket_x1.stl',
};

export function buildFinishing(geometry, material, frontBeam, topPlate, lidBase) {
    const assembly = new Group();
    assembly.name = 'finishing';
    const frontYaw = frontBeam.rotation.y + Math.PI / 2;

    function place(geometry, name, yaw, position, origin) {
        const part = new Mesh(geometry, material);
        part.name = name;
        part.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ');
        part.position.copy(position).sub(origin.applyQuaternion(part.quaternion));
        assembly.add(part);
    }

    // The three seam rays share this center in the original panel STL.
    if (geometry.cover) {
        for (let i = 0; i < 3; i += 1) {
            place(geometry.cover, `Cover plate ${i + 1}`, frontYaw + i * 2 * Math.PI / 3,
                new Vector3(0, lidBase, 0), new Vector3(113.531, 168.5, 0));
        }
        if (geometry.coverConnector) {
            place(geometry.coverConnector, 'Cover plate connector', frontYaw,
                new Vector3(0, lidBase, 0), new Vector3(20, 15, 6));
        }
    }
    if (geometry.fanBracket && topPlate) {
        // Center of the four Spider mounting holes in the top DXF. Allow for 10 mm standoffs and a 1.6 mm PCB.
        const board = topPlate.localToWorld(new Vector3(-72.6594, 27.7958, 3 + 10 + 1.6));
        place(geometry.fanBracket, 'Motherboard fan bracket', frontYaw + Math.PI,
            board, new Vector3(77.7117, 40.538, 0.0025));
    }
    return assembly;
}
