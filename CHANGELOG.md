# Changelog

## Unreleased — grid click pulse
Added a short apricot ripple on primary mouse clicks on the exposed Studio grid. It travels at twice the button ripple speed, fades out in 350 ms and respects reduced motion.

## Unreleased — milestone 03
Separated DOM measurement, background fitting, Canvas 2D painting, motion and input. Added geometry tests for largest-first fitting, exclusion clearance, non-overlap and the fixed 6 px gap. Measured the apparent 1:8 background cells in Studio and frozen V7 and recorded the findings in [TESTING.md](TESTING.md#apparent-18-background-cells-5). The extraction matched all 16 V7 comparison frames pixel for pixel before the visual fixes. Studio now keeps glyph cells within their displays and hides the custom mobile rail while retaining native scrolling.

## Unreleased — milestone 02
Moved Studio’s V7 stylesheet, Canvas 2D runtime and JPEG artwork into native files. Studio uses the local static HTTP preview. The standalone V7 reference and its screenshot fixtures remain the regression baseline.

## Unreleased — milestone 01
Preserved the approved V7 source in `reference/v7.html` and added local preview, fixed-time desktop and mobile screenshots, browser interactions, and performance and accessibility audit tooling. Studio matched the approved HTML byte-for-byte at this milestone.

## 0.7.0 — V7 (approved 2026-11-24)
Renamed to Quiet Block Futurism. Added embedded 1:8 microcell typography without external clearance, and time-based scroll color interpolation. Preserves V6. Documentation package adds design tokens, AI map and acceptance criteria without changing approved HTML.

## V6
Default contrast +4; three divider types; retained and travelling construction sources; slower assembly; full-square scroll indicator; optical alignment; quieter cursor response; breathing room; unique construction ownership and progressive image reveal.

## V5
30px blocks, universal 6px gap across boundary subdivision; second-rightmost rail; semantic button deformation; subtle cursor pressure; lighter footer.

## V4
Progressive subdivision, slower block-to-line construction, shared canvas typography, three button styles, document-anchored scrolling and initial material scrollbar.

## V3
Lower contrast, calmer motion, corner subdivisions, replayable assembly, procedural imagery, countdown and writing, configuration controls. Earliest available standalone HTML is archive/interstitial.html.

## V2 (concept)
Dark charcoal and apricot palette; hybrid elastic/fluid motion; block-derived accents; attention orchestration and premium feature direction.

## V1 (concept)
Adaptive rounded-square background responding to content, spatial exclusion, accent flow and reusable material engine concept.
