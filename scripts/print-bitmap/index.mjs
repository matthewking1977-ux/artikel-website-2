// Bakes the Stay fingerprint (the SVG microtext print from src/render/print.ts) into white-on-
// transparent bitmaps, so the page never has to paint ~20,000 glyphs on curved paths at runtime.
// The page tints them with a CSS mask (and the loupe on a canvas), so any hour colour is free.
// One set per hour, each carrying only that hour's lines (docs/07, stay.microtext):
//   <hour>-1200.webp  the print on the page (up to ~600 CSS px wide at DPR 2)
//   <hour>-3200.webp  the loupe (long edge capped at 4096 px for iOS Safari)
//   <hour>.svg        the vector print, which the phone zoom view swaps in to stay sharp
// Rendered in headless Chromium with the real brand font, after fonts load.
//   npm run print-bitmap   (re-run after npm run fingerprint or a microtext change)
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'public/assets/gen/print');
const SIZES = [1200, 3195]; // widths; 3195 × 4096 is the loupe's capped size

const vite = await createServer({ root: ROOT, server: { middlewareMode: true }, logLevel: 'error' });
const { fingerprintSvg } = await vite.ssrLoadModule('/src/render/print.ts');
const hours = JSON.parse(await readFile(path.join(ROOT, 'content/hours.json'), 'utf8')).hours.map((h) => h.id);
const svgs = Object.fromEntries(hours.map((h) => [h, fingerprintSvg(`fp-${h}`, h)]));
await vite.close();

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const font = (await readFile(path.join(ROOT, 'public/fonts/ArchivoSemiExpanded.woff2'))).toString('base64');
const browser = await chromium.launch();
for (const hour of hours) {
  const svg = svgs[hour];
  await writeFile(path.join(OUT, `${hour}.svg`), svg);
  console.log(`✓ ${hour}.svg ${(svg.length / 1024).toFixed(0)} KB`);
  for (const w of SIZES) {
    const h = Math.round((w * 1000) / 780);
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><html><head><style>
@font-face { font-family: 'Archivo SemiExpanded'; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; background: transparent; }
.print-svg { display: block; width: ${w}px; height: ${h}px; color: #fff; }
.print-svg__text { fill: currentColor; font-family: 'Archivo SemiExpanded'; font-weight: 500; letter-spacing: 0.02em; text-rendering: geometricPrecision; }
</style></head><body>${svg}</body></html>`);
    await page.evaluate(async () => {
      await document.fonts.load("500 12px 'Archivo SemiExpanded'");
      await document.fonts.ready;
    });
    const ok = await page.evaluate(() => document.fonts.check("500 12px 'Archivo SemiExpanded'"));
    if (!ok) throw new Error('Archivo SemiExpanded did not load');
    const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
    // only the alpha matters (it is a mask): flat white, lossless
    const file = path.join(OUT, `${hour}-${w === 3195 ? 3200 : w}.webp`);
    const info = await sharp(png).webp({ lossless: true, effort: 6 }).toFile(file);
    console.log(`✓ ${path.relative(ROOT, file)} ${info.width}×${info.height} ${(info.size / 1024).toFixed(0)} KB`);
    await page.close();
  }
}
await browser.close();
