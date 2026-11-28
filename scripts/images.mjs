// Responsive image pipeline (docs/02 §2).
// Reads every image under assets-src/ref (originals; kept out of public/ so they aren't deployed), skipping
// _hold-licence-check, and writes AVIF / WebP / JPEG at 640 / 1280 / 1920 / 2560 px
// widths plus a 24 px LQIP into public/assets/img. A manifest for the render layer
// goes to src/render/images.json.
//   npm run images            (incremental: skips files that are already up to date)
//   npm run images -- --force (rebuild everything)
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const SOURCES = [path.join(ROOT, 'assets-src/ref')];
const OUT = path.join(ROOT, 'public/assets/img');
const MANIFEST = path.join(ROOT, 'src/render/images.json');
const WIDTHS = [640, 1280, 1920, 2560];
const SKIP = new Set(['_hold-licence-check']);
const FORCE = process.argv.includes('--force');

async function exists(p) {
  try { return await stat(p); } catch { return null; }
}

async function walk(dir, base = dir) {
  const out = [];
  if (!(await exists(dir))) return out;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p, base)));
    else if (/\.(jpe?g|png|webp|tiff?)$/i.test(e.name)) out.push({ file: p, rel: path.relative(base, p) });
  }
  return out;
}

const manifest = {};
const files = (await Promise.all(SOURCES.map((s) => walk(s)))).flat();
sharp.concurrency(2);

for (const { file, rel } of files) {
  const key = rel.replace(/\.[^.]+$/, '').split(path.sep).join('/');
  const outDir = path.join(OUT, key);
  await mkdir(outDir, { recursive: true });
  const src = sharp(file).rotate();
  const meta = await src.metadata();
  const srcW = meta.autoOrient?.width ?? meta.width;
  const srcH = meta.autoOrient?.height ?? meta.height;
  const widths = WIDTHS.filter((w) => w <= srcW);
  if (!widths.length || widths.at(-1) < Math.min(srcW, 2560)) widths.push(Math.min(srcW, 2560));
  const srcTime = (await stat(file)).mtimeMs;

  for (const w of widths) {
    for (const [fmt, opts] of [
      ['avif', { quality: 50, effort: 4 }],
      ['webp', { quality: 72 }],
      ['jpg', { quality: 78, mozjpeg: true, progressive: true }],
    ]) {
      const target = path.join(outDir, `${w}.${fmt}`);
      const t = await exists(target);
      if (!FORCE && t && t.mtimeMs > srcTime) continue;
      const pipe = sharp(file).rotate().resize({ width: w, withoutEnlargement: true });
      if (fmt === 'avif') await pipe.avif(opts).toFile(target);
      else if (fmt === 'webp') await pipe.webp(opts).toFile(target);
      else await pipe.jpeg(opts).toFile(target);
    }
  }

  const lqipBuf = await sharp(file).rotate().resize({ width: 24 }).blur(0.6).webp({ quality: 40 }).toBuffer();
  const { dominant } = await sharp(file).rotate().resize({ width: 64 }).stats();
  manifest[key] = {
    width: srcW,
    height: srcH,
    widths,
    base: `/assets/img/${key}`,
    lqip: `data:image/webp;base64,${lqipBuf.toString('base64')}`,
    dominant: `rgb(${dominant.r} ${dominant.g} ${dominant.b})`,
  };
  console.log(`✓ ${key}  ${srcW}×${srcH}  [${widths.join(', ')}]`);
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`\n${Object.keys(manifest).length} images → public/assets/img, manifest → src/render/images.json`);
