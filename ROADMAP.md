# Roadmap

The V7 visual direction is approved. These are proposed improvements, not implemented claims.

## P0 — preserve and validate
- Cross-browser/mobile rendering, scroll and reduced-motion regression checks.
- Profile 60 FPS target on representative desktop and mobile devices; reduce drawing when idle and offscreen.
- Audit semantic equivalents for canvas typography and scrollbar discoverability.
- Improve rail behavior on rapid scroll jumps if testing shows discontinuity.

## P1 — material engine
- Stable lifecycle IDs for every parent and child block; animated split/merge with ownership and collision constraints.
- Unify foreground construction, accents and microcell assignments with the same source registry.
- True tile-by-tile image reconstruction rather than clipping proxy.
- Extract material engine, theme tokens and component contracts into modules without changing visual baseline.
- Responsive microcell layout that preserves all characters at narrow widths.

## P2 — reusable system
- Persistent cross-page material transitions; attention priority manager; velocity-independent simulation; optional WebGL only after profiling.
- Theme presets and token-driven runtime; visual regression fixtures; publish package/docs and optional hosted demo after owner approval.

## Decisions pending
License, public/private visibility beyond initial private recommendation, hosting, module API and supported browser matrix. Do not assume approval for these.
