import { hourView } from '../../ui/hour-view';

/**
 * 04 · Stay. PHASE 0: texture selector with an instant swap; the print takes each hour's
 * explicit colour pair from the texture's data attributes (never mix-blend-mode).
 * Phase 4 adds the real fingerprint, the pinned hours, Ken Burns and the loupe.
 */
export function init(root: HTMLElement): () => void {
  return hourView(root, 'stay', (_h, active) => {
    const tex = active.find((p) => p.dataset.akPrintColor);
    if (!tex) return;
    root.style.setProperty('--print-color', tex.dataset.akPrintColor!);
    root.style.setProperty('--print-opacity', tex.dataset.akPrintOpacity ?? '0.9');
    const img = tex.querySelector('img');
    if (img) root.style.setProperty('--print-glow', img.style.backgroundColor || 'transparent');
  });
}
