# QBF — AI navigation map

Start with this file and AGENTS.md. Load only the files necessary for the task.

## Authority and status
DESIGN.md = approved design intent. reference/v7.html = frozen approved V7 source. index.html = living Studio entry point. TOKENS.json = snapshot of defaults, not dynamically imported by the demo. ARCHITECTURE.md = implementation details. ROADMAP.md = milestone sequence and status. If code and intent disagree, report the discrepancy; do not silently change either.

## Task router
| Task | Read first | Then inspect |
|---|---|---|
| Theme or typography | DESIGN.md → Colors / Typography | TOKENS.json; styles/studio.css `:root`, `h1`, `h2`, `.mono`; src/studio.js `update()` |
| Geometry, subdivision, clearance | DESIGN.md → Layout / Shapes | `read()`, `lines()`, `fits()`, `drawTile()` |
| Build choreography | DESIGN.md → Motion | `replay()`, `assignSources()`, `drawConstruction()`, `phase()` |
| Image or accents | DESIGN.md → Components | assets/material-study.jpg; `drawConstruction()`, `drawAccents()`, `dividerAt()` |
| Scrollbar | ARCHITECTURE.md → Scroll rail | `positionRail()`, `frame()`, `scrollRail()` |
| Microcell typography | DESIGN.md → Typography | `glyphs`, `drawPixels()`, `drawEmbedded()`, `#embedded` |
| Cursor and buttons | DESIGN.md → Motion / Components | pointermove handler, `drawTile()`, delegated click handler |
| Responsive layout | DESIGN.md → Layout | styles/studio.css media queries, `rebuild()`, `read()` |
| Regression checks | TESTING.md | index.html, then ROADMAP.md |
| Previous design decisions | CHANGELOG.md | archive/ and assets/ |

## Runtime map
[`index.html`](index.html) contains the Studio DOM, including the Canvas 2D element and rail input. DOM anchors: `#experience`, `#material`, `#lab`, `#actions`, `#footer`, `#field`, `#rail`, `#clock`, `#embedded`. The functions in the task router live in [`src/studio.js`](src/studio.js). Studio loads [`styles/studio.css`](styles/studio.css) and [`assets/material-study.jpg`](assets/material-study.jpg) from the local static preview.

## Dependency flow
Semantic DOM → measured document bounds → clearance zones → recursive tile fitting → material drawing. Construction sources and attention accents → canvas; pointer and scroll events → local rendering state. Controls → config → invalidated geometry. Read ARCHITECTURE.md for caveats.

## File tree
Root docs describe the system. `reference/` holds frozen V7; `tests/` holds the browser checks, screenshot fixtures and audit tools. `archive/` contains V3 through V6. No backend or build pipeline. V1/V2 were conceptual studies; no standalone files are available for those versions.
