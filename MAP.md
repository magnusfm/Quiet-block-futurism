# QBF — AI navigation map

Start with this file and AGENTS.md. Load only the files necessary for the task.

## Authority and status
DESIGN.md = approved design intent. reference/v7.html = frozen approved V7 source. index.html = living Studio entry point. TOKENS.json = snapshot of defaults, not dynamically imported by the demo. ARCHITECTURE.md = implementation details. ROADMAP.md = milestone sequence and status. If code and intent disagree, report the discrepancy; do not silently change either.

## Task router
| Task | Read first | Then inspect |
|---|---|---|
| Theme or typography | DESIGN.md → Colors / Typography | TOKENS.json, styles/studio.css, src/input.js `updateLab()`, src/palette.js |
| Geometry, subdivision, clearance | DESIGN.md → Layout / Shapes | src/layout.js `measureLayout()`, src/lattice.js `forEachBackgroundCell()`, tests/lattice.test.mjs |
| Build choreography | DESIGN.md → Motion | src/motion.js `assignSources()` and `constructionPose()`, src/material.js `drawConstruction()`, src/studio.js `revealContent()` |
| Image or accents | DESIGN.md → Components | assets/material-study.jpg, src/material.js `drawConstruction()`, `drawAccents()` and `drawLattice()` |
| Scrollbar | ARCHITECTURE.md → Scroll rail | src/lattice.js `railColumn()`, src/motion.js `updateRailRow()`, src/input.js `scrollRail()` |
| Microcell typography | DESIGN.md → Typography | src/glyphs.js `drawPixels()` and `drawEmbedded()`, TESTING.md → Apparent 1:8 background cells |
| Cursor and buttons | DESIGN.md → Motion / Components | src/input.js event handlers, src/motion.js `tileDisplacement()` and `pulseStrength()` |
| Responsive layout | DESIGN.md → Layout | styles/studio.css media queries, src/studio.js `resize()`, src/layout.js `measureLayout()` |
| Regression checks | TESTING.md | tests/browser.mjs, tests/v7.test.mjs, tests/lattice.test.mjs |
| Previous design decisions | CHANGELOG.md | archive/ and assets/ |

## Runtime map

[`index.html`](index.html) contains the Studio DOM, including the Canvas 2D element and rail input. DOM anchors include `#experience`, `#material`, `#lab`, `#actions`, `#footer`, `#field`, `#rail`, `#clock`, and `#embedded`. [`src/studio.js`](src/studio.js) coordinates measurement, motion, painting and content reveal. Studio loads [`styles/studio.css`](styles/studio.css), the native modules and [`assets/material-study.jpg`](assets/material-study.jpg) from the local static preview.

## Dependency flow

Semantic DOM → measured document bounds → construction exclusions → largest-first lattice fitting → Canvas 2D painting. Input supplies configuration, pointer targets and pulses. Motion supplies construction poses, displacement and rail interpolation. Glyph displays have their own fitting and painting path on the shared canvas. See [ARCHITECTURE.md](ARCHITECTURE.md) for the module boundaries.

## File tree
Root docs describe the system. `reference/` holds frozen V7; `tests/` holds the browser checks, screenshot fixtures and audit tools. `archive/` contains V3 through V6. No backend or build pipeline. V1/V2 were conceptual studies; no standalone files are available for those versions.
