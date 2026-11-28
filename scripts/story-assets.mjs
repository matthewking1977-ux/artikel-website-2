// Story sequence assets (docs/04 §1, Phase 1). Writes into public/assets/gen/story:
//   - large WebGL textures that the responsive pipeline caps at 2560 px (face 3200, macro 4096/2048)
//   - fallback depth images for the lens-stop scenes, drawn as soft near / mid / far shapes
//     (docs/04: "three hand-painted masks"). Grey = distance: 0 near, 1 far.
// When scripts/depth/depth.py has produced a real depth map (public/assets/gen/depth/<scene>.png),
// the Story module prefers it; this fallback stays as the default.
//   npm run story-assets
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const REF = path.join(ROOT, 'assets-src/ref');
const OUT = path.join(ROOT, 'public/assets/gen/story');
await mkdir(OUT, { recursive: true });

async function tex(src, width, name, quality = 82) {
  await sharp(path.join(REF, src))
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality, smartSubsample: true })
    .toFile(path.join(OUT, name));
  console.log(`✓ ${name}`);
}

await tex('story/story-01-eye-face.jpg', 3200, 'face-3200.webp');
await tex('story/story-02-eye-macro.jpg', 4096, 'macro-4096.webp', 80);
await tex('story/story-02-eye-macro.jpg', 2048, 'macro-2048.webp', 80);
await tex('alternates/story-alt-eye-golden.jpg', 1926, 'golden-1926.webp');
await tex('story/story-05-behind-the-lens.jpg', 2560, 'btl-2560.webp');

// ---- fallback depth (SVG shapes in a 1000-unit box, blurred) ----
const g = (v) => {
  const c = Math.round(v * 255);
  return `rgb(${c},${c},${c})`;
};
const grad = (id, x1, y1, x2, y2, a, b) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${g(a)}"/><stop offset="1" stop-color="${g(b)}"/></linearGradient>`;

// image-01-dawn (square): doorway in the foreground, a curtained door panel on the right wall,
// the chair, lamp and window in the room beyond.
const dawn = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
<defs>
${grad('ceil', 0, 0, 0, 180, 0.3, 0.85)}
${grad('floor', 0, 1000, 0, 790, 0.12, 0.72)}
${grad('wallR', 950, 0, 510, 0, 0.1, 0.5)}
</defs>
<rect width="1000" height="1000" fill="${g(0.92)}"/>
<rect width="1000" height="185" fill="url(#ceil)"/>
<polygon points="510,150 950,0 950,1000 760,1000 510,800" fill="url(#wallR)"/>
<polygon points="400,150 515,140 515,790 400,780" fill="${g(0.45)}"/>
<polygon points="55,795 400,780 520,800 780,1000 55,1000" fill="url(#floor)"/>
<polygon points="490,180 560,60 700,30 720,930 655,935 560,880 490,860" fill="${g(0.2)}"/>
<polygon points="180,390 310,390 315,470 260,480 255,600 230,600 225,480 180,470" fill="${g(0.72)}"/>
<polygon points="70,640 165,600 230,560 330,535 395,560 395,800 330,830 330,860 315,860 160,920 140,920 65,800" fill="${g(0.66)}"/>
<rect x="0" y="0" width="58" height="1000" fill="${g(0.05)}"/>
<rect x="948" y="0" width="52" height="1000" fill="${g(0.06)}"/>
</svg>`;

// story-05-behind-the-lens (3:2): window wall far, walls converging, beds and desk in the middle.
const btl = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="667" viewBox="0 0 1000 667">
<defs>
${grad('ceil', 0, 0, 0, 165, 0.22, 0.85)}
${grad('floor', 0, 667, 0, 430, 0.1, 0.72)}
${grad('wallL', 0, 0, 225, 0, 0.1, 0.82)}
${grad('wallR', 1000, 0, 650, 0, 0.28, 0.8)}
</defs>
<rect width="1000" height="667" fill="${g(0.95)}"/>
<rect width="1000" height="168" fill="url(#ceil)"/>
<rect y="425" width="1000" height="242" fill="url(#floor)"/>
<polygon points="0,0 225,150 225,430 0,560" fill="url(#wallL)"/>
<polygon points="1000,0 650,160 650,400 1000,380" fill="url(#wallR)"/>
<polygon points="515,300 760,300 760,445 515,445" fill="${g(0.56)}"/>
<polygon points="625,370 1000,360 1000,595 640,560" fill="${g(0.34)}"/>
<polygon points="70,345 360,345 360,520 300,540 150,540 70,520" fill="${g(0.5)}"/>
<polygon points="135,215 210,215 205,345 150,345" fill="${g(0.6)}"/>
<polygon points="795,245 862,245 858,372 800,372" fill="${g(0.52)}"/>
</svg>`;

for (const [name, svg, w, h] of [
  ['dawn-depth.png', dawn, 1024, 1024],
  ['btl-depth.png', btl, 1024, 683],
]) {
  await sharp(Buffer.from(svg))
    .resize(w, h)
    .blur(5)
    .greyscale()
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, name));
  console.log(`✓ ${name}`);
}
