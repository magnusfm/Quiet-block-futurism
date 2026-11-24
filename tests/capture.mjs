import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { captureFrames, frozen, profiles, snapshots, studio, studioSnapshots, usesStudioSnapshot, withPage } from './browser.mjs';

const path = process.argv.includes('--studio') ? studio : frozen;
const directory = path === studio ? studioSnapshots : snapshots;
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [profile, settings] of Object.entries(profiles)) {
    await withPage(browser, settings, page => captureFrames(page, path, async (name, png) => {
      if (path === studio && !usesStudioSnapshot(path, profile, name)) return;
      const filename = `${profile}-${name}.png`;
      await writeFile(new URL(filename, directory), png);
      console.log(filename);
    }));
  }
} finally {
  await browser.close();
}
