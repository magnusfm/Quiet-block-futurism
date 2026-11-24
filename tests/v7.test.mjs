import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import {
  captureFrames, desktop, frozen, mobile, openWithClock, origin,
  profiles, scrollToSection, snapshots, studio, withPage,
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
  test(`${profile} matches eight fixed-time V7 browser frames`, async () => {
    const differences = [];
    await withPage(browser, settings, page => captureFrames(page, path, async (name, actual) => {
      const filename = `${profile}-${name}.png`;
      const expected = await readFile(new URL(filename, snapshots));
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
