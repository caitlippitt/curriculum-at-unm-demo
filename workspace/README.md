# Atlas visual workspace

The workspace loads the verified Atlas v4 Private Master ZIP already in use. Only application code is deployed; no catalog export, private requirement text, saved edits, raw records, or screenshots are included.

## Review and use
Open the existing `/workspace/` address, refresh, and select Open Atlas or Open saved workspace. The three sections are Landscape, Connections, and Design & Review. All campuses are the default. Use Edit content to modify headings, theme, optional resource link, and profile section order/visibility. Apply changes and use Save edits. Workspace options controls encrypted local persistence. Keep the original ZIP and passphrase.

## Maintenance
- `visual-model.js`: data schema adapter, campus/portfolio scope, course-reference indices.
- `visual-guidance.js`: retained generic checklist definitions.
- `visual-app.js`: DOM renderer, charts, profile navigation, contextual guidance and settings.
- `visual.css`: responsive shared design.
- `workspace.js`, `bridge.js`, `index.html`, `style.css`: existing pinned archive loader, isolated iframe and local settings workflow.

The original 15-page package is unchanged. The new visual interface replaces the root view at runtime; optional planning tools remain accessible and use a compact common header.

## Validation and limits
Chromium local tests executed at 1440 and 390 px against the exact v4 records: all-campus overview, college to department, program requirements, course profile, relationships, tailored guidance, branch history, editorial changes, abbreviation search. No JS errors, horizontal overflow or unnamed controls in the tested views. Node Web Crypto archive verification accepted the original 73 site files (15 pages), and rejected a modified ZIP. Browser navigation to a served preview was blocked in the test environment; verify real GitHub Pages behavior, persistent saving and assistive technology manually. Course records remain provisional, unresolved source fields remain flagged, and the public root website is unchanged.

Official review guidance: https://registrar.unm.edu/faculty--staff-resources/index.html
