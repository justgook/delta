---
title: Wiki Development
status: reference
---

# experiment.DELTA

Project wiki built with [justgook/wiki](https://github.com/justgook/wiki).

- `make serve` — local preview at http://localhost:8080.
- `make validate VALIDATE_FLAGS=--strict` — validate content and links (Node.js 22+).
- `make build` — package the site in `.wiki-dist/`.

Markdown lives in the repository root, `assembly/`, and `reference/venture-delta/`. Update `_sidebar.md` to add a page, `custom.css` to change the theme, and the `assemblies` list in `custom.js` to add BOM items or change assembly groups. The same group IDs are reserved for the future GLB; keep them stable after assets are exported.

## Upstream archive

- `.upstream/micromake-fab0644.tar.gz` is an unmodified archive of the tracked upstream tree at [commit `fab0644`](https://github.com/micromake/micromake.github.io/tree/fab064438fbcfcf2625a99e9c2b067d46c7ee55b). It contains the original Chinese Markdown, media, models, and site configuration. Extract it with `tar -xzf .upstream/micromake-fab0644.tar.gz` in a scratch directory (use the full archive path there).
- `.upstream/english/` holds the saved English landing page, eight original chapter HTML responses, and four English-only introduction images. The raw captures are not served in the wiki build.
- `assembly/` and `reference/venture-delta/` contain the migrated English guide. The Markdown keeps the original text with local links and Markdown callouts. The `files/` subtree holds the upstream downloads and illustrations without conversion.

No clear redistribution license was found for the printer manual or models. The upstream license page names Zensical, not Micromake’s printer materials. Keep this archive private until permissions are confirmed. The Pages workflow is disabled unless the repository variable `PUBLISH_WIKI` is explicitly set to `true`; there is no remote or deployment configured here.
