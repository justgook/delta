import {
    DirectionalLight, GridHelper, HemisphereLight, OrbitControls, OrthographicCamera, Scene, STLLoader, WebGLRenderer,
} from './frame-three.mjs';
import { buildFrame, frameLayout } from './frame-model.mjs';

async function loadCorner(signal) {
    const url = new URL('../STL/frame/structural_corner_bracket_x6.stl', import.meta.url);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Corner STL request failed (${response.status})`);
    return new STLLoader().parse(await response.arrayBuffer());
}

export async function mountFramePreview(element, signal) {
    const viewport = element.querySelector('[data-view]');
    const tools = element.querySelector('[data-tools]');
    const layers = element.querySelector('[data-layers]');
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
    canvas.setAttribute('aria-label', '3D frame. Drag to orbit, scroll to zoom. Control plus arrow keys to orbit with the keyboard.');
    viewport.replaceChildren(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const model = buildFrame(cornerGeometry);
    const total = model.groups.reduce((sum, group) => sum + group.count, 0);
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

    function update() {
        const offset = Number(spread.value);
        let visible = 0;
        model.separateRings(offset);
        for (const { object, count } of model.groups) {
            if (object.visible) visible += count;
        }
        grid.position.y = -1 - offset;
        count.textContent = `${visible} of ${total} parts shown`;
        draw();
    }

    for (const { id, label, object, count } of model.groups) {
        const item = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = id;
        input.checked = true;
        input.addEventListener('change', () => {
            object.visible = input.checked;
            update();
        }, { signal });
        item.append(input, ` ${label} (${count})`);
        layers.append(item);
    }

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
        model.dispose();
        grid.dispose();
        renderer.dispose();
        canvas.remove();
    };
}
