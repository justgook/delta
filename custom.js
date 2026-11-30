// Stable IDs must match the named GLB groups when the assembly is exported.
const assemblies = [
    { id: "frame", name: "Frame Assembly", items: [] },
    { id: "lower", name: "Lower Assembly", items: [] },
    { id: "transmission", name: "Transmission Assembly", items: [] },
    { id: "upper", name: "Upper Assembly", items: [] },
    { id: "effector", name: "Effector Assembly", items: [] },
    { id: "heated-bed", name: "Heated Bed Assembly", items: [] },
    { id: "line-connection", name: "Line Connection", items: [] },
];

function renderBom({ helpers: { escapeHTML, escapeAttribute } }) {
    const filters = assemblies.map(({ id, name }) =>
        `<label><input type="checkbox" value="${escapeAttribute(id)}" checked> ${escapeHTML(name)}</label>`
    ).join("");
    const sections = assemblies.map(({ id, name, items }) => {
        const rows = items.map(({ name, quantity, notes = "" }) =>
            `<tr><td>${escapeHTML(name)}</td><td>${escapeHTML(String(quantity))}</td><td>${escapeHTML(notes)}</td></tr>`
        ).join("");
        const parts = rows
            ? `<table aria-label="${escapeAttribute(name)} parts"><thead><tr><th>Part</th><th>Qty</th><th>Notes</th></tr></thead><tbody>${rows}</tbody></table>`
            : "<p>No parts selected.</p>";
        return `<section data-assembly="${escapeAttribute(id)}"><h3>${escapeHTML(name)}</h3>${parts}</section>`;
    }).join("");
    return {
        className: "delta-bom",
        html: `<fieldset><legend>Show assemblies</legend>${filters}</fieldset>
            <p data-empty hidden>No assemblies enabled.</p>${sections}`,
    };
}

function bindBom({ element, signal }) {
    const filters = [...element.querySelectorAll('input[type="checkbox"]')];
    const sections = new Map([...element.querySelectorAll("[data-assembly]")]
        .map(section => [section.dataset.assembly, section]));
    const empty = element.querySelector("[data-empty]");

    element.addEventListener("change", ({ target }) => {
        if (!filters.includes(target)) return;
        sections.get(target.value).hidden = !target.checked;
        empty.hidden = filters.some(filter => filter.checked);
    }, { signal });
}

function renderPreview({ helpers: { escapeHTML } }) {
    const groups = assemblies.map(({ id, name }) =>
        `<li>${escapeHTML(name)} <code>${escapeHTML(id)}</code></li>`
    ).join("");
    return {
        className: "delta-preview",
        html: `<div class="delta-preview-status">
            <svg viewBox="0 0 120 104" width="100" height="87" aria-hidden="true" fill="none">
                <path d="M60 4 116 100H4Z M60 4v64 M4 100l56-32 56 32" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="60" cy="68" r="3" fill="currentColor"/>
            </svg>
            <strong>Awaiting assembly model</strong>
            <p>No GLB or interactive viewer is included in this setup.</p>
        </div>
        <ul class="delta-model-groups" aria-label="Planned GLB groups">${groups}</ul>`,
    };
}

export default function configure({ registerCodeBlock }) {
    registerCodeBlock({ name: "assembly-bom", render: renderBom, afterRender: bindBom });
    registerCodeBlock({ name: "assembly-preview", render: renderPreview });
}
