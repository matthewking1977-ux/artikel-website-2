/**
 * PHASE 0 PLACEHOLDER for the Stay fingerprint.
 * A procedural stand-in (warped concentric loops, no real print) so the Stay layout can be
 * reviewed. Phase 4 replaces it with the real output of scripts/fingerprint: ridge paths that
 * carry the microtext on <textPath>.
 */
function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function placeholderPrint(): string {
  const r = rand(7);
  const cx = 200;
  const cy = 212;
  const paths: string[] = [];
  for (let i = 0; i < 44; i++) {
    const rad = 6 + i * 4.1;
    const pts: string[] = [];
    const phase = r() * Math.PI * 2;
    // a short gap per ring, so it reads as ridges rather than contour lines
    const gapAt = r() * Math.PI * 2;
    const gapLen = i > 4 ? 0.12 + r() * 0.25 : 0;
    const steps = 90;
    let started = false;
    for (let k = 0; k <= steps; k++) {
      const t = (k / steps) * Math.PI * 2;
      const d = Math.abs(((t - gapAt + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d < gapLen) {
        started = false;
        continue;
      }
      const warp = 1 + 0.035 * Math.sin(t * 2 + phase * 0.2) + 0.015 * Math.sin(t * 3 + i * 0.25);
      const x = cx + Math.cos(t) * rad * 0.78 * warp;
      const y = cy + Math.sin(t) * rad * warp - i * 0.9;
      // clip to the oval silhouette of a print
      const ox = (x - 200) / 150;
      const oy = (y - 210) / 195;
      if (ox * ox + oy * oy > 1) {
        started = false;
        continue;
      }
      pts.push(`${started ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
      started = true;
    }
    paths.push(`<path d="${pts.join('')}"/>`);
  }
  return `<svg class="print-svg" viewBox="0 0 400 420" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">${paths.join(
    '',
  )}</g></svg><span class="print-svg__note tbc">[Placeholder print. Phase 4 builds the real one from microtext.]</span>`;
}
