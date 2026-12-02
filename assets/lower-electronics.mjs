import { BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from './frame-three.mjs';

// Reference DXF hole centers. The PSU rows are midpoints of the two screws at each end.
const mounts = [
    { name: 'Power supply (preview model)', rear: [-176.306, -102.057], front: [-251.306, -231.960] },
    { name: 'Second power supply (optional preview model)', rear: [-44.063, -120.368], front: [-44.063, -270.368] },
    { name: 'Solid-state relay (preview model)', rear: [-138.668, -200.866], front: [-162.918, -242.868] },
];

export function addLowerElectronics(plate, assembly) {
    const supply = new BoxGeometry(93, 30, 190);
    const relay = new BoxGeometry(45, 28, 58);
    const silver = new MeshStandardMaterial({ color: 0xb7bdc3, metalness: 0.4, roughness: 0.55 });
    const charcoal = new MeshStandardMaterial({ color: 0x292a30, roughness: 0.7 });
    const point = ([x, y]) => plate.localToWorld(new Vector3(x + 113.531, y + 164.368, 0));
    const parts = mounts.map(({ name, rear, front }, i) => {
        const isRelay = i === 2;
        const part = new Mesh(isRelay ? relay : supply, isRelay
            ? [charcoal, charcoal, silver, charcoal, charcoal, charcoal]
            : [silver, silver, silver, silver, silver, charcoal]);
        part.name = name;
        const from = point(rear);
        const to = point(front);
        const direction = to.clone().sub(from);
        part.position.copy(from.lerp(to, 0.5));
        part.position.y += (isRelay ? 28 : 30) / 2;
        part.rotation.y = Math.atan2(direction.x, direction.z);
        assembly.add(part);
        return part;
    });
    return {
        parts,
        dispose() {
            supply.dispose();
            relay.dispose();
            silver.dispose();
            charcoal.dispose();
        },
    };
}
