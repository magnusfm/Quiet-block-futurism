# Agent instructions

Read MAP.md, then the relevant DESIGN.md section before editing. Keep the approved V7 baseline and document any behavior change. Do not modernize the stack or reformat the entire file without a task-specific reason.

- Preserve low contrast, 30px base blocks, 6px universal boundary gap, recursive largest-fitting subdivision, and apricot accent semantics.
- Keep microcell typography on the shared canvas and the scroll rail aligned to the second-rightmost grid column.
- Preserve semantic HTML, keyboard navigation, reduced-motion behavior and readable foreground contrast.
- Keep scroll layout anchored in document coordinates. No unmotivated ambient animation or fixed overlay rail graphics.
- Never present simulated button feedback as a real external action.
- Prefer focused changes; run checks in TESTING.md, and report unverified browser/device behavior.
- When changing approved tokens, update DESIGN.md and TOKENS.json with the implementation in the same change. Update MAP.md if function/file locations change.
- Record significant changes in CHANGELOG.md. Treat ROADMAP.md as proposals, not already implemented features.
- Do not publish, deploy, choose a license, or change repository visibility without owner approval.
