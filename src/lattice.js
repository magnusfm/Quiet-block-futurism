export const BOUNDARY_GAP = 6;
const MAX_BACKGROUND_DEPTH = 2;

export function cellCenter(x, y, pitch) {
  return {
    x: Math.floor(x / pitch) * pitch + pitch / 2,
    y: Math.floor(y / pitch) * pitch + pitch / 2,
  };
}

export function railColumn(width, pitch) {
  return Math.max(0, (Math.floor(width / pitch) - 2) * pitch);
}

export function forEachBackgroundCell(x, y, pitch, exclusions, visit) {
  function fit(x, y, pitch, depth) {
    const size = pitch - BOUNDARY_GAP;
    if (size <= 0) return;

    const left = x + BOUNDARY_GAP / 2;
    const top = y + BOUNDARY_GAP / 2;
    const intersects = exclusions.some(zone =>
      left + size > zone.l && left < zone.r && top + size > zone.t && top < zone.b);
    if (!intersects) {
      visit(left, top, size);
      return;
    }

    if (depth === MAX_BACKGROUND_DEPTH) return;
    const half = pitch / 2;
    for (let row = 0; row < 2; row++) {
      for (let column = 0; column < 2; column++) {
        fit(x + column * half, y + row * half, half, depth + 1);
      }
    }
  }

  fit(x, y, pitch, 0);
}
