# Architecture — QBF Studio

## Runtime
[`index.html`](index.html) contains the semantic markup and a fixed viewport-sized Canvas 2D (`#field`). The canvas is pointer-transparent and aria-hidden. An invisible interactive rail DOM element captures input. [`styles/studio.css`](styles/studio.css) supplies layout and styles, and [`src/studio.js`](src/studio.js) runs the V7 canvas rendering, motion and interactions as one native JavaScript module. Rendering uses `requestAnimationFrame` and caps device pixel ratio at 2.

Studio runs over static HTTP and serves the original artwork from [`assets/material-study.jpg`](assets/material-study.jpg) on the same origin. The frozen [`reference/v7.html`](reference/v7.html) remains a standalone document with its styles, runtime and artwork inline.

## Spatial awareness and subdivision
`bounds()` converts client rectangles to document coordinates; `lines()` uses Range rectangles for headings and paragraphs. `read()` creates exclusion zones, construction parts, accents, dividers and microcell bounds, then assigns sources. ResizeObserver and control changes invalidate layout. `drawTile()` tests a visible square against exclusions, rendering it if it fits or recursively splitting its pitch to depth 2. Visible dimensions equal pitch minus 6px. This is geometry-driven subdivision, not animated split/merge identity tracking. Scroll rendering subtracts scrollY; it does not normally remeasure zones per scroll.

## Construction
`assignSources()` reserves unique grid coordinates for foreground parts, excludes the rail, and offsets roughly one third with deterministic angular offsets. `owners` prevents duplicate source tiles during build. `drawConstruction()` interpolates source center to content center, stretches dimensions, contracts slightly and reveals DOM text. Images resolve via clipping and blur. `drawAccents()` independently interpolates accents from source coordinates. Persistent identity is limited to construction ownership, not a universal material lifecycle. Offscreen content participates in the initial time sequence, not a new build every time it scrolls into view.

## Information surface
`glyphs` defines 5×7 bitmaps. `drawPixels()` draws legacy clock and writing regions; `drawEmbedded()` draws a 6×2 parent-cell region with 1:8 pitch and 72% visible microcell width. The embedded region snaps to the lattice and may shrink to fewer columns at narrow widths. `pixelStates` interpolates active colors. Timer is a 60-second countdown; text FORM appears progressively. No external action or clock synchronization is required.

## Scroll rail
`positionRail()` derives the second-rightmost full grid column. `frame()` draws that column in the main canvas using document row coordinates and a viewport-relative normalized progress target. `railContinuous` uses elapsed-time exponential damping (85ms time constant) and a smooth distance-based color transfer. Large jumps over three rows snap the filtered position; this may still cause visible discontinuities. `scrollRail()` maps pointer position to native document scroll; keyboard handles arrows, Page Up/Down and Home/End. The hidden DOM rail is an input surface only, not a separately rendered visual overlay.

## Interaction and configuration
Pointer speed attenuates local pressure; buttons, anchors, inputs, touch and rail are excluded. `drawTile()` adds small repulsion and transient button ripple. CSS keyframes deform buttons, and click delegation updates their state and feedback. `config` holds size, clearance, flow, contrast, accent. `update()` synchronizes CSS color variables, labels and dirty state. TOKENS.json documents these defaults; it is not a runtime import.

## Technical debt
Continuous rendering and repeated rectangle intersection tests may be expensive. Some frame-based interpolation remains refresh-rate dependent. Grid subdivision topology changes can snap; construction and accent ownership are not unified. Reduced-motion mode should be audited for countdown and event feedback. CSS layers retain superseded declarations from earlier iterations; refactor only with visual regression coverage. See ROADMAP.md.
