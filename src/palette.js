export function tileColor(contrast) {
  return [32 + contrast, 33 + contrast, 34 + contrast];
}

export function parseHex(color) {
  return [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16));
}

export function rgb(channels) {
  return `rgb(${channels.map(Math.round).join(',')})`;
}

export function blend(start, end, amount) {
  return rgb(start.map((channel, index) => channel + (end[index] - channel) * amount));
}
