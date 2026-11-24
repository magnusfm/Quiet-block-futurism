import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import {
  captureFrames, desktop, frozen, mobile, openPrototype, openWithClock, origin,
  profiles, scrollToSection, snapshots, studio, studioSnapshots, usesStudioSnapshot, withPage,
} from './browser.mjs';

const referenceHash = '614c1ea916313f72aa75252463f9e3e091da00c32784dbec5a736a4ac9f5005b';
const results = new URL('../test-results/', import.meta.url);
const path = process.env.QBF_TEST_REFERENCE === '1' ? frozen : studio;

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

function frameDifference(expected, actual) {
  if (expected.equals(actual)) return;
  const before = PNG.sync.read(expected);
  const after = PNG.sync.read(actual);
  if (before.width !== after.width || before.height !== after.height) return 'size mismatch';

  let changed = 0;
  let maxDelta = 0;
  for (let i = 0; i < before.data.length; i += 4) {
    let pixelDelta = 0;
    for (let channel = i; channel < i + 4; channel++) {
      pixelDelta = Math.max(pixelDelta, Math.abs(before.data[channel] - after.data[channel]));
    }
    if (pixelDelta > 0) changed++;
    maxDelta = Math.max(maxDelta, pixelDelta);
  }
  // Canvas and CSS compositing can round a handful of pixels differently.
  if (maxDelta > 2 || changed > before.width * before.height * 0.0025) {
    return `${changed} pixels, max channel delta ${maxDelta}`;
  }
}

test('frozen source matches the approved V7 SHA-256', async () => {
  const source = await readFile(new URL('../reference/v7.html', import.meta.url));
  assert.equal(createHash('sha256').update(source).digest('hex'), referenceHash);
});

for (const [profile, settings] of Object.entries(profiles)) {
  test(`${profile} matches eight fixed-time browser snapshots`, async () => {
    const differences = [];
    await withPage(browser, settings, page => captureFrames(page, path, async (name, actual) => {
      const filename = `${profile}-${name}.png`;
      const directory = usesStudioSnapshot(path, profile, name) ? studioSnapshots : snapshots;
      const expected = await readFile(new URL(filename, directory));
      const difference = frameDifference(expected, actual);
      if (difference) {
        differences.push(`${filename} (${difference})`);
        await mkdir(results, { recursive: true });
        await writeFile(new URL(filename, results), actual);
      }
    }));
    assert.deepEqual(differences, [], 'Screenshot differences are saved to test-results/');
  });
}

test('construction completes, replays from a scrolled section and can be paused', async () => {
  await withPage(browser, desktop, async page => {
    await openWithClock(page, path);
    const heading = page.getByRole('heading', { level: 1 });
    const opacity = () => heading.evaluate(element => getComputedStyle(element).opacity);
    await page.clock.runFor(32);
    assert.equal(await opacity(), '0');
    await page.clock.runFor(5600);
    assert.equal(await opacity(), '1');
    await scrollToSection(page, '#lab');
    await page.locator('#replay').evaluate(element => element.click());
    await page.clock.runFor(32);
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.equal(await opacity(), '0');
    await page.clock.runFor(5600);

    await scrollToSection(page, '#lab');
    await page.getByRole('button', { name: 'Pause motion' }).click();
    await page.clock.runFor(32);
    assert.equal(await page.getByRole('button', { name: 'Resume motion' }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Resume motion' }).click();
    assert.equal(await page.getByRole('button', { name: 'Pause motion' }).getAttribute('aria-pressed'), 'false');
  });
});

test('Lab controls update outputs and colors, and reset restores defaults', async () => {
  await withPage(browser, desktop, async page => {
    await openWithClock(page, path);
    await page.clock.runFor(5600);
    await scrollToSection(page, '#lab');
    for (const [id, value, text] of [
      ['size', '14', '14 px'], ['pad', '20', '2.0 ×'], ['flow', '60', '60%'], ['contrast', '24', '24'],
    ]) {
      await page.locator('#' + id).fill(value);
      assert.equal(await page.locator('#' + id + 'Out').textContent(), text);
    }
    await page.locator('#accent').fill('#00ffaa');
    const colors = () => page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return [style.getPropertyValue('--accent').trim(), style.getPropertyValue('--tile').trim()];
    });
    assert.deepEqual(await colors(), ['#00ffaa', 'rgb(56,57,58)']);
    await page.getByRole('button', { name: 'Reset material' }).click();
    assert.deepEqual(await page.locator('input').evaluateAll(inputs => inputs.map(input => input.value)),
      ['30', '10', '8', '4', '#efb58c']);
    assert.deepEqual(await colors(), ['#efb58c', 'rgb(36,37,38)']);
  });
});

test('scroll rail responds to pointer, drag and six keys and follows native scroll', async () => {
  await withPage(browser, desktop, async page => {
    await openWithClock(page, path);
    await page.clock.runFor(5600);
    const rail = page.getByRole('slider', { name: 'Page scroll position' });
    const position = async () => {
      await page.clock.runFor(32);
      return Number(await rail.getAttribute('aria-valuenow'));
    };
    await rail.focus();
    await rail.press('End');
    assert.equal(await position(), 100);
    await rail.press('Home');
    assert.equal(await position(), 0);
    await rail.press('ArrowDown');
    assert.ok(await position() > 0);
    await rail.press('ArrowUp');
    assert.equal(await position(), 0);
    await rail.press('PageDown');
    assert.ok(await position() > 10);
    await rail.press('PageUp');
    assert.equal(await position(), 0);

    const { x, y, width, height } = await rail.boundingBox();
    assert.equal(x, (Math.floor(desktop.viewport.width / 36) - 2) * 36 + 3);
    await page.mouse.move(x + width / 2, y + height / 4);
    await page.mouse.down();
    assert.equal(await position(), 25);
    await page.mouse.move(x + width / 2, y + height * 0.75, { steps: 4 });
    await page.mouse.up();
    assert.equal(await position(), 75);
    await scrollToSection(page, '#material');
    assert.equal(await page.locator('nav a.active').textContent(), 'Material');
    const percent = await page.evaluate(() => Math.round(100 * scrollY /
      (document.documentElement.scrollHeight - innerHeight)));
    assert.equal(await position(), percent);
  });
});

test('mobile reduced motion skips assembly and all three demo actions run locally', async () => {
  await withPage(browser, { ...mobile, reducedMotion: 'reduce' }, async page => {
    const pageErrors = [];
    const requests = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    await openWithClock(page, path);
    await page.clock.runFor(32);
    assert.equal(await page.getByRole('heading', { level: 1 }).evaluate(element => getComputedStyle(element).opacity), '1');
    assert.equal(await page.getByRole('button', { name: 'Resume motion' }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await scrollToSection(page, '#actions');
    assert.ok(requests.includes(origin + path));
    assert.deepEqual(requests.filter(url => new URL(url).origin !== origin), [],
      'Startup requests must stay on the preview origin');
    requests.length = 0;

    const outline = page.getByRole('button', { name: 'Outline ↗' });
    await outline.tap();
    const selected = page.getByRole('button', { name: 'Selected ✓' });
    assert.equal(await selected.getAttribute('aria-pressed'), 'true');
    await selected.tap();
    assert.equal(await outline.getAttribute('aria-pressed'), 'false');
    await page.getByRole('button', { name: 'Solid ↗' }).tap();
    assert.equal(await page.getByRole('button', { name: 'Sent ✓' }).count(), 1);
    assert.equal(await page.locator('#actions').getByRole('status').textContent(), 'Solid / sent (demo only)');
    await page.getByRole('button', { name: 'Hollow ↗' }).tap();
    assert.equal(await page.getByRole('button', { name: 'Acknowledged ✓' }).count(), 1);
    await page.clock.runFor(1520);
    assert.equal(await page.getByRole('button', { name: 'Hollow ↗' }).count(), 1);
    assert.equal(await page.locator('.pulse').count(), 0);
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(requests, [], 'Demo actions must not initiate requests');
  });
});

test('restarting the displayed countdown restores its initial frame', async () => {
  await withPage(browser, { ...desktop, reducedMotion: 'reduce' }, async page => {
    await openWithClock(page, path);
    await scrollToSection(page, '#material');
    const clockPixels = () => page.locator('#clock').evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const context = document.querySelector('#field').getContext('2d');
      const { data } = context.getImageData(bounds.x, bounds.y, bounds.width, bounds.height);
      return data.reduce((accent, red, index) => index % 4 === 0 && red > 200 ? accent + 1 : accent, 0);
    });
    const initial = await clockPixels();
    assert.ok(initial > 0, 'The initial countdown is visible on the field');
    await page.clock.runFor(1056);
    assert.notEqual(await clockPixels(), initial);
    await page.getByRole('button', { name: 'Restart sequence' }).click();
    await page.clock.runFor(32);
    assert.equal(await clockPixels(), initial);
  });
});

if (path === studio) {
  test('a grid click pulses at the pointer, fades in about 350 ms and respects reduced motion', async () => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      await withPage(browser, { ...desktop, reducedMotion }, async page => {
        await openWithClock(page, studio);
        await page.clock.runFor(5600);
        await scrollToSection(page, '#lab');
        const x = 18;
        const y = await page.evaluate(() => 54 - (scrollY % 36));
        const redAt = left => page.evaluate(([left, top]) => {
          const context = document.querySelector('#field').getContext('2d');
          return context.getImageData(left, top, 1, 1).data[0];
        }, [left, y]);

        await page.mouse.move(x, y);
        await page.clock.runFor(200);
        const resting = await redAt(x);
        const restingOuter = await redAt(x + 72);
        await page.mouse.click(x, y);
        await page.clock.runFor(32);
        const pulsing = await redAt(x);
        if (reducedMotion === 'reduce') {
          assert.equal(pulsing, resting);
        } else {
          assert.ok(pulsing > resting + 15, 'The clicked grid cell should visibly pick up the accent');
        }
        await page.clock.runFor(208);
        const outer = await redAt(x + 72);
        if (reducedMotion === 'reduce') {
          assert.equal(outer, restingOuter);
        } else {
          assert.ok(outer > restingOuter + 8, 'The ripple should reach the outer grid cell before it fades');
        }
        await page.clock.runFor(128);
        assert.equal(await redAt(x), resting);
        assert.equal(await redAt(x + 72), restingOuter);
      });
    }
  });

  test('mobile hides the painted rail and its input while retaining native scrolling', async () => {
    for (const width of [320, 390, 700, 844]) {
      await withPage(browser, { ...mobile, viewport: { width, height: width === 844 ? 390 : 844 }, reducedMotion: 'reduce' }, async page => {
        await openPrototype(page, studio);
        await page.waitForFunction(() => document.querySelector('h1').style.opacity === '1');
        assert.equal(await page.getByRole('slider', { name: 'Page scroll position' }).count(), 0);
        const state = await page.evaluate(() => {
          const rail = document.querySelector('#rail');
          rail.focus();
          const x = (Math.floor(innerWidth / 36) - 2) * 36 + 18;
          const pixel = document.querySelector('#field').getContext('2d').getImageData(x, 18, 1, 1).data;
          return { focusable: document.activeElement === rail, display: getComputedStyle(rail).display, red: pixel[0] };
        });
        assert.equal(state.display, 'none');
        assert.equal(state.focusable, false);
        assert.ok(state.red < 100, 'The hidden rail must not paint an apricot tile');
        await page.mouse.move(width / 2, 150);
        await page.mouse.wheel(0, 300);
        await page.waitForFunction(() => scrollY > 0, undefined, { polling: 20 });
      });
    }
  });

  test('glyph paint stays inside its displays during construction and at rest', async () => {
    for (const width of [320, 390, 1440]) {
      const profile = width === 1440 ? desktop : { ...mobile, viewport: { width, height: 844 } };
      await withPage(browser, profile, async page => {
        await page.addInitScript(() => {
          const roundRect = CanvasRenderingContext2D.prototype.roundRect;
          let frame;
          let embedded;
          let legacy;
          const rect = selector => document.querySelector(selector).getBoundingClientRect();
          const contained = (x, y, w, h, host) => x >= host.left - .02 && y >= host.top - .02 &&
            x + w <= host.right + .02 && y + h <= host.bottom + .02;
          CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, ...rest) {
            const result = window.glyphDraws;
            if (result) {
              const glyph = new Error().stack.match(/at (drawEmbedded|drawPixels)\b/)?.[1];
              if (glyph) {
                if (performance.now() !== frame) {
                  frame = performance.now();
                  embedded = rect('#embedded');
                  legacy = [rect('#clock'), rect('#words')];
                }
                const hosts = glyph === 'drawEmbedded' ? [embedded] : legacy;
                result[glyph]++;
                if (!result.spill && !hosts.some(host => contained(x, y, w, h, host))) {
                  result.spill = { glyph, x, y, w, h, hosts: hosts.map(host => host.toJSON()) };
                }
              }
            }
            return roundRect.call(this, x, y, w, h, ...rest);
          };
        });
        await openWithClock(page, studio);
        await page.clock.runFor(3904);
        for (const [elapsed, size] of [[32, '30'], [1920, '30'], [32, '14'], [32, '44']]) {
          await page.locator('#size').evaluate((control, value) => {
            if (control.value === value) return;
            control.value = value;
            control.dispatchEvent(new Event('input', { bubbles: true }));
          }, size);
          await page.locator('#clock').evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
          if (elapsed > 32) await page.clock.runFor(elapsed - 32);
          await page.evaluate(() => { window.glyphDraws = { drawEmbedded: 0, drawPixels: 0 }; });
          await page.clock.runFor(32);
          const result = await page.evaluate(() => {
            const rect = selector => document.querySelector(selector).getBoundingClientRect();
            const embedded = rect('#embedded');
            const draws = window.glyphDraws;
            window.glyphDraws = null;
            return {
              ...draws,
              panelSpill: embedded.left < rect('#material .panel').left ||
                embedded.right > rect('#material .panel').right ||
                embedded.top < rect('.embedded-study .mono').bottom ||
                embedded.bottom > rect('#restart').top,
            };
          });
          assert.ok(result.drawEmbedded > 0 && result.drawPixels > 0, `${width}px viewport, ${size}px block`);
          assert.equal(result.panelSpill, false);
          assert.equal(result.spill, undefined, `${width}px viewport, ${size}px block`);
        }
      });
    }
  });
}
