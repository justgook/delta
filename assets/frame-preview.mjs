import {
    DirectionalLight, GridHelper, HemisphereLight, MeshStandardMaterial, OrbitControls, OrthographicCamera,
    Raycaster, Scene, STLLoader, WebGLRenderer,
} from './frame-three.mjs';
import { finishingFiles } from './finishing.mjs';
import { flangeFiles } from './flange.mjs';
import { buildFrame, frameLayout } from './frame-model.mjs';
import { skirtTrimFiles } from './skirt-trim.mjs';

async function loadMesh(path, signal) {
    const response = await fetch(new URL(path, import.meta.url), { signal });
    if (!response.ok) throw new Error(`STL request failed (${response.status}): ${path}`);
    return new STLLoader().parse(await response.arrayBuffer());
}

export function pickVisiblePart(parts, camera, pointer) {
    const raycaster = new Raycaster();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(parts.filter(part => part.visible), false)[0]?.object ?? null;
}

export async function mountFramePreview(element, signal) {
    const viewport = element.querySelector('[data-view]');
    const tools = element.querySelector('[data-tools]');
    const table = element.querySelector('[data-parts]');
    const spread = element.querySelector('[data-spread]');
    const status = element.querySelector('[role="status"]');
    const count = element.querySelector('[data-count]');
    const files = Object.entries({
        corner: 'frame/frame_motor_x6.stl',
        foot: 'skirts/lower_skirt_foot_x3.stl',
        railStop: 'transmission/%5Ba%5D_linear_rail_stop_x3.stl',
        limitMount: 'upper/limit_switch_mount_x3.stl',
        baseConnector: 'upper/base_plate_connector_x1.stl',
        bedMount: 'heated-bed/heated_bed_mount_x3.stl',
        bedBaffle: 'heated-bed/heated_bed_baffle_x2.stl',
        rearBedBaffle: 'heated-bed/rear_heated_bed_baffle_x1.stl',
        ...skirtTrimFiles,
        ...finishingFiles,
        ...flangeFiles,
    })
        .map(([id, path]) => [id, `../STL/${path}`]);
    files.push(['plate', './bottom-fixing-plate.stl'], ['topPlate', './top-fixing-plate.stl']);
    const meshes = await Promise.allSettled(files.map(([, path]) => loadMesh(path, signal)));
    if (signal.aborted) {
        for (const result of meshes) result.value?.dispose();
        return;
    }
    const { corner, foot, plate, ...trim } = Object.fromEntries(files.map(([id], i) => [id, meshes[i].value]));
    const loadStatus = meshes.some(result => result.status === 'rejected') ? 'Some part models could not be loaded.' : '';
    const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '3D frame. Click to select a part, drag to orbit, scroll to zoom. Use the parts table to select with the keyboard.');
    viewport.replaceChildren(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const model = buildFrame(corner, foot, trim, plate);
    const frameParts = model.groups.flatMap(group => group.parts);
    const otherAssemblies = [
        { assembly: model.lowerAssembly, label: 'Lower Assembly', parts: model.lowerParts },
        { assembly: model.transmission, label: 'Transmission Assembly', parts: model.transmission.children },
        { assembly: model.upperAssembly, label: 'Upper Assembly', parts: model.upperParts },
        { assembly: model.heatedBed, label: 'Heated Bed Assembly', parts: model.heatedBed.children },
        { assembly: model.flange, label: 'Flange Assembly', parts: model.flange.children },
        { assembly: model.finishing, label: 'Final Touches', parts: model.finishing.children },
    ];
    const parts = [...frameParts, ...otherAssemblies.flatMap(group => group.parts)];
    const highlight = new MeshStandardMaterial({ color: 0xffc15c, emissive: 0x7f380a });
    const partRows = new Map();
    const groupToggles = [];
    let selected = null;
    const scene = new Scene();
    const grid = new GridHelper(1000, 20, 0x59535a, 0x37333a);
    const key = new DirectionalLight(0xffefe8, 2.7);
    key.position.set(350, 800, 550);
    scene.add(model.frame, ...otherAssemblies.map(group => group.assembly), grid, key, new HemisphereLight(0xe3ecff, 0x8f7880, 2.1));

    const targetY = frameLayout.uprightLength / 2;
    const camera = new OrthographicCamera(-500, 500, 500, -500, 1, 4000);
    const controls = new OrbitControls(camera, canvas);
    controls.listenToKeyEvents(canvas);
    controls.minZoom = 0.5;
    controls.maxZoom = 5;
    controls.target.set(0, targetY, 0);
    camera.position.set(-780, targetY + 355, 860);
    controls.update();
    controls.saveState();

    function draw() { renderer.render(scene, camera); }
    function resize() {
        const { clientWidth: width, clientHeight: height } = viewport;
        if (!width || !height) return;
        const halfHeight = Math.max(targetY + 140, 335 * height / width);
        camera.left = -halfHeight * width / height;
        camera.right = -camera.left;
        camera.top = halfHeight;
        camera.bottom = -halfHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        draw();
    }

    controls.addEventListener('change', draw);
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);

    function toggle(cell, name, meshes) {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('aria-label', `Show ${name}`);
        input.addEventListener('change', () => {
            for (const mesh of meshes) mesh.visible = input.checked;
            update();
        }, { signal });
        cell.append(input);
        return input;
    }

    function disclosure(cell, label, children) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'delta-preview-disclosure';
        button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
            stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path class="folder-closed" d="M3 5h6l3 3h9v12H3z"/>
            <path class="folder-open" d="M3 20V5h6l3 3h7v4M3 20l4-8h15l-4 8z"/>
        </svg>`;
        button.append(label);
        function expand(expanded) {
            button.setAttribute('aria-expanded', String(expanded));
            for (const child of children) child.hidden = !expanded;
        }
        button.addEventListener('click', () => expand(button.getAttribute('aria-expanded') !== 'true'), { signal });
        cell.replaceChildren(button);
        return expand;
    }

    function update() {
        const offset = Number(spread.value);
        model.separateRings(offset);
        grid.position.y = model.floor - 1 - offset;
        if (selected && !selected.visible) setSelected(null);
        for (const [part, { row, button, input }] of partRows) {
            const active = part === selected;
            row.toggleAttribute('data-selected', active);
            button.setAttribute('aria-pressed', String(active));
            button.disabled = !part.visible;
            input.checked = part.visible;
        }
        for (const { input, meshes } of groupToggles) {
            input.checked = meshes.every(mesh => mesh.visible);
            input.indeterminate = !input.checked && meshes.some(mesh => mesh.visible);
        }
        const summary = `${parts.filter(part => part.visible).length} of ${parts.length} parts shown` +
            (selected ? ` · Selected: ${selected.name}` : '');
        if (count.textContent !== summary) count.textContent = summary;
        draw();
    }

    function setSelected(part) {
        if (selected) selected.material = partRows.get(selected).material;
        selected = part;
        if (part) part.material = highlight;
    }

    function addFolder(body, id, label, meshes, children) {
        const row = body.insertRow();
        row.dataset.assembly = id;
        const heading = document.createElement('th');
        heading.scope = 'rowgroup';
        const expand = disclosure(heading, label, children);
        row.append(heading);
        groupToggles.push({ input: toggle(row.insertCell(), label.replace(/ \(\d+\)$/, ''), meshes), meshes });
        return expand;
    }

    function addPart(body, part, reveal) {
        const row = body.insertRow();
        row.dataset.part = '';
        const cell = document.createElement('th');
        cell.scope = 'row';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = part.name;
        button.addEventListener('click', () => {
            setSelected(part === selected ? null : part);
            update();
        }, { signal });
        cell.append(button);
        row.append(cell);
        partRows.set(part, { row, button, reveal, input: toggle(row.insertCell(), part.name, [part]), material: part.material });
        return row;
    }

    const groupBodies = [];
    const expandFrame = addFolder(table.createTBody(), 'frame', 'Frame Assembly', frameParts, groupBodies);
    for (const { id, label, parts: meshes } of model.groups) {
        const body = table.createTBody();
        groupBodies.push(body);
        const rows = [];
        const expandGroup = addFolder(body, id, `${label} (${meshes.length})`, meshes, rows);
        for (const part of meshes) rows.push(addPart(body, part, () => {
            expandFrame(true);
            expandGroup(true);
        }));
        expandGroup(false);
    }
    expandFrame(false);
    for (const { assembly, label, parts } of otherAssemblies) {
        if (!parts.length) continue;
        const body = table.createTBody();
        const rows = [];
        const expand = addFolder(body, assembly.name, label, parts, rows);
        for (const part of parts) rows.push(addPart(body, part, () => expand(true)));
        expand(false);
    }

    let press;
    canvas.addEventListener('pointerdown', event => {
        press = event.isPrimary && event.button === 0 ? event : null;
    }, { signal });
    canvas.addEventListener('pointermove', event => {
        if (press && Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 5) press = null;
    }, { signal });
    canvas.addEventListener('pointercancel', () => { press = null; }, { signal });
    canvas.addEventListener('pointerup', event => {
        const start = press;
        press = null;
        if (start?.pointerId !== event.pointerId || Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 5) return;
        const { left, top, width, height } = canvas.getBoundingClientRect();
        const x = (event.clientX - left) / width * 2 - 1;
        const y = 1 - (event.clientY - top) / height * 2;
        if (Math.abs(x) > 1 || Math.abs(y) > 1) return;
        const part = pickVisiblePart(parts, camera, { x, y });
        partRows.get(part)?.reveal();
        setSelected(part);
        update();
    }, { signal });

    spread.addEventListener('input', update, { signal });
    element.querySelector('[data-top]').addEventListener('click', () => {
        controls.target.set(0, targetY, 0);
        camera.position.set(0, targetY + 1100, 0.1);
        camera.zoom = 1;
        camera.updateProjectionMatrix();
        controls.update();
        draw();
    }, { signal });
    element.querySelector('[data-reset]').addEventListener('click', () => controls.reset(), { signal });
    canvas.addEventListener('webglcontextlost', () => {
        status.textContent = 'The 3D canvas lost its connection. Reload to try again or open the original frame image below.';
    }, { signal });

    canvas.addEventListener('webglcontextrestored', () => {
        draw();
        status.textContent = loadStatus;
    }, { signal });

    tools.disabled = false;
    tools.hidden = false;
    resize();
    update();
    status.textContent = loadStatus;

    return () => {
        observer.disconnect();
        controls.dispose();
        highlight.dispose();
        model.dispose();
        grid.dispose();
        renderer.dispose();
        canvas.remove();
    };
}
