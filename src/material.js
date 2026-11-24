import { drawEmbedded, drawPixels } from './glyphs.js';
import { BOUNDARY_GAP, cellCenter, forEachBackgroundCell } from './lattice.js';
import { clamp, mix, smooth } from './math.js';
import { accentProgress, pulseStrength, tileDisplacement } from './motion.js';
import { blend, parseHex, rgb, tileColor } from './palette.js';

export function createMaterialRenderer(canvas) {
  const context = canvas.getContext('2d');

  function rectangle(x, y, width, height, radius, color, alpha = 1) {
    if (width < .4 || height < .4 || alpha < .002) return;
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y, width, height, Math.max(0, Math.min(radius, width / 2, height / 2)));
    context.fill();
    context.globalAlpha = 1;
  }

  function resize(width, height, scale) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function drawTile(x, y, size, color, channels, frame) {
    const { scroll, config, exclusions, motion, pulse, accent } = frame;
    const { dx, dy } = tileDisplacement(x, y, size, scroll, exclusions, motion, config.flow);
    if (pulse && !motion.paused) {
      const amount = pulseStrength(pulse, x + size / 2, y + size / 2, performance.now());
      if (amount > .001) color = blend(channels, accent, amount);
    }
    rectangle(x + dx, y - scroll + dy, size, size, size * .22, color);
  }

  function drawLattice(frame) {
    const {
      width, height, scroll, pitch, config, tile, accent, layout, progress, railX,
      railRow, footerTop, building, owners, exclusions,
    } = frame;
    const inset = BOUNDARY_GAP / 2;
    const footer = [48, 49, 50];
    const tilePaint = rgb(tile);
    const railBase = tile.map(channel => channel + 4);
    const { dividers, embedded } = layout;
    const firstRow = Math.floor(scroll / pitch) * pitch - pitch;

    for (let y = firstRow; y < scroll + height + pitch; y += pitch) {
      const inFooter = y + pitch / 2 >= footerTop;
      const color = inFooter ? '#303132' : tilePaint;
      const channels = inFooter ? footer : tile;
      const row = Math.round(y / pitch);
      for (let x = 0; x + pitch <= width + .01; x += pitch) {
        if (x === railX) {
          const distance = Math.abs(row - railRow);
          const amount = 1 - smooth(clamp((distance - .22) / .78));
          rectangle(x + inset, y - scroll + inset, config.size, config.size, config.size * .22,
            blend(railBase, accent, amount));
          continue;
        }
        if (progress > .7 && x >= embedded.x && x < embedded.x + embedded.cols * pitch &&
            y >= embedded.y && y < embedded.y + 2 * pitch) continue;
        if (building && owners.has(Math.round(x / pitch) + ',' + row)) continue;
        const divider = dividers.find(rect => x + pitch / 2 >= rect.l && x + pitch / 2 <= rect.r &&
          Math.floor((rect.t + rect.b) / 2 / pitch) === Math.floor(y / pitch));
        if (divider && progress > .7) {
          const elevated = divider.type === 'elevated';
          const blockHeight = elevated ? config.size : 4;
          const active = divider.type === 'active' && x < divider.l + divider.w * .24;
          const paint = active ? config.accent : elevated ? '#303132' : '#343536';
          rectangle(x + inset, y - scroll + pitch / 2 - blockHeight / 2,
            config.size, blockHeight, Math.min(blockHeight / 2, 6), paint);
          continue;
        }
        forEachBackgroundCell(x, y, pitch, exclusions, (left, top, size) =>
          drawTile(left, top, size, color, channels, frame));
      }
    }
  }

  function drawConstruction({ construction, tile, accent, scroll, height }) {
    for (const { part, pose } of construction) {
      const { origin, rect, kind } = part;
      if (!pose.inProgress || Math.max(origin.y, rect.b) <= scroll - 150 ||
          Math.min(origin.y, rect.t) >= scroll + height + 150) continue;
      const color = kind === 'button'
        ? blend(tile, accent, pose.stretch * .65)
        : rgb(tile.map(channel => channel + Math.round(pose.stretch * 12)));
      rectangle(pose.x - pose.width / 2, pose.y - scroll - pose.height / 2,
        pose.width, pose.height, Math.min(8, pose.height * .22), color, 1 - pose.reveal);
    }
  }

  function drawAccents({ now, motion, layout, scroll, height, pitch, config, tile, accent }) {
    const progress = accentProgress(motion, now);
    for (const rect of layout.accents) {
      if (rect.b < scroll || rect.t > scroll + height) continue;
      const count = Math.max(1, Math.round(rect.w / pitch));
      for (let i = 0; i < count; i++) {
        const amount = clamp(progress * 1.2 - i / count * .2);
        const x = rect.l + (i + .5) * rect.w / count;
        const y = (rect.t + rect.b) / 2;
        const origin = cellCenter(x, y, pitch);
        const width = mix(config.size, rect.w / count - 2, amount);
        const height = mix(config.size, 3, amount);
        rectangle(mix(origin.x, x, amount) - width / 2,
          mix(origin.y, y, amount) - scroll - height / 2, width, height, mix(5, 1.5, amount),
          blend(tile, accent, amount), amount);
      }
    }
  }

  function draw(frame) {
    frame = { ...frame, tile: tileColor(frame.config.contrast), accent: parseHex(frame.config.accent) };
    context.clearRect(0, 0, frame.width, frame.height);
    drawLattice(frame);
    drawConstruction(frame);
    drawAccents(frame);
    drawPixels(rectangle, frame.layout.glyphRegions, frame);
    drawEmbedded(rectangle, frame.layout.embedded, frame);
  }

  return { resize, draw };
}
