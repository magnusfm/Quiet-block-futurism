# Validation and acceptance criteria

## Baseline
The [frozen V7 HTML](reference/v7.html) comes from approved commit `c1a4fa0245ec382b01e7f4e4559120c6b4106d85`. Its SHA-256 is `614c1ea916313f72aa75252463f9e3e091da00c32784dbec5a736a4ac9f5005b`. Keep the snapshot and its expected hash fixed. Studio serves the extracted stylesheet, module and JPEG over the local preview. The frozen page uses the original V7 fixtures. Studio uses those fixtures for seven desktop frames and separate Studio fixtures for desktop Material and the eight mobile frames.

## Run geometry and browser checks

Use Node.js 22 and Python 3. From the checkout:

```sh
npm ci
npx playwright install chromium
npm run preview
```

Open [the live prototype](http://127.0.0.1:8000/) or [the frozen reference](http://127.0.0.1:8000/reference/v7.html). In another terminal:

```sh
npm run test:geometry
npm test
QBF_TEST_REFERENCE=1 npm test
npm run test:audit
```

`npm run test:geometry` exercises the pure background fitter across the Lab size range. It checks largest-first fitting, clearance, non-overlap, the fixed 6 px gap and the 1:4 pitch floor.

`npm test` verifies reference integrity, compares Studio against the expected screenshots and exercises Studio-specific regressions. `QBF_TEST_REFERENCE=1 npm test` exercises the frozen URL with the original expectations. For an approved Studio visual change, `npm run test:capture -- --studio` regenerates the separate Studio fixtures. Keep the V7 fixtures fixed.

The captures use Playwright 1.61.0 and bundled headless Chromium 149.0.7827.55 on Linux Mint 22.3 x86-64. Viewports are 1440 × 900 desktop and 390 × 844 touch/mobile emulation, both DPR 1. The host used system font fallbacks. Recordings from other font or browser environments can differ. A test-only clock drives Canvas and inline reveals in fixed 16 ms steps. A fixture stylesheet disables native CSS interpolation and hides the transient DOM click pulse for screenshots. Frames include construction at 32 ms and 3008 ms, the settled hero at 5600 ms, the material display, Lab, default and confirmed actions, and the footer. The comparator permits a maximum delta of 2 per color channel on at most 0.25% of pixels for compositing rounding and saves any failing frame under `test-results/`.

Interaction checks cover a grid click pulse after scrolling, its decay and reduced-motion behavior, replay and pause, Lab updates and reset, pointer and keyboard scroll rail, active navigation class, touch action feedback, reduced-motion startup, and countdown restart. The mobile action flow checks that startup requests stay on the preview origin and that demo actions initiate zero requests. It also checks for page errors.

## Milestone 03 verification

- Before the visual fixes, geometry passed 3/3 and both browser suites passed 8/8. The mechanical extraction matched all 16 V7 PNGs pixel for pixel.
- In the live browser at 1594 × 1261, replay hid and rebuilt the hero, then fully revealed the artwork. All five Lab inputs updated and reset, pause and resume worked, and the rail reached the footer and returned to the top via keyboard. Native scrolling updated the rail at desktop width and at 390 × 844. No horizontal overflow at the 390 px check. The desktop browser log showed no warnings or errors.
- The owner brought [#4](https://github.com/magnusfm/quiet-block-futurism/issues/4) forward. Studio hides the painted and interactive rail at 700 px and below and for a coarse primary pointer without hover. Native scrolling was exercised in the live browser at 320 and 390 px. Emulated touch swipes over the former rail column scrolled at 320 × 844, 390 × 844 and 844 × 390. The desktop rail reached the footer and returned to the top.
- Studio-specific browser checks verify glyph containment during construction and at rest at 320, 390 and 1440 px, including minimum and maximum Lab sizes. They also check that the mobile rail has no focus target or accent tile and that wheel scrolling works.
- Against the original V7 fixtures, the desktop Material changes are confined to the embedded display. All eight mobile fixture changes are confined to the former rail column at the sampled offsets. For those nine frames Studio has separate expectations. Physical devices, other browser engines and performance remain unverified.

### Apparent 1:8 background cells (#5)

Instrumented Canvas 2D `roundRect()` calls with a fixed 16 ms animation clock on both Studio and frozen V7. At DPR 1, sampled the Experience, Material, Lab, Actions and footer views during construction (about 3.0 and 4.2 seconds) and after settling (about 5.6 seconds). Viewports were 1440 × 900, 390 × 844 and 320 × 844. Defaults were block 30 px, clearance 1.0×, flow 8%, contrast 4 and accent `#efb58c`. Checked the 14 px and 44 px block settings at rest in Material as well.

| Sample with defaults | Observed draw path in V7 | Cell width and spacing |
| --- | --- | --- |
| Experience, 390 × 844, 3008 ms and 5616 ms | Background `drawTile()` by a content exclusion | 3 px squares at x = 3 and 12 px in the same row. Document y ≈ 236.866 px. The 9 px pitch leaves a 6 px horizontal gap. |
| Lab, 390 × 844, about 3.0 s and 5.6 s | Background `drawTile()` | 3 px squares at x = 3 and 12 px in the same row. Document y ≈ 2198.853 px. |
| Material, 1440 × 900, 5632 ms | Glyph `drawEmbedded()` | 3.24 px squares at x = 792.63 and 797.13 px. Document y = 1584.63 px. The 4.5 px pitch leaves a 1.26 px gap. |
| Material, 390 × 844, 5632 ms | Legacy glyph `drawPixels()` | Clock 3.51 px wide on a 4.5 px pitch. Wording 1.755 px wide on a 2.25 px pitch. |

Both pages produced the same candidate background squares during construction and at rest. Fluid displacement can shift individual squares slightly from their nominal lattice positions. At the smallest Lab block setting the 20 px parent pitch yields a nonpositive quarter-cell width, so the smallest visible background square is 4 px on a 10 px pitch. At the largest setting, quarter cells are 6.5 px wide on a 12.5 px pitch.

The owner located the marks around element corners, including the space directly above “01 / Living material.” With the page at the top, both Studio and V7 draw a row of 3 px background squares across the label’s upper exclusion at 3008 ms and 5616 ms. At 1440 × 900, two neighboring squares start at x = 156 and 165 px on y ≈ 290.825 px. With fluid displacement at 0%, the row is at y = 291 px and the x coordinates are identical. At 390 × 844, the corresponding row starts at x = 30 and 39 px on y ≈ 236.866 px. The 9 px pitch identifies quarter-pitch background fitting. The geometry test covers the depth limit even at a Lab size where an eighth-pitch cell would have positive width.

A separate issue was present in Material at rest. The 1:8 embedded glyph grid snapped independently of the DOM display box. Before the fix both pages painted past that box at 320, 390, 768 and 1440 px widths with default Lab settings. At 390 × 844 and 9600 ms, the rightmost glyph paint edge is x = 251.37 px while the display box ends at x = 240 px. With scrollY = 1472 px, the lowest glyph paint edge is y = 435.37 px in the viewport and the display box ends at y ≈ 428.42 px. At 320 px, glyph paint starts at x = 0.63 px while the DOM box starts at x = 24 px. This spill comes from `drawEmbedded()` and is distinct from the Experience corner cells.

Studio now sizes and positions the embedded display and its Canvas cells from the same parent-grid rectangle inside the Material panel. It keeps two rows with 1:8 internal pitch and uses fewer parent columns when space is limited. Legacy glyph origins and destinations stay inside their own measured displays. [#5](https://github.com/magnusfm/quiet-block-futurism/issues/5) remains open for owner review.

## Milestone 01 observations

- Desktop and 390 px mobile frames preserve the quiet grid, apricot accent, animated assembly, material displays, and responsive change from two columns to one. At 390 px the hero artwork extends below the first viewport and the highlighted rail cells intersect body copy in the Material section. The desktop header uses small navigation labels. Document widths matched the viewport at 1440, 390, and 320 px during the layout audit.
- Keyboard focus reaches the skip link first. Activation navigates to `#experience` and leaves `activeElement` on `BODY`. The detected active navigation item lacks `aria-current`, and the Outline button acquires `aria-pressed` only after activation.
- axe-core 4.11.4 reported one moderate rule violation in all three viewport profiles: the scroll rail is outside a landmark. It flagged some hero text for manual contrast review because it could not resolve the backdrop. Color contrast and screen reader behavior remain unverified.
- Reduced motion skips assembly and suppresses the action pulse, while the displayed countdown continues to update. With scripts disabled, the hero heading remains visible, but the display has no readable countdown or text fallback.

### Performance sample

`npm run test:audit` writes compressed Chromium performance traces and `audit.json` to `test-results/`. The recordings use real time and run for 8.5 s from navigation, with startup through 5.4 s and idle sampling from 6 s. They include tracing overhead. Open the traces in the Chrome DevTools Performance panel.

| Headless Chromium profile | Startup frame interval p95 / max | Idle frame interval p95 / max | V7 frame callback median / p95 |
| --- | ---: | ---: | ---: |
| Desktop | 16.7 / 33.4 ms | 16.8 / 16.8 ms | 2.19 / 2.67 ms |
| Mobile emulation | 16.7 / 16.8 ms | 16.8 / 16.8 ms | 0.72 / 1.07 ms |

The traces recorded 511 V7 frame callbacks per profile, including continuous work after assembly ended. The Long Tasks API recorded no tasks over its 50 ms threshold during these samples. Host: Linux Mint 22.3, Intel Core i5-12400, no CPU or network throttling. These are single desktop-host lab samples. Physical phones, other browser engines, foreground interaction performance, and production performance remain unverified.

## Manual checks
1. Open the Studio preview at desktop width and 390px mobile width. Check for unexpected horizontal overflow or clipped essential text.
2. Replay construction: source blocks travel or remain; stretch, contract and reveal text/image; settles at about 5.4 seconds.
3. Confirm defaults: block 30, contrast 4, clearance 1.0, flow 8%, accent #efb58c. Alter controls and reset.
4. Inspect boundary subdivisions: largest fitting first, 6px consistent gap, no fully fitting parent needlessly subdivided.
5. Scroll slowly and rapidly: main grid remains document-anchored; second-rightmost rail transfers accent without a moving dot. Inspect abrupt jumps separately.
6. Test rail click, drag, arrows, Page Up/Down, Home/End and focus visibility.
7. Inspect embedded microcell display: no external gap, 6×2 parent cells on sufficiently wide viewport, countdown and FORM text. Check narrower layouts for clipping.
8. Test all three buttons: local pulse; outline toggles; solid changes to Sent ✓ and dark/apricot state; hollow acknowledges temporarily. No external requests.
9. Check cursor pressure: gentle near slow pointer, diminished at high velocity; no deformation over controls or touch.
10. Check dividers, footer, image, and ordinary text readability. Enable reduced motion and verify construction is skipped and interaction remains functional.
11. Inspect console for errors and profile rendering; 60 FPS is a target, not a proven benchmark.

## Documentation checks
Validate YAML front matter and JSON; ensure local references exist. When available run `npx @google/design.md lint DESIGN.md` and review warnings rather than assuming conformance. Decorative material contrast is intentionally low; text/control contrast requires separate accessibility verification.
