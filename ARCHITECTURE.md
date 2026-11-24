# Architecture — QBF Studio

## Runtime

[`index.html`](index.html) contains semantic markup, a pointer-transparent and aria-hidden Canvas 2D (`#field`), and a rail input element. [`styles/studio.css`](styles/studio.css) supplies layout and styles. [`src/studio.js`](src/studio.js) wires the native modules together, manages layout invalidation and schedules frames with `requestAnimationFrame`. The canvas covers the viewport and caps device pixel ratio at 2.

Studio runs over static HTTP and loads [`assets/material-study.jpg`](assets/material-study.jpg) on the same origin. The frozen [`reference/v7.html`](reference/v7.html) is a standalone document with its styles, runtime and artwork inline.

## Spatial awareness and subdivision

[`src/layout.js`](src/layout.js) measures DOM bounds in document coordinates. It uses Range rectangles for heading and paragraph lines, expands them by the configured clearance, and measures construction parts, accents, dividers and glyph regions. Resize, ResizeObserver, font readiness, replay and Lab changes can invalidate the measurements. Scrolling projects document positions into the viewport by subtracting scroll offset.

[`src/lattice.js`](src/lattice.js) fits visible squares against the exclusion rectangles without DOM or canvas access. It visits the largest fitting cell first, splitting an obstructed parent into four half-pitch children up to depth two. At each level the visible width is pitch minus 6 px and the inset is 3 px on all sides. At narrow Lab pitches a quarter cell with nonpositive width is skipped. These rules govern fitted geometry before motion applies local displacement.

[`src/material.js`](src/material.js) paints the fitted background, the rail and dividers, construction blocks, accents and glyphs in that order. It clips to the viewport, using the same document grid origin as the measured scene.

## Construction

[`src/motion.js`](src/motion.js) manages replay and motion state. `assignSources()` reserves source cells for foreground parts, avoiding the rail and shifting roughly one third of sources by deterministic offsets. The renderer skips owned background cells during construction. Motion interpolates each part from its source center to its DOM bounds, including its stretch, contraction and reveal progress. Studio applies opacity, image clipping and blur from the same progress. Offscreen content follows the initial construction timeline.

## Information surface

[`src/glyphs.js`](src/glyphs.js) owns the 5×7 bitmaps and both glyph paths on the shared canvas. Layout gives the embedded DOM display and its renderer the same document-aligned rectangle inside the Material panel. The rectangle holds up to six parent columns and always has two parent rows, with 1:8 internal pitch and 72% visible microcell width. The legacy clock and writing paths halve their starting 1:4 glyph pitch as needed to fit their hosts. Glyphs travel from parent centers bounded by their display during construction, and motion state drives color interpolation, the 60-second countdown and the writing sequence.

## Scroll rail

The lattice derives the second-rightmost full column. The renderer paints it in document rows, and motion smooths the viewport-relative progress target with an 85 ms time constant. Jumps over three rows snap to the target. The rail input maps pointer and keyboard events to native scrolling and exposes scroll progress via `aria-valuenow`. Studio hides both the painted rail and its input at widths of 700 px and below and for coarse primary pointers without hover. Native scrolling remains available. See [#4](https://github.com/magnusfm/quiet-block-futurism/issues/4).

## Interaction and configuration

[`src/input.js`](src/input.js) binds Studio controls and owns Lab values, pointer targets and pulse events. Grid clicks and material buttons use the same document-anchored Canvas ripple with separate timings. Pointer speed attenuates pressure. Touch and pointer movement over controls do not trigger pressure. Motion computes flow displacement, pointer smoothing and pulse strength. Lab input synchronizes CSS colors and readouts, then invalidates layout. `TOKENS.json` documents the defaults.

## Technical debt

Continuous rendering and repeated rectangle intersection tests may be expensive. Some frame-based interpolation remains refresh-rate dependent. Grid subdivision topology changes can snap. Construction and accent ownership are separate. Reduced motion needs a broader countdown and event-feedback audit. CSS layers still contain declarations from earlier iterations. See [ROADMAP.md](ROADMAP.md) for later work.
