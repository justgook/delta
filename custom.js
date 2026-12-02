// Stable IDs for the BOM and top-level groups in the assembly scene.
const assemblies = [
    { id: "frame", name: "Frame Assembly" },
    { id: "lower", name: "Lower Assembly" },
    { id: "transmission", name: "Transmission Assembly" },
    { id: "upper", name: "Upper Assembly" },
    { id: "effector", name: "Effector Assembly" },
    { id: "heated-bed", name: "Heated Bed Assembly" },
    { id: "line-connection", name: "Line Connection" },
];

function parseBom(source) {
    const [header, ...lines] = source.trim().split(/\r?\n/);
    if (header !== "part_id\tassembly\tquantity\tkind\tdescription\tsource\tnotes") throw new Error("Invalid BOM header");
    const assemblyParts = new Set();
    const skirtParts = new Map();
    const items = lines.filter(line => line.trim()).map(line => {
        const fields = line.split("\t").map(field => field.trim());
        const [partId, assembly, quantity, kind, description, reference, notes] = fields;
        const key = `${assembly}/${partId}`;
        const isLocalId = /^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(partId);
        const isStandardId = kind === "hardware" && /^(?:ISO|DIN) \d+(?:-\d+)? [A-Z0-9]+(?:[.×-][A-Z0-9]+)*$/.test(partId);
        const filePrefix = `content/STL/${assembly}/`;
        const skirtFile = kind === "print" && ["upper", "lower"].includes(assembly)
            ? reference?.match(/^content\/STL\/skirts\/(%5Ba%5D_)?([a-z0-9_]+)_x([1-9]\d*)\.stl$/)
            : null;
        const isAccent = Boolean(skirtFile?.[1] || reference?.startsWith(`${filePrefix}%5Ba%5D_`));
        const countSuffix = /^\d+$/.test(quantity) ? `_x${quantity}` : "";
        const partFile = kind === "print"
            ? `${isAccent ? "%5Ba%5D_" : ""}${partId}${countSuffix}.stl`
            : `${partId}.dxf`;
        const isSkirtSource = skirtFile?.[2] === partId && /^[1-9]\d*$/.test(quantity);
        const isSource = isSkirtSource || reference === `${filePrefix}${partFile}` || /^(?:—|guide|https:\/\/\S+)$/.test(reference);
        if (fields.length !== 7 || !(isLocalId || isStandardId) || assemblyParts.has(key) ||
            !assemblies.some(group => group.id === assembly) || !/^(?:[1-9]\d*|TBD|As needed)$/.test(quantity) ||
            !["hardware", "print"].includes(kind) || !description || !notes ||
            !isSource) {
            throw new Error(`Invalid BOM entry: ${partId || line}`);
        }
        assemblyParts.add(key);
        if (isSkirtSource) {
            const skirt = skirtParts.get(partId) ?? { reference, installed: 0, printCount: Number(skirtFile[3]) };
            skirt.installed += Number(quantity);
            if (skirt.reference !== reference || skirt.installed > skirt.printCount) {
                throw new Error(`Conflicting skirt file or print count: ${partId}`);
            }
            skirtParts.set(partId, skirt);
        }
        return { partId, assembly, quantity, kind, description, reference, notes, isAccent };
    });
    return items;
}

function renderBom({ source, helpers: { escapeHTML, escapeAttribute, pageURL } }) {
    const items = parseBom(source);
    const options = assemblies.map(({ id, name }) =>
        `<option value="${escapeAttribute(id)}">${escapeHTML(name)}</option>`
    ).join("");
    const groups = assemblies.map(({ id, name }) => {
        const guide = escapeAttribute(pageURL(`assembly/${id}`));
        const rows = items.filter(item => item.assembly === id).map(({ partId, quantity, kind, description, reference, notes, isAccent }) => {
            let link = "Not available";
            if (reference === "guide") link = `<a href="${guide}">Assembly guide</a>`;
            else if (reference !== "—") {
                const extension = reference.split(".").at(-1).toUpperCase();
                const label = ["STL", "DXF"].includes(extension) ? extension : "Source";
                link = `<a href="${escapeAttribute(reference)}" aria-label="${escapeAttribute(`${label}: ${description}`)}">${label}</a>`;
            }
            const detail = notes === "—" ? "" : `<small>${escapeHTML(notes)}</small>`;
            const color = isAccent ? "<small>Accent</small>" : "";
            return `<tr data-kind="${escapeAttribute(kind)}"><th scope="row"><code>${escapeHTML(partId)}</code></th>
                <td>${escapeHTML(quantity)}</td><td>${escapeHTML(description)}${detail}</td>
                <td>${link}${color}</td><td><a href="${guide}">${escapeHTML(name)}</a></td></tr>`;
        }).join("");
        if (!rows) return "";
        return `<tbody data-assembly="${escapeAttribute(id)}">
            <tr data-group-heading><th scope="rowgroup" colspan="5">${escapeHTML(name)}</th></tr>${rows}</tbody>`;
    }).join("");
    const columns = ["Part ID", "Qty", "Description", "Source", "Assembly"]
        .map(label => `<th scope="col">${label}</th>`).join("");
    return {
        className: "delta-bom",
        html: `<fieldset><legend>Filter parts</legend>
            <label>Search <input data-search type="search" placeholder="Part ID, standard, or description"></label>
            <label>Assembly <select data-assembly-filter><option value="">All assemblies</option>${options}</select></label>
            <label>Part type <select data-kind-filter><option value="">All parts</option><option value="hardware">Hardware</option><option value="print">Printable</option></select></label>
            <label class="delta-bom-group-toggle"><input data-group-toggle type="checkbox" checked> Show assembly headers</label>
            </fieldset>
            <p data-bom-status role="status">${items.length} BOM entries</p>
            <div class="delta-bom-scroll" data-bom-table tabindex="0" role="region" aria-label="Bill of materials table">
                <table aria-label="Bill of materials"><thead><tr>${columns}</tr></thead>${groups}</table>
            </div>`,
    };
}

function normalizeBomSearch(value) {
    return value.toLowerCase().replace(/_/g, " ").replace(/\s*[×x]\s*(?=\d)/g, "x");
}

function bindBom({ element, query, signal }) {
    const search = element.querySelector("[data-search]");
    const assembly = element.querySelector("[data-assembly-filter]");
    const kind = element.querySelector("[data-kind-filter]");
    const grouped = element.querySelector("[data-group-toggle]");
    const status = element.querySelector("[data-bom-status]");
    const table = element.querySelector("[data-bom-table]");
    const groups = [...element.querySelectorAll("tbody[data-assembly]")].map(body => ({
        body,
        heading: body.querySelector("[data-group-heading]"),
        rows: [...body.querySelectorAll("tr[data-kind]")].map(row => ({ row, text: normalizeBomSearch(row.textContent) })),
    }));
    const total = groups.reduce((sum, group) => sum + group.rows.length, 0);

    function update() {
        const terms = normalizeBomSearch(search.value).trim().split(/\s+/).filter(Boolean);
        let visible = 0;
        for (const { body, heading, rows } of groups) {
            const matchesAssembly = !assembly.value || assembly.value === body.dataset.assembly;
            let count = 0;
            for (const { row, text } of rows) {
                row.hidden = !matchesAssembly || Boolean(kind.value && kind.value !== row.dataset.kind) ||
                    !terms.every(term => text.includes(term));
                if (!row.hidden) count += 1;
            }
            heading.hidden = !grouped.checked;
            body.hidden = count === 0;
            visible += count;
        }
        table.hidden = visible === 0;
        status.textContent = visible ? `${visible} of ${total} BOM entries shown` : "No parts match these filters.";
    }

    const initialKind = query.get("kind");
    if (["hardware", "print"].includes(initialKind)) kind.value = initialKind;
    search.addEventListener("input", update, { signal });
    for (const control of [assembly, kind, grouped]) control.addEventListener("change", update, { signal });
    update();
}

function renderPreview() {
    return {
        className: "delta-preview",
        html: `<div class="delta-preview-viewport" data-view></div>
            <p class="delta-preview-status" role="status">Starting 3D preview…</p>
            <fieldset class="delta-preview-tools" data-tools hidden disabled>
                <legend>Inspect the frame</legend>
                <div class="delta-preview-actions">
                    <label>Separate rings <input data-spread type="range" min="0" max="100" value="0"></label>
                    <button type="button" data-top>Top view</button>
                    <button type="button" data-reset>Reset camera</button>
                </div>
                <p data-count role="status"></p>
                <table class="delta-preview-parts" data-parts aria-label="Modeled assembly parts">
                    <thead><tr><th scope="col">Assembly / part</th><th scope="col">Visible</th></tr></thead>
                    <tbody><tr data-assembly="frame">
                        <th scope="row">Frame Assembly</th><td data-frame-toggle></td>
                    </tr></tbody>
                </table>
            </fieldset>
            <a href="content/reference/venture-delta/files/frame/26.webp">View the original Venture Delta frame image</a>`,
    };
}

async function bindPreview({ element, signal }) {
    try {
        const { mountFramePreview } = await import("./content/assets/frame-preview.mjs");
        if (!signal.aborted) return mountFramePreview(element, signal);
    } catch (error) {
        if (signal.aborted) return;
        console.warn("Could not start frame preview", error);
        element.querySelector("[data-view]").hidden = true;
        element.querySelector('[role="status"]').textContent =
            "3D preview unavailable. Try a browser with WebGL 2 or open the original frame image below.";
    }
}

export default function configure({ registerCodeBlock }) {
    registerCodeBlock({ name: "assembly-bom", render: renderBom, afterRender: bindBom });
    registerCodeBlock({ name: "assembly-preview", render: renderPreview, afterRender: bindPreview });
}
