import { writeFileSync } from 'node:fs';
import { buildFrame, frameLayout } from '../assets/frame-model.mjs';
import { bedHoleCenter, bedPlateDimensions } from '../assets/heated-bed.mjs';

const output = process.argv[2];
if (!output) throw new Error('Usage: node .tools-src/generate-heated-bed-dxf.mjs output.dxf');

const { groups, dispose } = buildFrame();
const rails = groups.find(group => group.id === 'lower-ring').parts;
const { diameter, holeDiameter } = bedPlateDimensions;
const circle = (x, y, radius) => [0, 'CIRCLE', 100, 'AcDbEntity', 8, 0, 100, 'AcDbCircle',
    10, Number(x.toFixed(6)), 20, Number(y.toFixed(6)), 30, 0, 40, radius];
const holes = rails.flatMap(rail => {
    const { x, z } = bedHoleCenter(rail, frameLayout.beamWidth);
    return circle(x, -z, holeDiameter / 2);
});
dispose();

const dxf = [
    0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1015', 9, '$INSUNITS', 70, 4, 0, 'ENDSEC',
    0, 'SECTION', 2, 'ENTITIES', ...circle(0, 0, diameter / 2), ...holes, 0, 'ENDSEC', 0, 'EOF', '',
];
writeFileSync(output, dxf.join('\n'));
