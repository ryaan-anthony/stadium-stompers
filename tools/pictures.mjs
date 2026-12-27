// Redraws the truck pictures on the start screen (game/img). Run `npm run pictures` after changing a truck.
import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { serve } from '../tests/serve.mjs';

const server = await serve();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
await page.goto(`http://127.0.0.1:${server.address().port}`);
await page.waitForFunction('window.__g', null, { timeout: 90000 });
await page.evaluate(() => { window.__hold = 1; });
const dir = new URL('../game/img/', import.meta.url);
await mkdir(dir, { recursive: true });
const count = await page.evaluate(() => __g.TR.length);
for (let i = 0; i < count; i++) {
  const [name, url] = await page.evaluate(i => __g.portrait(i), i);
  await writeFile(new URL(`${name}.webp`, dir), Buffer.from(url.split(',')[1], 'base64'));
  console.log(name);
}
await browser.close();
server.close();
