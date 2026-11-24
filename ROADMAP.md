# QBF Core — development roadmap

Status: milestone 01 is complete. V7 / 0.7.0 remains the approved visual reference; the current root index.html is unchanged. The goal is a production-ready, framework-independent, configurable material design system, usable from ordinary HTML and by coding agents. Astro and other framework adapters are explicitly out of scope until the core is proven.

## Working method

- One repository, main only. No feature branches, pull requests, forced pushes or history rewriting. One focused commit per completed milestone below; commit documentation and tests with the corresponding implementation. Revert a faulty commit rather than rewrite history.
- Each milestone must leave a runnable demo. Verify locally before committing; distinguish automated checks, manual browser checks and unverified device tests. If a gate is blocked, record it rather than claiming completion.
- Preserve the exact approved V7 source and capture reproducible reference frames before changing its behavior. Separate mechanical extraction from intentional design changes; do not perform a wholesale rewrite.
- Read AGENTS.md, MAP.md and DESIGN.md. Update DESIGN.md and tokens together when approved visual rules change, MAP.md and ARCHITECTURE.md when structure changes, and CHANGELOG.md for significant changes.
- Keep the tooling small: native HTML, CSS, JavaScript modules, Canvas 2D, npm scripts and browser automation for tests. Add TypeScript/checkJs or a lightweight bundler only when useful; no application framework or GPU rewrite by default.

## Non-negotiable design rules

- Material adapts to semantic content; largest fitting cell first. Background lattice uses 1:1, 1:2 and 1:4 pitch only (maximum subdivision depth 2). At V7 defaults: 36px pitch, 6px fixed boundary gap, visible widths 30px, 12px and 3px. Never generate 1:8 background cells.
- 1:8 pitch is exclusive to block-based glyph typography and its transitions; proportional microcell gap is intentional. Existing legacy glyph rendering may be preserved during extraction, then evaluated as part of the typography milestone.
- Preserve the distinctive construction, block deformation, meaningful accents, anchored grid, integrated scroll rail, material typography and quiet resting state. Do not replace these with generic particles or CSS approximations.
- Refine spacing, hierarchy, typography rhythm, alignment, navigation, touch targets, focus, mobile layout and readability intentionally. Keep content accessible independently of Canvas, including when scripts fail or reduced motion is requested.
- Expose colors, fonts, density, radius and motion controls through validated tokens/configuration shared by CSS and Canvas. Keep the existing dark/apricot preset as the reference; light mode is a separate preset.

## Commit sequence

The owner accepted the milestone 01 baseline with the V7 findings documented in [TESTING.md](TESTING.md). Milestones 02–10 are pending.

| ID | Proposed commit message | Scope and completion gate |
|---|---|---|
| 01 | test: preserve V7 and establish regression baseline | Immutable V7 snapshot; deterministic animation clock/fixtures where feasible without altering the snapshot; desktop/mobile screenshots and interaction checks; record initial performance traces and known failures. |
| 02 | refactor: extract native styles and runtime modules | Move CSS, script and embedded asset into modules and assets; retain original markup/behavior; compare fixed-time frames, scroll and controls with V7. No intentional visual changes. |
| 03 | refactor: isolate geometry and material rendering | Separate DOM measurement, lattice fitting, renderer, motion and input/state; add geometry tests including max depth 2, fixed gap, largest-first fitting and no overlap. Preserve choreography and document-anchored coordinates. |
| 04 | feat: unify tokens and configurable theme presets | Single runtime token source; derive CSS variables and Canvas palette from it; validate configuration and contrast; dark preset matches reference; test light preset, fonts, accent, dimensions and reduced motion. |
| 05 | feat: generalize QBF core and component contracts | Public mount/update/refresh/replay/destroy API; optional feature hosts; remove reliance on demo-specific IDs, content and simulated actions. Native semantic HTML and declarative data attributes. Test a second, different plain HTML page and cleanup on unmount. |
| 06 | perf: optimize material scheduling and geometry | Profile first; render on invalidation and active motion, cache geometry and tile work, batch DOM reads/writes, pause offscreen/hidden work; time-based interpolation; preserve visual effects. Compare traces before/after; document device and browser. |
| 07 | fix: refine responsive layout and material typography | Polish spacing, hierarchy, optical alignment, mobile layouts, controls, rail and interaction states; responsive 1:8 glyph regions with semantic equivalents; test long content, narrow screens, keyboard, touch and reduced motion. Record intentional visual differences. |
| 08 | feat: improve material lifecycle and choreography | Stable parent/child identity and animated split/merge; consistent ownership for construction, accents and glyphs; evaluate true tile-based image reconstruction as a separate subsequent commit if necessary. Verify collision, interruption and rapid scroll behavior. Do not claim features not implemented. |
| 09 | docs: build QBF studio and AI integration contract | Live native HTML examples, component registry, config schema, design rules, copyable recipes and agent instructions; agent assembles a new page using existing core rather than duplicating engine code. |
| 10 | build: package and validate QBF for production | Versioned private/local package and reproducible build; static deployment output; production accessibility, motion, performance and cross-browser checks. Public deployment, package publication and licensing require explicit owner approval. |

If a milestone is too large to verify reliably, split it into separately scoped numbered commits (e.g. 08a / 08b), still on main, instead of bundling unrelated work. Do not start the next milestone until the previous one has a verified gate or a documented exception.

## Target structure (incremental, not a scaffold to fill in advance)

```
quiet-block-futurism/
  DESIGN.md                 # normative design rules
  AGENTS.md                 # agent workflow and constraints
  MAP.md                    # task navigation
  ARCHITECTURE.md           # actual dependencies and public API
  ROADMAP.md
  TESTING.md
  CHANGELOG.md
  TOKENS.json               # canonical runtime token data after milestone 04
  reference/v7.html         # frozen approved source
  src/
    index.js                # public core API
    theme/                  # token validation, CSS variables, presets
    material/               # geometry, fitting, rendering, ownership
    motion/                 # clocks, choreography, interpolation
    dom/                    # measurement, input, lifecycle
    components/             # native styles and interactive contracts
  styles/                   # shared CSS
  assets/                   # extracted images and optional fonts
  examples/                 # minimal page and different real-world layouts
  tests/                    # unit, browser, visual, performance fixtures
  index.html                # runnable living demo / studio entry
  package.json              # scripts and eventual package exports
```

## Proposed quality gates

- Geometry: deterministic fitting; background never uses 1:8; preserve lattice phase and boundary clearance. Test minimum/maximum configured dimensions; gap must remain valid.
- Visual: fixed viewport, time, fonts and settings for comparable screenshots; include motion checkpoints and interactions, not just resting frames. Approved refinements get new baselines.
- UX: content usable immediately or via animation bypass, native keyboard and scroll access, readable text/control contrast, no clipped essential content at narrow widths, meaningful focus and touch targets.
- Performance: aim for 60 FPS on representative hardware, ~16.7ms total frame budget at 60Hz, no continuous rendering at rest apart from scheduled dynamic content, no unnecessary hidden/offscreen work. Production targets LCP <= 2.5s, INP <= 200ms, CLS <= 0.1 at p75 when field data exists. Lab results are not field certification.
- Reusability: plain HTML page can consume core with no knowledge of internal geometry, and teardown removes listeners/observers/animation work. No framework dependency.

## Later / intentionally deferred

Astro, React and Web Component adapters; cross-page material continuity; advanced attention-priority orchestration; optional WebGL or worker rendering only if measured bottlenecks justify it; additional package distribution channels. Preserve original ambitions for stable material identity and tile-based image reconstruction in milestone 08 rather than silently dropping them.

License, public/private visibility, hosting provider, public module naming and supported browser/device matrix remain pending decisions. No public release or deployment is authorized by this plan.
