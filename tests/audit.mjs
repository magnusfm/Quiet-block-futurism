import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { desktop, mobile, openPrototype, origin, profiles, studio, withPage } from './browser.mjs';

const require = createRequire(import.meta.url);
const output = new URL('../test-results/', import.meta.url);
const browser = await chromium.launch();

function summarize(samples) {
  const sorted = samples.toSorted((a, b) => a - b);
  const round = number => Number(number.toFixed(2));
  return {
    samples: samples.length,
    medianMs: round(sorted[Math.floor(sorted.length / 2)]),
    p95Ms: round(sorted[Math.ceil(sorted.length * 0.95) - 1]),
    maxMs: round(sorted.at(-1)),
    over20ms: samples.filter(value => value > 20).length,
  };
}

async function performanceBaseline(page, name) {
  await page.addInitScript(() => {
    const longTasks = [];
    new PerformanceObserver(list => {
      for (const task of list.getEntries()) longTasks.push(task.duration);
    }).observe({ type: 'longtask', buffered: true });

    const frames = [];
    let last;
    function sample(now) {
      if (last !== undefined) frames.push({ now, duration: now - last });
      last = now;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    window.qbfMeasurements = { frames, longTasks };
  });

  const cdp = await page.context().newCDPSession(page);
  const stopped = once(cdp, 'Tracing.tracingComplete');
  await cdp.send('Tracing.start', {
    categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing',
    transferMode: 'ReturnAsStream',
  });
  await openPrototype(page, studio);
  await page.waitForFunction(() => performance.now() >= 8500, undefined, { timeout: 15000 });
  const { frames, longTasks } = await page.evaluate(() => window.qbfMeasurements);
  await cdp.send('Tracing.end');
  const [{ stream }] = await stopped;
  const chunks = [];
  try {
    let chunk;
    do {
      chunk = await cdp.send('IO.read', { handle: stream });
      chunks.push(Buffer.from(chunk.data, chunk.base64Encoded ? 'base64' : 'utf8'));
    } while (!chunk.eof);
  } finally {
    await cdp.send('IO.close', { handle: stream });
  }
  const trace = Buffer.concat(chunks);
  await writeFile(new URL(`${name}-performance.json.gz`, output), gzipSync(trace));
  const work = JSON.parse(trace).traceEvents
    .filter(event => event.name === 'FunctionCall' && event.args?.data?.functionName === 'frame')
    .map(event => event.dur / 1000);
  return {
    buildFrames: summarize(frames.filter(frame => frame.now < 5400).map(frame => frame.duration)),
    idleFrames: summarize(frames.filter(frame => frame.now >= 6000).map(frame => frame.duration)),
    longTasksMs: longTasks,
    ...(work.length ? { canvasFrameCallback: summarize(work) } : {}),
  };
}

async function auditAccessibility(page) {
  await openPrototype(page, studio);
  await page.keyboard.press('Tab');
  const firstFocus = await page.evaluate(() => document.activeElement.textContent.trim());
  await page.keyboard.press('Enter');
  const afterSkip = await page.evaluate(() => ({
    hash: location.hash,
    active: document.activeElement.tagName,
  }));
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const { violations, incomplete } = await page.evaluate(() => axe.run());
  const layout = await page.evaluate(() => ({
    viewportWidth: innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    navCurrent: document.querySelector('nav .active').getAttribute('aria-current'),
    initialOutlinePressed: document.querySelector('[data-demo="Outline"]').getAttribute('aria-pressed'),
    embeddedWidth: Math.round(document.querySelector('#embedded').getBoundingClientRect().width),
  }));
  return {
    firstFocus, afterSkip, layout,
    violations: violations.map(({ id, impact, nodes }) =>
      ({ id, impact, selectors: nodes.map(node => node.target) })),
    manualReview: incomplete.map(({ id, nodes }) =>
      ({ id, selectors: nodes.map(node => node.target) })),
  };
}

await mkdir(output, { recursive: true });
try {
  const result = { browser: browser.version(), platform: process.platform, performance: {}, accessibility: {} };
  for (const [name, settings] of Object.entries(profiles)) {
    console.log(`Recording ${name} performance`);
    result.performance[name] = await withPage(browser, settings, page => performanceBaseline(page, name));
  }
  for (const [name, settings] of Object.entries({
    desktop,
    mobile,
    narrow: { ...mobile, viewport: { width: 320, height: 740 } },
  })) {
    result.accessibility[name] = await withPage(browser, { ...settings, reducedMotion: 'reduce' }, auditAccessibility);
  }
  result.withoutJavaScript = await withPage(browser, { ...desktop, javaScriptEnabled: false }, async page => {
    const response = await page.goto(origin + studio);
    if (!response.ok()) throw new Error(`Preview returned ${response.status()}`);
    return page.evaluate(() => ({
      headingOpacity: getComputedStyle(document.querySelector('h1')).opacity,
      legacyClockOpacity: getComputedStyle(document.querySelector('#clock')).opacity,
      embeddedText: document.querySelector('#embedded').textContent,
    }));
  });
  const json = JSON.stringify(result, null, 2) + '\n';
  await writeFile(new URL('audit.json', output), json);
  console.log(json);
} finally {
  await browser.close();
}
