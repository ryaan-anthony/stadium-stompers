// Draws the app icon from the game's own fire truck. Run `node tools/icon.mjs`.
import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { serve } from '../tests/serve.mjs';

const server = await serve();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
await page.goto(`http://127.0.0.1:${server.address().port}`);
await page.waitForFunction('window.__g', null, { timeout: 90000 });
await page.evaluate(() => { window.__hold = 1; });
const [art, store] = await page.evaluate(async () => {
  const truck = new Image();
  truck.src = __g.portrait(0, 1400, 1400, 33)[1];
  await truck.decode();
  // Android trims the outer third to its own shape, so everything that matters stays in the middle
  const draw = (size, bg) => {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = size;
    x.scale(size / 432, size / 432);
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 432, 432); }
    x.fillStyle = '#ff4b2b'; x.beginPath(); x.arc(216, 216, 139, 0, 7); x.fill();
    x.fillStyle = '#ffc91f'; x.beginPath(); x.arc(216, 216, 126, 0, 7); x.fill();
    x.save(); x.beginPath(); x.arc(216, 216, 126, 0, 7); x.clip();
    x.fillStyle = '#b4602c'; x.fillRect(80, 262, 280, 120);
    x.restore();
    x.drawImage(truck, 216 - 152, 216 - 158, 304, 304);
    return c;
  };
  const big = draw(768, '#2c2158'), s = document.createElement('canvas');
  s.width = s.height = 512;
  s.getContext('2d').drawImage(big, 128, 128, 512, 512, 0, 0, 512, 512);
  return [draw(432).toDataURL('image/png'), s.toDataURL('image/png')];
});
const save = async (path, url) => { const f = new URL('../' + path, import.meta.url); await mkdir(new URL('.', f), { recursive: true }); await writeFile(f, Buffer.from(url.split(',')[1], 'base64')); };
await save('android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_art.png', art);
await save('store/icon-512.png', store);
await browser.close();
server.close();
