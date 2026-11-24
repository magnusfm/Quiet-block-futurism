import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { captureFrames, frozen, profiles, snapshots, withPage } from './browser.mjs';

await mkdir(snapshots, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [profile, settings] of Object.entries(profiles)) {
    await withPage(browser, settings, page => captureFrames(page, frozen, async (name, png) => {
      const filename = `${profile}-${name}.png`;
      await writeFile(new URL(filename, snapshots), png);
      console.log(filename);
    }));
  }
} finally {
  await browser.close();
}
