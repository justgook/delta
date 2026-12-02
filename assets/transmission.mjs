import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, Vector3, mergeGeometries } from './frame-three.mjs';

// shortcut: the guide shows an MGN12-style rail but gives no length; replace the photo-based estimate when measured.
const length = 550;
const width = 12;
const height = 8;
const pitch = 25;

function rectangle(halfWidth, low, high) {
    return new Shape().moveTo(-halfWidth, low).lineTo(halfWidth, low)
        .lineTo(halfWidth, high).lineTo(-halfWidth, high).closePath();
}

function carriageGeometry() {
    // shortcut: the guide shows a long carriage; use MGN12H dimensions until the kit block is measured.
    const body = rectangle(13.5, -15.7, 15.7);
    for (const x of [-10, 10]) {
        for (const y of [-10, 10]) body.holes.push(new Shape().absarc(x, y, 1.5, 0, 2 * Math.PI));
    }
    const bands = [body, rectangle(13.5, -21.7, -15.7), rectangle(13.5, -22.7, -21.7),
        rectangle(13.5, 15.7, 21.7), rectangle(13.5, 21.7, 22.7)];
    const pieces = bands.map(band => new ExtrudeGeometry(band, { depth: 5, bevelEnabled: false, curveSegments: 12 })
        .translate(0, 0, height));
    const geometry = mergeGeometries(pieces, true);
    for (const piece of pieces) piece.dispose();
    return geometry;
}

export function buildTransmission(uprights, top, stopGeometry, stopMaterial) {
    const assembly = new Group();
    assembly.name = 'transmission';
    const outline = rectangle(width / 2, -length, 0);
    for (let y = -pitch / 2; y > -length; y -= pitch) {
        outline.holes.push(new Shape().absarc(0, y, 1.75, 0, 2 * Math.PI));
    }
    const geometry = new ExtrudeGeometry(outline, { depth: height, bevelEnabled: false, curveSegments: 12 });
    const steel = new MeshStandardMaterial({ color: 0xa5abb2, metalness: 0.55, roughness: 0.38 });
    const carriageMesh = carriageGeometry();
    const green = new MeshStandardMaterial({ color: 0x30823f, roughness: 0.6 });
    const red = new MeshStandardMaterial({ color: 0xa62b2b, roughness: 0.65 });
    stopGeometry?.computeBoundingBox();
    for (const [i, upright] of uprights.entries()) {
        const rail = new Mesh(geometry, steel);
        rail.name = `Tower ${i + 1} linear rail`;
        rail.position.copy(upright.position).setY(top);
        rail.rotation.y = upright.rotation.y + Math.PI;
        rail.translateZ(15); // Center on the inward face of the 30 mm upright.
        assembly.add(rail);

        const carriage = new Mesh(carriageMesh, [steel, green, red, green, red]);
        carriage.name = `Tower ${i + 1} rail carriage`;
        carriage.position.copy(rail.localToWorld(new Vector3(0, -120, 0)));
        carriage.quaternion.copy(rail.quaternion);
        assembly.add(carriage);

        if (stopGeometry) {
            const stop = new Mesh(stopGeometry, stopMaterial);
            stop.name = `Tower ${i + 1} linear rail stop`;
            stop.rotation.set(-Math.PI / 2, rail.rotation.y - Math.PI / 2, 0, 'YXZ');
            // Seat the STL's back (X = 0) on the upright, with its top against the rail end.
            stop.position.copy(rail.localToWorld(new Vector3(-9.3, -length - stopGeometry.boundingBox.max.z, 0)));
            assembly.add(stop);
        }
    }
    return {
        assembly,
        dispose() {
            geometry.dispose();
            carriageMesh.dispose();
            stopGeometry?.dispose();
            steel.dispose();
            green.dispose();
            red.dispose();
        },
    };
}
