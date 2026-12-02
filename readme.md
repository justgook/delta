---
title: Wiki Development
status: reference
---

# Raven Delta

Project wiki built with [justgook/wiki](https://github.com/justgook/wiki).

- `make serve` — local preview at http://localhost:8080.
- `make validate VALIDATE_FLAGS=--strict` — validate content and links (requires rsync and Node.js 22+).
- `make build` — package the site in `build.nosync/wiki-site/` (requires rsync and Node.js 22+).
- `make manual-prototype` — render the Typst sample to `build.nosync/bed-mount-prototype.pdf`.
- `make clean` — remove `build.nosync/`, including the local wiki engine and npm dependencies, without removing committable documentation assets.
- `make doc-assets` — refresh the checked-in Three.js bundle, license, corner STLs, DXF-derived fixing plate previews, and the heated-bed plate DXF (requires npm and OpenSCAD when their outputs need regenerating; neither is needed to serve or build). On macOS, set `OPENSCAD=/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD` if it isn’t on your PATH.
- `node --test .tools-src/frame-model.test.mjs` — check the frame group counts and geometry.

Markdown lives in the repository root, `assembly/`, and `reference/venture-delta/`. Update `_sidebar.md` to add a page, `custom.css` to change the theme, and the TSV block in `bom.md` to add or update parts. Use an ISO/DIN designation plus size when known (for example, `ISO 4762 M4×10`); otherwise use a descriptive `snake_case` part ID. Use that ID as the base name for new print files; add `[a]_` for an accent and `_xN` for a fixed quantity. Encode the brackets as `%5Ba%5D` in links. A part ID can repeat across assemblies, with one row per part and assembly. Use an assembly ID from `custom.js` and `print` or `hardware` as the part type. Sources can be local `content/STL/<assembly>/` paths to the named STL or DXF, `content/STL/skirts/` paths for upper and lower skirts, HTTPS links, `guide` for the assembly instructions, or `—` when unavailable. Shared skirt filenames give the total print count; BOM quantities are per assembly. Keep the assembly IDs and top-level 3D groups aligned. The frame’s provisional dimensions and reusable profiles live in `assets/frame-model.mjs`; its viewer lives in `assets/frame-preview.mjs`.

## Project layout

- `STL/<assembly>/` contains printable STLs and related fabrication files, including the upper and lower fixing plate DXFs and the frame corners’ OpenSCAD sources. Filenames use the BOM part IDs; STL files also carry Voron-style color and quantity markers. Assembly folder names match the assembly IDs; `STL/skirts/` holds both upper and lower skirt parts.
- `assets/` contains the 3D viewer and its dependencies, not fabrication files.
- `assembly/` contains the current build manuals. The original Venture Delta instructions and illustrations remain the working reference while the Raven Delta manuals evolve.

## Upstream archive

- `.upstream/micromake-fab0644.tar.gz` is an unmodified archive of the tracked upstream tree at [commit `fab0644`](https://github.com/micromake/micromake.github.io/tree/fab064438fbcfcf2625a99e9c2b067d46c7ee55b). It contains the original Chinese Markdown, media, models, and site configuration. Extract it with `tar -xzf .upstream/micromake-fab0644.tar.gz` in a scratch directory (use the full archive path there).
- `.upstream/english/` holds the saved English landing page, eight original chapter HTML responses, and four English-only introduction images. The raw captures are not served in the wiki build.
- `assembly/` and `reference/venture-delta/` contain the migrated English guide. The Markdown keeps the original text with local links and Markdown callouts. The `files/` subtree holds the original illustrations and wiring PDF. The part files were moved to `STL/` and renamed; the shared middle skirt mesh was repaired. See [[Reference/Venture Delta/Downloads|Drawings & Downloads]] for DXF provenance.

No clear redistribution license was found for the printer manual or models. The upstream license page names Zensical, not Micromake’s printer materials. Keep this archive private until permissions are confirmed. The Pages workflow is disabled unless the repository variable `PUBLISH_WIKI` is explicitly set to `true`; there is no remote or deployment configured here.
