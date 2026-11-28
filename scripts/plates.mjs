// Pre-renders one still Chladni plate per hour (docs/04 §3, reduced motion and Phase 0).
// Same maths the live plate will use: grains settle on the nodal lines of
//   f(x, y) = cos(nπx)·cos(mπy) − cos(mπx)·cos(nπy)
// for each hour's resting mode (n, m) from content/hours.json.
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const { hours } = JSON.parse(await readFile(path.join(ROOT, 'content/hours.json'), 'utf8'));
const OUT = path.join(ROOT, 'public/assets/gen/plates');
await mkdir(OUT, { recursive: true });

const S = 1200;
const GRAINS = 140000;
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

for (const h of hours) {
  const [n, m] = h.sound.plateMode;
  const buf = new Float32Array(S * S);
  const f = (x, y) =>
    Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
  let placed = 0;
  while (placed < GRAINS) {
    const x = rnd();
    const y = rnd();
    const v = Math.abs(f(x, y));
    // grains collect where |f| is near zero; a few stragglers stay scattered
    if (rnd() > Math.exp(-v * 26) && rnd() > 0.012) continue;
    const px = Math.floor(x * S);
    const py = Math.floor(y * S);
    buf[py * S + px] += 0.55 + rnd() * 0.6;
    placed++;
  }
  const rgb = Buffer.alloc(S * S * 3);
  for (let i = 0; i < S * S; i++) {
    const px = i % S;
    const py = (i / S) | 0;
    // graphite plate with a soft top light
    const dx = px / S - 0.5;
    const dy = py / S - 0.32;
    const light = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.5);
    const base = 20 + light * 22;
    const g = Math.min(1, buf[i]);
    // brass grains
    rgb[i * 3] = Math.round(base + g * (214 - base));
    rgb[i * 3 + 1] = Math.round(base + 3 + g * (170 - base));
    rgb[i * 3 + 2] = Math.round(base + 1 + g * (108 - base));
  }
  await sharp(rgb, { raw: { width: S, height: S, channels: 3 } })
    .blur(0.45)
    .webp({ quality: 80 })
    .toFile(path.join(OUT, `plate-${h.id}.webp`));
  console.log(`✓ plate-${h.id}  mode (${n}, ${m})`);
}
