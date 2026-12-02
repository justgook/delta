// Generate the assembly script from the repository root; see cad-assembly-study.md.
import { readdirSync } from 'node:fs';

const steps = [];
const add = (command, params = {}) => steps.push({ command, params });
const activate = component => add('component.activate', { component });
const group = (name, parent = 'root', grounded = false) =>
    add('component.create', { name, parent, grounded, activate: true });
const look = (component, color) => add('appearance.assign', { components: [component], color });
const parameter = (name, expression, comment) => add('parameters.add', { name, expression, comment });

add('file.new', { name: 'Raven Delta - Assembly Study' });
// Keep the first root occurrence stable for the visibility call at the end.
group('Unplaced STL library');
parameter('upright_length', '830 mm', '750 mm clear span plus two 40 mm corners');
parameter('tower_pitch', '300 mm * sqrt(3)', 'Fit-study hypothesis: 150 mm apothem of the top plate mounting holes');
parameter('ring_height', '40 mm', 'Actual printed corner mesh height; do not change without regenerating it');
parameter('beam_setback', '38 mm', 'Provisional bracket beam_start datum');
parameter('beam_length', 'tower_pitch - 2 * beam_setback', 'Derived; not an original cut length');
parameter('plate_thickness', '3 mm', 'Display assumption; verify material and thickness before ordering');
parameter('lid_lift', '45 mm', 'Provisional clearance above the upper ring until skirt mounts are placed');

function extrudeDxf(path, distance, bodyName, settings = {}) {
    add('sketch.insert_dxf', { path, ...settings });
    add('sketch.finish');
    add('solid.extrude', { distance, body_name: bodyName, name: `Extrude ${bodyName}`, operation: 'new' });
}

const z = [0, 0, 1];
const rotateZ = a => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], z];
const move = (occurrence, [x, y, z], offset) => add('occurrence.move', {
    occurrence, matrix: [0, 1, 2].map(i => [x[i], y[i], z[i], offset[i]]),
});
function replicate(name, transforms) {
    for (const _ of transforms.slice(1)) add('occurrence.copy', { occurrence: `${name}:1` });
    transforms.forEach(([axes, offset], i) => move(`${name}:${i + 1}`, axes, offset));
}
const towers = [0, 1, 2].map(i => {
    const angle = Math.PI / 2 + i * 2 * Math.PI / 3;
    return { angle, radial: [Math.cos(angle), Math.sin(angle)] };
});
const mul = (n, expression) => Math.abs(n) < 1e-10 ? 0 : `${n.toFixed(12)} * ${expression}`;
const towerOffset = ({ radial }, height) => [...radial.map(n => mul(n / Math.sqrt(3), 'tower_pitch')), height];
const cornerAxes = tower => rotateZ(tower.angle + Math.PI / 2);

const frame = 'Frame';
const upright = '3030 Upright';
const beam = '2040 Crossbeam - open slot reference';
const corner = 'Printed corner - fit prototype';
group(frame, 'root', true);
group(upright, frame);
extrudeDxf('CAD/profiles/3030_section.dxf', 'upright_length', '3030 section', { align: 'center' });
look(upright, '#56647a');
replicate(upright, towers.map(t => [cornerAxes(t), towerOffset(t, 0)]));

group(beam, frame);
extrudeDxf('CAD/profiles/2040_section.dxf', 'beam_length', '2040 section', { align: 'center' });
look(beam, '#74869e');
replicate(beam, ['ring_height / 2', 'upright_length - ring_height / 2'].flatMap(height =>
    towers.map((t, i) => {
        const next = towers[(i + 1) % towers.length];
        const dir = next.radial.map((n, j) => (n - t.radial[j]) / Math.sqrt(3));
        const axes = [z, [dir[1], -dir[0], 0], [...dir, 0]]; // 40 mm face vertical; length along the side
        const offset = towerOffset(t, height);
        for (let j = 0; j < 2; j++) offset[j] = `${offset[j]} + ${mul(dir[j], 'beam_setback')}`;
        return [axes, offset];
    })));

activate(frame);
add('file.insert_mesh', { path: 'STL/frame/structural_corner_bracket_x6.stl', name: corner, units: 'mm' });
look(corner, '#b94b37');
replicate(corner, [0, 'upright_length - ring_height'].flatMap(height =>
    towers.map(t => [cornerAxes(t), towerOffset(t, height)])));

for (const plate of [
    { name: 'Bottom fixing plate - reference', path: 'STL/lower/bottom_fixing_plate.dxf', at: [113.531, 164.368], z: '-plate_thickness' },
    { name: 'Top fixing plate - reference', path: 'STL/upper/top_fixing_plate.dxf', at: [0, 0], z: 'upright_length' },
]) {
    group(plate.name);
    extrudeDxf(plate.path, 'plate_thickness', plate.name, { at: plate.at, tolerance: 0.015 });
    look(plate.name, '#39404d');
    move(`${plate.name}:1`, rotateZ(0), [0, 0, plate.z]);
}

// The panel STL preserves the mating seam rays. Their intersection, at
// (113.531, 168.5) in its export coordinates, is the threefold lid center.
const lid = 'Top lid - provisional height';
const lidPanel = 'Cover plate panel';
const lidConnector = 'Cover plate center connector';
const lidHeight = 'upright_length + lid_lift';
group(lid);
add('file.insert_mesh', { path: 'STL/finishing/cover_plate_x3.stl', name: lidPanel, units: 'mm' });
look(lidPanel, '#485467');
replicate(lidPanel, [0, 1, 2].map(i => {
    const axes = rotateZ(i * 2 * Math.PI / 3);
    const [x, y] = axes;
    return [axes, [0, 1].map(j => -113.531 * x[j] - 168.5 * y[j]).concat(lidHeight)];
}));
add('file.insert_mesh', { path: 'STL/finishing/cover_plate_connector_x1.stl', name: lidConnector, units: 'mm' });
look(lidConnector, '#485467');
move(`${lidConnector}:1`, rotateZ(0), [-20, -15, `${lidHeight} - 6 mm`]);

// The archived files have slicer/export origins, not installed transforms.
// Stage one independent component per source mesh, with room between them.
for (const [i, assembly] of ['lower', 'transmission', 'upper', 'effector', 'heated-bed', 'line-connection', 'silencer', 'flange', 'finishing'].entries()) {
    const bucket = `${assembly} - unplaced`;
    group(bucket, 'Unplaced STL library');
    const parts = readdirSync(`STL/${assembly}`).filter(file => file.endsWith('.stl') &&
        !(assembly === 'finishing' && ['cover_plate_x3.stl', 'cover_plate_connector_x1.stl'].includes(file))).sort();
    for (const [j, file] of parts.entries()) {
        const name = file.replace(/^\[a\]_/, '').replace(/(?:_x\d+)?\.stl$/, '').replaceAll('_', ' ');
        add('file.insert_mesh', { path: `STL/${assembly}/${file}`, name, units: 'mm', origin: true });
        add('occurrence.move', { occurrence: `${name}:1`, translate: [570 + 300 * j, 350 * i, 0] });
        look(name, file.startsWith('[a]_') ? '#b94b37' : '#506479');
    }
}
activate('root');
add('browser.visibility', { visible: false, paths: [[2]] });
add('component.list', { compact: true, bodies: true });
console.log(JSON.stringify(steps, null, 2));
