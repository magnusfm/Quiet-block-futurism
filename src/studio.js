import { bindStudioInput } from './input.js';
import { BOUNDARY_GAP, railColumn } from './lattice.js';
import { measureFrame, measureLayout } from './layout.js';
import { createMaterialRenderer } from './material.js';
import { clamp } from './math.js';
import {
  assignSources, constructionExclusions, constructionPose, constructionProgress, createMotion,
  isBuilding, restartBuild, restartGlyphs, setPaused, updatePointer, updateRailRow,
} from './motion.js';

const material = createMaterialRenderer(document.querySelector('#field'));
const motion = createMotion(matchMedia('(prefers-reduced-motion: reduce)').matches, performance.now());
let width;
let height;
let showRail;
let dirty = true;
let layout;
let owners;

function invalidate() {
  dirty = true;
}

function replay() {
  if (motion.paused) return;
  window.scrollTo({ top: 0, behavior: 'instant' });
  restartBuild(motion, performance.now());
  invalidate();
}

const input = bindStudioInput({
  invalidate,
  replay,
  restart: () => restartGlyphs(motion, performance.now()),
  togglePause: () => setPaused(motion, !motion.paused),
  isPaused: () => motion.paused,
});
const { config } = input;

function resize() {
  width = innerWidth;
  height = innerHeight;
  showRail = input.railVisible();
  material.resize(width, height, Math.min(devicePixelRatio || 1, 2));
  invalidate();
  if (showRail) input.positionRail(railColumn(width, config.size + BOUNDARY_GAP));
}

function revealContent(construction) {
  const groups = new Map();
  for (const { part, pose } of construction) {
    const { element, kind } = part;
    const { reveal } = pose;
    groups.set(element, Math.min(groups.get(element) ?? 1, reveal));
    if (kind === 'image') {
      const inset = 1 - Math.pow(reveal, .8);
      element.style.clipPath = `inset(0 ${inset * 100}% 0 0 round 9px)`;
      element.style.filter = reveal < 1 ? `blur(${(1 - reveal) * 5}px)` : 'none';
    }
  }

  for (const element of document.querySelectorAll('.reveal')) {
    if (!element.matches('.pixel,[data-accent]')) element.style.opacity = groups.get(element) ?? 1;
  }
}

function frame(now) {
  const pitch = config.size + BOUNDARY_GAP;
  const railX = railColumn(width, pitch);
  if (dirty) {
    layout = measureLayout({ scroll: scrollY, pitch, size: config.size, clearance: config.pad });
    owners = assignSources(layout.parts, pitch, width, railX);
    dirty = false;
  }

  if (showRail) input.positionRail(railX);
  const scroll = scrollY;
  const { scrollHeight, footerTop } = measureFrame(scroll);
  const progress = constructionProgress(motion, now);
  const scrollProgress = clamp(scroll / Math.max(1, scrollHeight - height));
  const railRow = updateRailRow(motion, now, scroll, height, pitch, scrollProgress);
  updatePointer(motion, input.pointer);
  const construction = layout.parts.map(part => ({ part, pose: constructionPose(part, motion, now, config.size) }));

  material.draw({
    now, width, height, scroll, pitch, railX: showRail ? railX : null, railRow, footerTop, layout, owners, construction,
    progress, config, motion, pulse: input.pulse, building: isBuilding(motion, now),
    exclusions: constructionExclusions(layout, progress, scroll, height, pitch, config.size),
  });
  revealContent(construction);
  if (showRail) input.syncRail(scrollProgress);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
matchMedia('(hover: none) and (pointer: coarse)').addEventListener('change', () => {
  showRail = input.railVisible();
});
new ResizeObserver(invalidate).observe(document.body);
document.fonts.ready.then(invalidate);
resize();
replay();
requestAnimationFrame(frame);
