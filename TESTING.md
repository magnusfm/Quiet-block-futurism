# Validation and acceptance criteria

## Baseline
This documentation package preserves the approved V7 HTML byte-for-byte. Prior browser visual verification of V7 timed out; user approval is design acceptance, not comprehensive browser certification. Do not imply otherwise.

## Quick checks
1. Open index.html at desktop width and 390px mobile width; no unexpected horizontal overflow or clipped essential text.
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
