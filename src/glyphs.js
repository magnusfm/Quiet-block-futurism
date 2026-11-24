import { cellCenter } from './lattice.js';
import { clamp, mix } from './math.js';
import { glyphProgress, glyphStrength } from './motion.js';
import { blend } from './palette.js';

const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  ' ': Array(7).fill('00000'),
};

const PHRASE = 'SPACE BECOMES FORM';

function clockText(now, start) {
  const seconds = Math.max(0, 60 - Math.floor(Math.max(0, now - start) / 1000));
  return seconds === 60 ? '01:00' : '00:' + String(seconds).padStart(2, '0');
}

export function drawPixels(rectangle, regions, { now, motion, pitch, scroll, height, tile, accent }) {
  const reveal = glyphProgress(motion, now);
  for (const { id, rect } of regions) {
    if (!rect.w || !rect.h || rect.b < scroll || rect.t > scroll + height) continue;
    const isClock = id === 'clock';
    const length = motion.paused ? PHRASE.length : Math.floor(Math.max(0, now - motion.letterStart) / 180);
    const text = isClock ? clockText(now, motion.timerStart) : PHRASE.slice(0, length);
    const columns = isClock ? 5 : PHRASE.length;

    // V7's legacy displays halve their glyph pitch until the matrix fits its host.
    let unit = pitch / 4;
    while (columns * 6 * unit > rect.w || 7 * unit > rect.h) unit /= 2;
    const left = Math.min(Math.ceil(rect.l / unit) * unit, rect.r - (columns * 6 - 1) * unit);
    const top = Math.min(Math.ceil(rect.t / unit) * unit, rect.b - 7 * unit);
    const size = unit * .78;
    for (let i = 0; i < columns; i++) {
      const glyph = GLYPHS[text[i]] || GLYPHS[' '];
      for (let row = 0; row < 7; row++) {
        for (let column = 0; column < 5; column++) {
          const key = id + ':' + i + ':' + row + ':' + column;
          const strength = glyphStrength(motion, key, Number(glyph[row][column] === '1'), .09);
          const x = left + (i * 6 + column) * unit;
          const y = top + row * unit;
          const origin = cellCenter(x, y, pitch);
          const cx = mix(clamp(origin.x, rect.l + size / 2, rect.r - size / 2), x + unit / 2, reveal);
          const cy = mix(clamp(origin.y, rect.t + size / 2, rect.b - size / 2), y + unit / 2, reveal);
          rectangle(cx - size / 2, cy - scroll - size / 2, size, size, size * .22,
            blend(tile, accent, strength), reveal);
        }
      }
    }
  }
}

export function drawEmbedded(rectangle, embedded, { now, motion, pitch, scroll, height, tile, accent, progress }) {
  if (progress <= .7) return;
  const { x, y, cols } = embedded;
  if (!cols || y + 2 * pitch < scroll || y > scroll + height) return;

  const unit = pitch / 8;
  const size = unit * .72;
  const reveal = glyphProgress(motion, now);
  const letters = motion.paused ? 4 : Math.floor(Math.max(0, now - motion.letterStart) / 420);
  const clock = clockText(now, motion.timerStart);
  const clockLabel = cols * 8 >= 25 ? clock : clock === '01:00' ? '60' : clock.slice(-2);
  const wordLength = Math.min(4, Math.floor(cols * 8 / 5));
  const texts = [clockLabel, 'FORM'.slice(0, Math.min(letters, wordLength))];
  for (let row = 0; row < 16; row++) {
    const line = row >= 8 ? 1 : 0;
    const glyphRow = row % 8;
    const lettersWide = line ? wordLength : clockLabel.length;
    const spacing = cols * 8 < lettersWide * 6 ? 5 : 6;
    const offset = Math.floor((cols * 8 - lettersWide * spacing) / 2);
    for (let column = 0; column < cols * 8; column++) {
      const glyphX = column - offset;
      const bit = glyphX % spacing;
      const letter = texts[line][Math.floor(glyphX / spacing)];
      const on = glyphRow < 7 && glyphX >= 0 && bit < 5 && GLYPHS[letter]?.[glyphRow]?.[bit] === '1';
      const strength = glyphStrength(motion, 'embedded:' + column + ':' + row, Number(on), .10);
      const xx = x + (column + .5) * unit;
      const yy = y + (row + .5) * unit;
      const origin = cellCenter(xx, yy, pitch);
      rectangle(mix(origin.x, xx, reveal) - size / 2, mix(origin.y, yy, reveal) - scroll - size / 2,
        size, size, size * .22, blend(tile, accent, strength), reveal);
    }
  }
}
