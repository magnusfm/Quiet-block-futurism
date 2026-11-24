import assert from 'node:assert/strict';

export const origin = 'http://127.0.0.1:8000';
export const frozen = '/reference/v7.html';
export const studio = '/';
export const desktop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
export const mobile = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
};
export const profiles = { desktop, mobile };
export const snapshots = new URL('./snapshots/', import.meta.url);
export const studioSnapshots = new URL('./studio-snapshots/', import.meta.url);

export function usesStudioSnapshot(path, profile, name) {
  return path === studio && (profile === 'mobile' || name === 'material');
}

export async function withPage(browser, settings, run) {
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', ...settings });
  context.setDefaultTimeout(5000);
  try {
    return await run(await context.newPage());
  } finally {
    await context.close();
  }
}

export async function openPrototype(page, path) {
  const response = await page.goto(origin + path);
  assert.equal(response.status(), 200);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector('figure img').decode();
  });
}

export async function openWithClock(page, path) {
  const start = new Date('2026-11-24T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await openPrototype(page, path);
}

export async function scrollToSection(page, id) {
  await page.locator(id).evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
  await page.clock.runFor(384);
}

export async function captureFrames(page, path, save) {
  const capture = async name => save(name, await page.screenshot());

  // Start the capture clock at zero before V7 initializes. Each rendered frame
  // advances by 16 ms regardless of host timing or navigation latency.
  await page.addInitScript(() => {
    const nativeFrame = requestAnimationFrame.bind(window);
    let now = 0;
    let id = 0;
    let callbacks = new Map();
    Object.defineProperty(performance, 'now', { value: () => now });
    window.requestAnimationFrame = callback => {
      callbacks.set(++id, callback);
      return id;
    };
    window.cancelAnimationFrame = frame => callbacks.delete(frame);
    window.qbfCaptureClock = {
      advance(duration) {
        for (let elapsed = 0; elapsed < duration; elapsed += 16) {
          now += 16;
          const pending = callbacks;
          callbacks = new Map();
          for (const callback of pending.values()) callback(now);
        }
      },
      paint: () => new Promise(resolve => nativeFrame(() => nativeFrame(resolve))),
    };
  });
  const advance = duration => page.evaluate(ms => window.qbfCaptureClock.advance(ms), duration);
  const scroll = async id => {
    await page.locator('#' + id).evaluate(async element => {
      element.scrollIntoView({ behavior: 'instant' });
      await window.qbfCaptureClock.paint();
    });
    await advance(384);
  };

  await openPrototype(page, path);
  // Freeze the CSS interpolation separately. V7's Canvas and inline opacity
  // still follow the animation checkpoints.
  await page.addStyleTag({
    content: '*, *::before, *::after { transition: none !important; animation: none !important; } .pulse { display: none !important; }',
  });
  await advance(32);
  await capture('construction-start');
  await advance(2976);
  await capture('construction-in-progress');
  await advance(2592);
  await capture('experience');
  await scroll('material');
  await advance(3200);
  await capture('material');
  for (const id of ['lab', 'actions']) {
    await scroll(id);
    await capture(id);
  }
  await page.getByRole('button', { name: 'Solid ↗' }).click();
  await page.mouse.move(0, 0);
  await advance(720);
  await capture('actions-confirmed');
  await scroll('footer');
  await capture('footer');
}
