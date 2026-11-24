---
version: alpha
name: Quiet Block Futurism
description: A calm, adaptive digital material that constructs interfaces from a shared geometric primitive.
colors:
  primary: '#EFB58C'
  background: '#202122'
  material: '#242526'
  rail: '#28292A'
  elevated: '#303132'
  divider: '#343536'
  text: '#E7E5E1'
  muted: '#A4A5A3'
typography:
  display:
    fontFamily: Geist
    fontSize: 106px
    fontWeight: 500
    lineHeight: 0.99
    letterSpacing: -0.075em
  heading:
    fontFamily: Geist
    fontSize: 72px
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: -0.06em
  body:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: ui-monospace
    fontSize: 11px
    fontWeight: 400
    letterSpacing: 0.11em
rounded:
  block: 6.6px
  button: 8px
  image: 9px
spacing:
  gap: 6px
  block: 30px
  pitch: 36px
  clearance: 30px
  section: 120px
motion:
  construction:
    duration: 5400ms
    timingFunction: ease-in-out
  buttonPulse:
    duration: 650ms
    timingFunction: cubic-bezier(0.35,0,0.25,1)
  colorChange:
    duration: 350ms
    timingFunction: ease
components:
  primaryButton:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.background}'
    rounded: '{rounded.button}'
    height: 48px
  outlineButton:
    backgroundColor: '{colors.material}'
    textColor: '{colors.text}'
    rounded: '{rounded.button}'
  hollowButton:
    backgroundColor: transparent
    textColor: '{colors.primary}'
    rounded: '{rounded.button}'
---
# Quiet Block Futurism — V7

## Overview
QBF is material-based interface design: content defines space, material responds, accent directs attention, motion connects states. Quiet futurism comes from behavior rather than sci-fi decoration. The approved baseline is `@reference/v7.html`. Use this system for calm, architectural editorial interfaces and interactive showcases. The grid must remain subordinate to readable content. Values below are the approved defaults; responsive overrides are explicit.

## Colors
The canvas is dark charcoal; resting blocks add four RGB levels to each channel. Keep the default difference within 3–5, with a user-adjustable contrast slider. Pale apricot is a functional signal, not decoration. Use elevated grey for the footer and dividers, and rail grey for the integrated scroll column. Maintain readable text and focus contrast independent of decorative block contrast. Allow theme customization without changing geometry. The confirmed solid button returns to a dark fill with apricot text and outline; do not introduce a green success palette by default.

## Typography
Use Geist with Inter and system sans-serif fallbacks (the standalone demo does not bundle fonts). Hero: clamp(52px, 7.2vw, 106px); section heading: clamp(38px, 5vw, 72px). Body: 16px, line height 1.6, maximum 46ch. Metadata uses uppercase system monospace with wide tracking. Microcell typography is reserved for clocks, short messages and status displays; normal reading remains semantic HTML. The embedded display uses a 5×7 glyph alphabet inside a 48×16 microcell matrix (6×2 parent cells, 1:8 pitch), with no additional exclusion zone. Inactive microcells match material tone; active ones use accent. Keep 1:8 cells inside the glyph displays during construction and at rest. Narrow screens may reduce the column count; preserve legibility and provide a textual equivalent in production.

## Layout
A document-anchored Cartesian lattice uses 30px visible blocks, 6px gap and 36px pitch. Parent cells are subdivided recursively only when a full block intersects a content exclusion zone. Try full block first; then half pitch; then quarter pitch. A fully fitting parent remains a single block. Keep the same 6px gap at all three boundary levels: visible widths 30, 12, 3px at default. Microcell displays are an explicit exception: use a proportional gap because the 1:8 pitch is 4.5px. Avoid arbitrary clusters or complete subdivided parents. For content, measure actual text line rectangles, not entire columns; padding equals block width × clearance multiplier plus 0.22 × max(font size − 24px, 0). Maintain airy wraparound and unobstructed reading. Desktop content uses two columns with grid-derived margins and generous 120px section padding; at 700px and below switch to one column with 85px section padding. Preserve desktop rail clearance. Use native scrolling without the custom rail at 700px and below and on touch-first devices without hover.

## Elevation & Depth
Depth is tonal, not physical shadow. Use #303132 for elevated material and footer, #343536 for grey thin dividers, and selective apricot for active divider segments. The footer is a continuous field of lighter blocks, not a rectangular overlay. Avoid glassmorphism, glows and heavy shadows.

## Shapes
One rounded square is the source primitive. Its resting radius is 22% of visible width, capped by geometry. Underlines are segmented blocks compressed to 3px height; thin dividers are 4px. Elevated dividers retain full height. Buttons are elongated blocks with 8px corners; imagery uses 9px corners. Maintain the same lattice phase as content scrolls. Use source-block identity to make transformations intelligible.

## Motion & Micro-interaction
At rest the grid is still. Construction takes about 5.4s on first entry or explicit replay; surrounding material clears, some source blocks remain, others travel from deterministic nearby directions. Approximately one third of assigned components travel. Move, stretch, slightly contract and resolve into semantic content; stagger related lines. Image expands and progressively unclamps its clip while blur resolves. Accent cells compress and recolor late in the sequence. Avoid perpetual cinematic effects. Cursor pressure is local (100px radius, up to 3.2px displacement), reduced by speed and disabled over controls and on touch. Scroll geometry is document-anchored, not chased by moving exclusion zones. The second-rightmost full grid column is the scroll rail; accent intensity transfers between stationary squares, with time-based smoothing, not a moving dot. Keep button pulses local and damped. A primary mouse click on the exposed grid starts an apricot ripple at the pointer. It travels at 260 px/s, twice the speed of the button ripple, and fades within 350 ms. Reduced motion skips construction, displacement and grid pulses. Future navigation transitions should be concise, interruptible and preserve block identity. See `@ARCHITECTURE.md` for actual implementation and gaps.

## Voice & Content Strategy
Use concise, precise editorial language. Let typography and negative space communicate hierarchy. Short technical labels may use monospace; avoid fake AI status messages and gratuitous futuristic jargon. Explain real states, not invented activity.

## Components
- Primary button: filled apricot, dark text; compress and expand on click; completed demo state changes to dark fill, apricot outline and “Sent ✓”. No real sending occurs.
- Outline button: charcoal fill, apricot border, light text; toggles selected state and label.
- Hollow button: transparent fill, apricot text, subtle inset outline; temporary acknowledgment.
- Dividers: grey thin, elevated full blocks, active partially apricot. Use one accent focus at a time.
- Image: original procedural artwork, served from `@assets/material-study.jpg` in Studio and embedded in frozen V7.
- Embedded microcell region: see `@index.html#embedded`; retain the ordinary full blocks immediately adjacent.
- Lab: adjustable block width, clearance, flow, contrast and accent; reset restores defaults. Replay, pause and restart controls.
- Scroll rail: full-size cells in second-rightmost column; keyboard, click and drag support; use color interpolation and a clear accessible control.

## Do's and Don'ts
- Do maintain consistent spacing, calm contrast, stable document coordinates and meaningful accent use.
- Do prefer the largest fitting primitive and use progressively smaller cells only when needed.
- Do separate semantic DOM from decorative canvas; ensure keyboard focus and reduced motion.
- Do preserve approved V7 behavior when extending the system; consult `@TESTING.md`.
- Don't replace the material with random particles, introduce unrelated card styles or animate every element constantly.
- Don't claim universal persistent identity or full image-cell reconstruction is already implemented. These remain roadmap items.
- Don't sacrifice readability, accessibility or interaction latency to visual effects.
