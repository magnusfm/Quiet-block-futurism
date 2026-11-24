# Validation and acceptance criteria

## Baseline
The [frozen V7 HTML](reference/v7.html) comes from approved commit `c1a4fa0245ec382b01e7f4e4559120c6b4106d85`. Its SHA-256 is `614c1ea916313f72aa75252463f9e3e091da00c32784dbec5a736a4ac9f5005b`. Keep the snapshot and its expected hash fixed. Studio serves the extracted stylesheet, module and JPEG over the local preview. Both pages use the same V7 screenshot fixtures.

## Run the browser baseline

Use Node.js 22 and Python 3. From the checkout:

```sh
npm ci
npx playwright install chromium
npm run preview
```

Open [the live prototype](http://127.0.0.1:8000/) or [the frozen reference](http://127.0.0.1:8000/reference/v7.html). In another terminal:

```sh
npm test
QBF_TEST_REFERENCE=1 npm test
npm run test:audit
```

`npm test` verifies reference integrity and compares the living demo against the checked-in screenshots. `QBF_TEST_REFERENCE=1` runs the same browser checks directly against the frozen URL. `npm run test:capture` regenerates the V7 fixture PNGs from the frozen page only. Review any regenerated images before replacing the checked-in baseline.

The captures use Playwright 1.61.0 and bundled headless Chromium 149.0.7827.55 on Linux Mint 22.3 x86-64. Viewports are 1440 × 900 desktop and 390 × 844 touch/mobile emulation, both DPR 1. The host used system font fallbacks. Recordings from other font or browser environments can differ. A test-only clock drives Canvas and inline reveals in fixed 16 ms steps. A fixture stylesheet disables native CSS interpolation and hides the transient DOM click pulse for screenshots. Frames include construction at 32 ms and 3008 ms, the settled hero at 5600 ms, the material display, Lab, default and confirmed actions, and the footer. The comparator permits a maximum delta of 2 per color channel on at most 0.25% of pixels for compositing rounding and saves any failing frame under `test-results/`.

Interaction checks cover replay and pause, Lab updates and reset, pointer and keyboard scroll rail, active navigation class, touch action feedback, reduced-motion startup, and countdown restart. The mobile action flow checks that startup requests stay on the preview origin and that demo actions initiate zero requests. It also checks for page errors.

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
