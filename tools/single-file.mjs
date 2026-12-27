// Packs the whole game into one HTML file: `node tools/single-file.mjs out.html`.
// The 3D library and fonts load from public CDNs in that copy; everything else is inside it.
import { readFile, readdir, writeFile } from 'node:fs/promises';

const game = new URL('../game/', import.meta.url);
const text = f => readFile(new URL(f, game), 'utf8');
const data = async (f, type) => `data:${type};base64,${(await readFile(new URL(f, game))).toString('base64')}`;
const inline = {};
for (const f of await readdir(new URL('img/', game))) if (f.endsWith('.webp')) inline[`img/${f}`] = await data(`img/${f}`, 'image/webp');
for (const f of await readdir(new URL('sounds/', game))) if (f.endsWith('.mp3')) inline[`sounds/${f}`] = await data(`sounds/${f}`, 'audio/mpeg');
const css = (await text('style.css')).replace(/@font-face\{[^}]*\}\n?/g, '');
const swap = (html, from, to) => { if (!html.includes(from)) throw new Error(`Not found: ${from}`); return html.replace(from, () => to); };
let html = await text('index.html');
html = swap(html, '<link rel="stylesheet" href="style.css">', `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bowlby+One&family=Lexend:wght@600;800&display=swap">\n<style>\n${css}</style>`);
html = swap(html, '<script src="vendor/three.min.js"></script>', '<script src="https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js"></script>');
html = swap(html, '<script src="js/sound.js"></script>', `<script>window.INLINE = ${JSON.stringify(inline)};</script>\n<script>\n${await text('js/sound.js')}</script>`);
html = swap(html, '<script src="js/game.js"></script>', `<script>\n${await text('js/game.js')}</script>`);
const out = process.argv[2] || 'stadium-stompers.html';
await writeFile(out, html);
console.log(`${out}: ${(html.length / 1048576).toFixed(1)} MB`);
