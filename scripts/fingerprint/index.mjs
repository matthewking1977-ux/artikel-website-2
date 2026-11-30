// The Stay fingerprint (docs/04 §4), generated procedurally. Never traced from a real print.
//   1. A scalar "ridge phase" field for a whorl: elliptical distance from an off-centre core
//      (aspect 0.78) plus a spiral twist, bent towards flat ridges below the core (the deltas)
//      and warped by low-frequency noise.
//   2. Iso-lines of that field (d3-contour), clipped to the oval silhouette, then broken at
//      minutiae: ridge endings (short gaps) and forks (a short branch joining a neighbour).
//   3. Chaikin smoothing (2 passes) and Ramer–Douglas–Peucker (ε 0.4), then path data and lengths.
// Output: src/modules/stay/fingerprint.svg.ts and a plain stroked preview SVG.
//   npm run fingerprint [-- --seed 7]
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { contours } from 'd3-contour';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const SEED = Number(args[args.indexOf('--seed') + 1]) || 7;

// ---- seeded random ----
let s = SEED * 2654435761;
const rnd = () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- smooth value noise ----
const G = 16;
const lattice = Array.from({ length: (G + 1) * (G + 1) }, rnd);
const fade = (t) => t * t * (3 - 2 * t);
function noise(x, y) {
  // x, y in 0..1 (wrapped, so offsets are safe)
  x = ((x % 1) + 1) % 1;
  y = ((y % 1) + 1) % 1;
  const gx = x * (G - 1),
    gy = y * (G - 1);
  const ix = Math.max(0, Math.min(G - 2, Math.floor(gx))),
    iy = Math.max(0, Math.min(G - 2, Math.floor(gy)));
  const fx = fade(gx - ix),
    fy = fade(gy - iy);
  const v = (i, j) => lattice[j * (G + 1) + i];
  const a = v(ix, iy) + (v(ix + 1, iy) - v(ix, iy)) * fx;
  const b = v(ix, iy + 1) + (v(ix + 1, iy + 1) - v(ix, iy + 1)) * fx;
  return (a + (b - a) * fy) * 2 - 1;
}

// ---- geometry: the print lives in a 780 × 1000 box (aspect 0.78) ----
const W = 780,
  H = 1000;
const CX = W / 2,
  CY = H / 2;
const RX = W * 0.47,
  RY = H * 0.47;
const CORE = [W * 0.47 + (rnd() - 0.5) * 30, H * 0.44 + (rnd() - 0.5) * 30];
const SPACING = 10.4; // px between ridges at the core

const insideOval = (x, y, m = 0) => ((x - CX) / (RX - m)) ** 2 + ((y - CY) / (RY - m)) ** 2 <= 1;

function field(x, y) {
  const wx = x + noise(x / W, y / H) * 16,
    wy = y + noise(0.2 + 0.6 * (y / H), 0.3 + 0.6 * (x / W)) * 16;
  const dx = (wx - CORE[0]) / 0.86,
    dy = wy - CORE[1];
  const r = Math.hypot(dx, dy);
  const th = Math.atan2(dy, dx);
  // the whorl: concentric loops, a little egg-shaped around the core
  const loops = (r * (1 + 0.08 * Math.sin(th - 0.6))) / SPACING;
  // below the core the ridges flatten into arches that sweep past both deltas
  const below = Math.max(0, (wy - CORE[1] - 90) / 260);
  const w = Math.min(1, below * below);
  const arch = (wy - CORE[1]) / SPACING + (0.0011 * (wx - CORE[0]) ** 2) / SPACING;
  return loops * (1 - w) + arch * w;
}

// ---- sample and contour ----
const SCALE = 2; // grid cells per box pixel
const NX = Math.round(W / SCALE),
  NY = Math.round(H / SCALE);
const values = new Float64Array(NX * NY);
let lo = Infinity,
  hi = -Infinity;
for (let j = 0; j < NY; j++)
  for (let i = 0; i < NX; i++) {
    const x = (i + 0.5) * SCALE,
      y = (j + 0.5) * SCALE;
    const v = field(x, y);
    values[j * NX + i] = v;
    if (insideOval(x, y)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
const levels = [];
for (let l = Math.ceil(lo) + 0.5; l < hi; l += 1) levels.push(l);
const iso = contours().size([NX, NY]).thresholds(levels)(values);

// polylines in box pixels, split where they leave the oval
let lines = [];
for (const c of iso)
  for (const poly of c.coordinates)
    for (const ring of poly) {
      let cur = [];
      for (const [i, j] of ring) {
        const x = i * SCALE,
          y = j * SCALE;
        if (insideOval(x, y, 4)) cur.push([x, y]);
        else if (cur.length) {
          lines.push(cur);
          cur = [];
        }
      }
      if (cur.length) lines.push(cur);
    }
const plen = (pts) =>
  pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
lines = lines.filter((l) => plen(l) > 14);

// ---- minutiae ----
const gap = (line, at, size) => {
  // remove `size` px of ridge around index `at`
  let a = at,
    b = at,
    d = 0;
  while (a > 0 && d < size / 2) {
    d += Math.hypot(line[a][0] - line[a - 1][0], line[a][1] - line[a - 1][1]);
    a--;
  }
  d = 0;
  while (b < line.length - 1 && d < size / 2) {
    d += Math.hypot(line[b + 1][0] - line[b][0], line[b + 1][1] - line[b][1]);
    b++;
  }
  return [line.slice(0, a + 1), line.slice(b)];
};
const long = () => lines.map((l, i) => [l, i]).filter(([l]) => plen(l) > 220);
const endings = 6 + Math.floor(rnd() * 5);
for (let k = 0; k < endings; k++) {
  const c = long();
  const [l, i] = c[Math.floor(rnd() * c.length)];
  const at = Math.floor(l.length * (0.25 + rnd() * 0.5));
  const parts = gap(l, at, 14 + rnd() * 16).filter((p) => p.length > 1);
  lines.splice(i, 1, ...parts);
}
const forks = 3 + Math.floor(rnd() * 3);
const branches = [];
for (let k = 0; k < forks; k++) {
  const c = long();
  const [l, i] = c[Math.floor(rnd() * c.length)];
  const at = Math.floor(l.length * (0.3 + rnd() * 0.4));
  const p = l[at];
  // the nearest point on another ridge, one spacing away
  let best = null,
    bd = Infinity;
  for (const [m, mi] of lines.map((m, mi) => [m, mi]))
    if (mi !== i)
      for (let q = 0; q < m.length; q += 2) {
        const d = Math.hypot(m[q][0] - p[0], m[q][1] - p[1]);
        if (d > SPACING * 0.6 && d < bd) {
          bd = d;
          best = [mi, q];
        }
      }
  if (!best || bd > SPACING * 1.8) continue;
  const [mi, q] = best;
  const m = lines[mi];
  const target = m[Math.min(m.length - 1, q + 4)];
  // the neighbour ends just past the join, so the two read as one ridge splitting in two
  const parts = gap(m, Math.min(m.length - 1, q + 6), 18).filter((x) => x.length > 1);
  lines.splice(mi, 1, ...parts);
  const mid = [(p[0] + target[0]) / 2 + (rnd() - 0.5) * 3, (p[1] + target[1]) / 2 + (rnd() - 0.5) * 3];
  branches.push([p, mid, target]);
}
lines.push(...branches);

// ---- smooth and simplify ----
const chaikin = (pts) => {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
    out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
  }
  out.push(pts[pts.length - 1]);
  return out;
};
const rdp = (pts, eps) => {
  if (pts.length < 3) return pts;
  const [p0, pn] = [pts[0], pts[pts.length - 1]];
  if (Math.hypot(pn[0] - p0[0], pn[1] - p0[1]) < 1e-6) {
    // a closed ring: simplify the two halves
    const h = pts.length >> 1;
    return [...rdp(pts.slice(0, h + 1), eps).slice(0, -1), ...rdp(pts.slice(h), eps)];
  }
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  let idx = 0,
    md = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L;
    if (d > md) {
      md = d;
      idx = i;
    }
  }
  if (md <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
};
lines = lines.map((l) => rdp(chaikin(chaikin(l)), 0.4)).filter((l) => l.length > 1);

// ---- order around the whorl: by angle around the core, then outwards ----
const centroid = (l) => l.reduce((a, p) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]);
lines.sort((a, b) => {
  const ca = centroid(a),
    cb = centroid(b);
  const ra = Math.hypot(ca[0] - CORE[0], ca[1] - CORE[1]),
    rb = Math.hypot(cb[0] - CORE[0], cb[1] - CORE[1]);
  return ra - rb;
});

const f1 = (n) => n.toFixed(1).replace(/\.0$/, '');
const paths = lines.map((l) => ({
  d: 'M' + l.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L'),
  len: Math.round(plen(l) * 10) / 10,
}));

// ---- write ----
const out = `// Generated by scripts/fingerprint (seed ${SEED}). Do not edit: run \`npm run fingerprint\`.
// A procedural whorl: ${paths.length} ridge paths, ${endings} ridge endings, ${branches.length} forks.
// Never traced from a real fingerprint.
export const VIEWBOX = '0 0 ${W} ${H}';
export const PATHS: ReadonlyArray<{ d: string; len: number }> = ${JSON.stringify(paths)};
`;
await mkdir(path.join(ROOT, 'src/modules/stay'), { recursive: true });
await writeFile(path.join(ROOT, 'src/modules/stay/fingerprint.svg.ts'), out);
const preview = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 ${W + 40} ${H + 40}" width="${W + 40}" height="${H + 40}"><rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" fill="#F3EFE6"/><g fill="none" stroke="#1C2420" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${paths
  .map((p) => `<path d="${p.d}"/>`)
  .join('')}</g></svg>`;
await mkdir(path.join(ROOT, 'scripts/fingerprint/out'), { recursive: true });
await writeFile(path.join(ROOT, 'scripts/fingerprint/out/preview.svg'), preview);
const lens = paths.map((p) => p.len);
console.log(
  `✓ ${paths.length} ridges (${lens.filter((l) => l < 40).length} under 40 px), ${endings} endings, ${branches.length} forks, seed ${SEED}`,
);
