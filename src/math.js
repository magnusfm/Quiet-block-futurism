export function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

export function mix(start, end, amount) {
  return start + (end - start) * amount;
}

export function smooth(amount) {
  const t = clamp(amount);
  return t * t * (3 - 2 * t);
}
