/**
 * The Stay fingerprint as markup (docs/04 §4). Used only by scripts/print-bitmap, which bakes it
 * into the bitmaps the page shows (live SVG text this dense is far too slow to repaint). Ridge paths come from scripts/fingerprint
 * (src/modules/stay/fingerprint.svg.ts); each ridge longer than 40 px carries one line of the
 * microtext on a <textPath>, repeated until the ridge is full and fitted exactly with textLength.
 * Each hour has its own print: its eight lines go round the whorl in order.
 * Shorter ridges are plain strokes. The text is aria-hidden here: the same lines are in a
 * visually hidden list next to the print.
 */
import microtext from '../../content/stay-microtext.json';
import hoursData from '../../content/hours.json';
import { PATHS, VIEWBOX } from '../modules/stay/fingerprint.svg';
import { esc } from './util';

/** Font size in viewBox units: 3.2 px on screen when the print is 540 px wide (1440 × 900). */
export const PRINT_FONT = 4.6;
const CHAR = PRINT_FONT * 0.56; // average advance in Archivo SemiExpanded 500, with .02em tracking
const SEP = ' · ';
const MIN_TEXT = 40 / (540 / 780); // 40 screen px, in viewBox units

function fill(line: string, len: number): string {
  const per = (line.length + SEP.length) * CHAR;
  const n = Math.max(1, Math.round((len + SEP.length * CHAR) / per));
  let s = Array.from({ length: n }, () => line).join(SEP);
  // a ridge shorter than one line: cut on a word boundary
  if (s.length * CHAR > len * 1.25) {
    const words = line.split(' ');
    s = '';
    for (const w of words) if ((s + ' ' + w).trim().length * CHAR <= len) s = (s + ' ' + w).trim();
    s ||= words[0];
  }
  return s;
}

/** With `only`, every ridge carries that hour's lines (one print per hour, Matt 2026-12-01);
 *  without it, the lines go round the whorl through all six hours. */
export function fingerprintSvg(idPrefix = 'fp', only?: string): string {
  const hourIds = (hoursData.hours as { id: string }[]).map((h) => h.id);
  const lines = microtext.lines as Record<string, string[]>;
  const defs: string[] = [];
  const text: string[] = [];
  const strokes: string[] = [];
  let t = 0;
  PATHS.forEach((p, i) => {
    if (p.len < MIN_TEXT) {
      strokes.push(`<path d="${p.d}"/>`);
      return;
    }
    const id = `${idPrefix}-${i}`;
    defs.push(`<path id="${id}" d="${p.d}"/>`);
    const hour = only ?? hourIds[t % hourIds.length];
    const pool = lines[hour];
    const line = only ? pool[t % pool.length] : pool[Math.floor(t / hourIds.length) % pool.length];
    t++;
    text.push(
      `<text><textPath href="#${id}" textLength="${p.len}" lengthAdjust="spacing">${esc(fill(line, p.len))}</textPath></text>`,
    );
  });
  return `<svg class="print-svg" viewBox="${VIEWBOX}" aria-hidden="true" focusable="false">
<defs>${defs.join('')}</defs>
<g class="print-svg__text" font-size="${PRINT_FONT}">${text.join('')}</g>
<g class="print-svg__strokes" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">${strokes.join('')}</g>
</svg>`;
}
