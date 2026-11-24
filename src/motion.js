import { cellCenter } from './lattice.js';
import { clamp, mix, smooth } from './math.js';

const BUILD_DURATION = 5400;
const SETTLED = -1e6;

export function createMotion(paused, now) {
  return {
    paused,
    build: SETTLED,
    timerStart: now,
    letterStart: now,
    glyphColors: new Map(),
    railRow: null,
    railTime: 0,
    pointer: { x: -1000, y: -1000, strength: 0 },
  };
}

export function restartGlyphs(motion, start) {
  motion.timerStart = motion.letterStart = start;
  motion.glyphColors.clear();
}

export function restartBuild(motion, now) {
  motion.build = now;
  restartGlyphs(motion, now + BUILD_DURATION);
  motion.railRow = null;
  motion.railTime = 0;
}

export function setPaused(motion, paused) {
  motion.paused = paused;
  if (paused) motion.build = SETTLED;
}

export function isBuilding(motion, now) {
  return !motion.paused && now - motion.build < BUILD_DURATION;
}

export function constructionProgress(motion, now) {
  return motion.paused ? 1 : smooth((now - motion.build - 400) / 2300);
}

export function constructionExclusions(layout, progress, scroll, height, pitch, size) {
  if (progress < .01) return [];
  const zones = layout.zones.filter(zone => zone.b > scroll - pitch && zone.t < scroll + height + pitch)
    .map(({ l, r, t, b }) => ({
      l: mix((l + r) / 2, l, progress),
      r: mix((l + r) / 2, r, progress),
      t: mix((t + b) / 2, t, progress),
      b: mix((t + b) / 2, b, progress),
    }));
  if (progress > .6) {
    for (const rect of layout.accents) {
      zones.push({ l: rect.l - 2, r: rect.r + 2, t: rect.t - size * .5, b: rect.b + size * .5 });
    }
  }
  return zones;
}

export function assignSources(parts, pitch, width, railX) {
  const owners = new Set();
  const columns = Math.max(1, Math.floor(width / pitch));
  for (const part of parts) {
    const { rect, index } = part;
    const center = cellCenter((rect.l + rect.r) / 2, (rect.t + rect.b) / 2, pitch);
    let column = Math.floor(center.x / pitch);
    let row = Math.floor(center.y / pitch);
    if (index % 3 === 0) {
      const angle = index * 2.399963;
      column += Math.round(Math.cos(angle) * 3);
      row += Math.round(Math.sin(angle) * 3);
    }
    column = clamp(column, 0, columns - 1);
    row = Math.max(0, row);
    let tries = 0;
    let key;
    do {
      key = column + ',' + row;
      if (!owners.has(key) && column * pitch !== railX) break;
      column = (column + 1) % columns;
      if (++tries % columns === 0) row++;
    } while (tries < 100);
    part.origin = { x: column * pitch + pitch / 2, y: row * pitch + pitch / 2 };
    owners.add(key);
  }
  return owners;
}

export function constructionPose(part, motion, now, size) {
  const { rect, origin, kind, index } = part;
  const delay = 650 + (index % 15) * 105;
  const time = motion.paused ? 1 : clamp((now - motion.build - delay) / 3300);
  const travel = smooth(time / .36);
  const stretch = smooth((time - .28) / .43);
  const reveal = smooth((time - .72) / .28);
  const targetHeight = kind === 'text' ? Math.min(rect.h, size * .72) : rect.h;
  return {
    x: mix(origin.x, (rect.l + rect.r) / 2, travel),
    y: mix(origin.y, (rect.t + rect.b) / 2, travel),
    width: mix(size, rect.w, stretch) * (1 - .06 * Math.sin(Math.PI * smooth((time - .65) / .35))),
    height: mix(size, targetHeight, stretch),
    stretch,
    reveal,
    inProgress: time < 1,
  };
}

export function accentProgress(motion, now) {
  return motion.paused ? 1 : smooth((now - motion.build - 3400) / 1500);
}

export function glyphProgress(motion, now) {
  return motion.paused ? 1 : smooth((now - motion.build - 3000) / 2100);
}

export function glyphStrength(motion, key, on, rate) {
  const amount = motion.paused ? on : mix(motion.glyphColors.get(key) || 0, on, rate);
  motion.glyphColors.set(key, amount);
  return amount;
}

export function updatePointer(motion, pointer) {
  motion.pointer.x = mix(motion.pointer.x, pointer.x, .16);
  motion.pointer.y = mix(motion.pointer.y, pointer.y, .16);
  motion.pointer.strength = mix(motion.pointer.strength, motion.paused ? 0 : pointer.strength, .10);
}

export function tileDisplacement(x, y, size, scroll, exclusions, motion, flow) {
  let dx = 0;
  let dy = 0;
  if (motion.paused) return { dx, dy };
  const cx = x + size / 2;
  const cy = y + size / 2;

  if (flow > 0) {
    for (const zone of exclusions) {
      const ax = cx - clamp(cx, zone.l, zone.r);
      const ay = cy - clamp(cy, zone.t, zone.b);
      const distance = Math.hypot(ax, ay);
      if (distance > 0 && distance < 40) {
        const force = flow * 2 * smooth(1 - distance / 40);
        dx += ax / distance * force;
        dy += ay / distance * force;
      }
    }
  }
  const { pointer } = motion;
  if (pointer.strength > .001) {
    const ax = cx - pointer.x;
    const ay = y - scroll + size / 2 - pointer.y;
    const distance = Math.hypot(ax, ay);
    if (distance > 1 && distance < 100) {
      const force = 3.2 * pointer.strength * smooth(1 - distance / 100);
      dx += ax / distance * force;
      dy += ay / distance * force;
    }
  }
  return { dx, dy };
}

export function pulseStrength(pulse, x, y, now) {
  const grid = pulse.kind === 'grid';
  const speed = grid ? 260 : 130;
  const duration = grid ? .35 : 1.1;
  const age = (now - pulse.time) / 1000;
  if (age >= duration) return 0;

  const distance = Math.hypot(x - pulse.x, y - pulse.y);
  return Math.exp(-Math.pow((distance - age * speed) / 32, 2)) * (1 - age / duration) * .22;
}

export function updateRailRow(motion, now, scroll, height, pitch, progress) {
  const first = scroll / pitch;
  const last = Math.max(first, (scroll + height - pitch) / pitch);
  const desired = mix(first, last, progress);
  const elapsed = Math.min(80, Math.max(1, now - (motion.railTime || now - 16)));
  motion.railTime = now;
  if (motion.railRow === null || motion.paused || Math.abs(desired - motion.railRow) > 3) {
    motion.railRow = desired;
  } else {
    motion.railRow = mix(motion.railRow, desired, 1 - Math.exp(-elapsed / 85));
  }
  return motion.railRow;
}
