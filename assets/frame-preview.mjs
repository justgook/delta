import {
    DirectionalLight, GridHelper, HemisphereLight, MeshStandardMaterial, OrbitControls, OrthographicCamera,
    Raycaster, Scene, STLLoader, WebGLRenderer,
} from './frame-three.mjs';
import { buildFrame, frameLayout } from './frame-model.mjs';

async function loadCorner(signal) {
    const url = new URL('../STL/frame/frame_motor_x6.stl', import.meta.url);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Corner STL request failed (${response.status})`);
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
    let cornerGeometry;
    try {
        cornerGeometry = await loadCorner(signal);
    } catch (error) {
        if (signal.aborted) return;
        console.warn('Could not load prototype corner STL', error);
    }
    if (signal.aborted) {
        cornerGeometry?.dispose();
        return;
    }
    const loadStatus = cornerGeometry ? '' : 'Prototype corners unavailable; showing extrusions only.';
    const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '3D frame. Click to select a part, drag to orbit, scroll to zoom. Use the parts table to select with the keyboard.');
    viewport.replaceChildren(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const model = buildFrame(cornerGeometry);
    const parts = model.groups.flatMap(group => group.parts);
    const highlight = new MeshStandardMaterial({ color: 0xffc15c, emissive: 0x7f380a });
    const partRows = new Map();
    const groupToggles = [];
    let selected = null;
    const scene = new Scene();
    const grid = new GridHelper(1000, 20, 0x59535a, 0x37333a);
    grid.position.y = -1;
    const key = new DirectionalLight(0xffefe8, 2.7);
    key.position.set(350, 800, 550);
    scene.add(model.frame, grid, key, new HemisphereLight(0xe3ecff, 0x8f7880, 2.1));

    const targetY = frameLayout.uprightLength / 2;
    const camera = new OrthographicCamera(-500, 500, 500, -500, 1, 4000);
    const controls = new OrbitControls(camera, canvas);
    controls.listenToKeyEvents(canvas);
    controls.minZoom = 0.5;
    controls.maxZoom = 5;
    controls.target.set(0, targetY, 0);
    camera.position.set(180, targetY + 355, 1120);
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
        grid.position.y = -1 - offset;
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

    const groupBodies = [];
    const frameToggle = table.querySelector('[data-frame-toggle]');
    const frameHeading = frameToggle.previousElementSibling;
    const frameLabel = frameHeading.textContent;
    const expandFrame = disclosure(frameHeading, frameLabel, groupBodies);
    groupToggles.push({ input: toggle(frameToggle, frameLabel, parts), meshes: parts });
    for (const { id, label, parts: meshes } of model.groups) {
        const body = table.createTBody();
        groupBodies.push(body);
        const rows = [];
        const groupRow = body.insertRow();
        groupRow.dataset.assembly = id;
        const heading = document.createElement('th');
        heading.scope = 'rowgroup';
        const expandGroup = disclosure(heading, `${label} (${meshes.length})`, rows);
        groupRow.append(heading);
        groupToggles.push({ input: toggle(groupRow.insertCell(), label, meshes), meshes });
        for (const part of meshes) {
            const row = body.insertRow();
            rows.push(row);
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
            partRows.set(part, {
                row, button, expandGroup, input: toggle(row.insertCell(), part.name, [part]), material: part.material,
            });
        }
        expandGroup(false);
    }
    expandFrame(false);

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
        if (part) {
            expandFrame(true);
            partRows.get(part).expandGroup(true);
        }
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
