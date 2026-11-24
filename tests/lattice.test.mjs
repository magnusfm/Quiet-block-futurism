import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forEachBackgroundCell } from '../src/lattice.js';

function cells(x, y, pitch, exclusions = []) {
  const fitted = [];
  forEachBackgroundCell(x, y, pitch, exclusions, (left, top, size) => {
    fitted.push({ left, top, size });
  });
  return fitted;
}

function intersects(a, b) {
  return a.left + a.size > b.l && a.left < b.r &&
    a.top + a.size > b.t && a.top < b.b;
}

test('retains the largest fitting cell, including contact at the exclusion edge', () => {
  const exclusion = { l: 69, r: 74, t: 75, b: 105 };
  assert.deepEqual(cells(36, 72, 36, [exclusion]), [{ left: 39, top: 75, size: 30 }]);
});

test('subdivides only obstructed branches and stops at a quarter pitch', () => {
  // The exclusion hits the parent, its first half and its first quarter.
  const exclusion = { l: 4, r: 5, t: 2, b: 7 };
  assert.deepEqual(cells(0, 0, 36, [exclusion]), [
    { left: 12, top: 3, size: 3 },
    { left: 3, top: 12, size: 3 },
    { left: 12, top: 12, size: 3 },
    { left: 21, top: 3, size: 12 },
    { left: 3, top: 21, size: 12 },
    { left: 21, top: 21, size: 12 },
  ]);
  assert.deepEqual(cells(0, 0, 36, [{ l: 0, r: 36, t: 0, b: 36 }]), []);

  // At the largest Lab size an eighth-pitch cell would have positive width
  // even with the fixed gap. The fitter still emits only half and quarter cells.
  assert.deepEqual(cells(0, 0, 50, [exclusion]).map(cell => cell.size), [6.5, 6.5, 6.5, 19, 19, 19]);
});

test('keeps clearance, no overlap and a six-pixel boundary gap across Lab sizes', () => {
  for (let size = 14; size <= 44; size++) {
    const pitch = size + 6;
    const exclusion = { l: 4, r: 5, t: 2, b: 7 };
    const fitted = [...cells(0, 0, pitch, [exclusion]), ...cells(pitch, 0, pitch, [exclusion])];
    for (const [index, a] of fitted.entries()) {
      assert.ok(a.size > 0);
      assert.ok([pitch, pitch / 2, pitch / 4].includes(a.size + 6));
      const step = a.size + 6;
      assert.equal((a.left - 3) % step, 0);
      assert.equal((a.top - 3) % step, 0);
      assert.ok(!intersects(a, exclusion));
      for (const b of fitted.slice(index + 1)) {
        const horizontalGap = Math.max(b.left - a.left - a.size, a.left - b.left - b.size);
        const verticalGap = Math.max(b.top - a.top - a.size, a.top - b.top - b.size);
        assert.ok(horizontalGap >= 6 || verticalGap >= 6);
      }
    }
    assert.equal(fitted.filter(cell => cell.size === size).length, 1);
  }
});
