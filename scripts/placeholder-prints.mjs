/**
 * Neutral placeholder prints for the exhibition (docs/05, Q3).
 * Abstract tonal fields only (soft light, a horizon band, grain): never pictures of people,
 * never stand-ins for Pattie's photographs. Varied aspect ratios so the print ring's widths
 * and the darkroom develop can be tested. Replace with the supplied images when Q3 is answered.
 *
 *   node scripts/placeholder-prints.mjs
 * → public/assets/gen/prints/print-NN.webp (1600 long side) and print-NN-thumb.webp (480)
 * → src/render/placeholder-prints.json (sizes)
 */
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'public/assets/gen/prints';
mkdirSync(OUT, { recursive: true });

// w:h ratios cycled across the 30 prints
const RATIOS = [
  [4, 5],
  [3, 2],
  [1, 1],
  [2, 3],
  [5, 4],
  [4, 5],
  [3, 4],
  [3, 2],
];
// Palettes: silver gelatin, warm sepia, faded 1960s colour, cool selenium
const PALETTES = [
  ['#1b1a18', '#6e6a62', '#d9d4c8'],
  ['#2a1d14', '#8a6a4c', '#e6d3b6'],
  ['#20262a', '#7d8a86', '#e3dccb'],
  ['#3a2320', '#b07a5a', '#efd9b9'],
  ['#15181c', '#5d6670', '#cfd3d4'],
];

function rand(seed) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function svg(n, w, h) {
  const r = rand(n + 11);
  const [dark, mid, light] = PALETTES[n % PALETTES.length];
  const lx = (0.2 + r() * 0.6) * w;
  const ly = (0.15 + r() * 0.45) * h;
  const hz = (0.45 + r() * 0.3) * h;
  const blobs = Array.from({ length: 3 }, () => {
    const cx = r() * w;
    const cy = hz + (r() - 0.3) * h * 0.35;
    const rx = (0.12 + r() * 0.25) * w;
    const ry = rx * (0.3 + r() * 0.5);
    return `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="${dark}" opacity="${(0.25 + r() * 0.35).toFixed(2)}" filter="url(#soft)"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mid}"/><stop offset="${(hz / h).toFixed(2)}" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<radialGradient id="sun" cx="${(lx / w).toFixed(3)}" cy="${(ly / h).toFixed(3)}" r="0.55"><stop offset="0" stop-color="${light}" stop-opacity="0.9"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(w * 0.04).toFixed(0)}"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${n}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.18"/></feComponentTransfer></filter>
</defs>
<rect width="100%" height="100%" fill="url(#sky)"/>
<rect width="100%" height="100%" fill="url(#sun)"/>
${blobs}
<rect y="${(hz - h * 0.01).toFixed(0)}" width="100%" height="${(h * 0.02).toFixed(0)}" fill="${dark}" opacity="0.18" filter="url(#soft)"/>
<rect width="100%" height="100%" fill="url(#vig)"/>
<rect width="100%" height="100%" filter="url(#grain)"/>
</svg>`;
}

const sizes = {};
for (let n = 1; n <= 30; n++) {
  const [rw, rh] = RATIOS[(n - 1) % RATIOS.length];
  const long = 1600;
  const w = rw >= rh ? long : Math.round((long * rw) / rh);
  const h = rw >= rh ? Math.round((long * rh) / rw) : long;
  const id = String(n).padStart(2, '0');
  const buf = Buffer.from(svg(n, w, h));
  const img = sharp(buf).removeAlpha();
  await img.clone().webp({ quality: 80 }).toFile(`${OUT}/print-${id}.webp`);
  const tw = rw >= rh ? 480 : Math.round((480 * rw) / rh);
  const th = rw >= rh ? Math.round((480 * rh) / rw) : 480;
  await img.clone().resize(tw, th).webp({ quality: 72 }).toFile(`${OUT}/print-${id}-thumb.webp`);
  sizes[n] = { w, h, tw, th };
}
writeFileSync('src/render/placeholder-prints.json', JSON.stringify(sizes, null, 2) + '\n');
console.log('30 placeholder prints written to', OUT);
