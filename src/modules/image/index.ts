import { hourView } from '../../ui/hour-view';

/**
 * 02 · Image. PHASE 0: the static layout (docs/04 §2 reduced motion). The chips, or a click on
 * a frame in the strip, bring that hour up into the large view and move the shared hour.
 * Phase 2 adds the pinned viewfinder, the light-wipe shader, the cursor and "Your roll".
 */
export function init(root: HTMLElement): () => void {
  return hourView(root, 'image');
}
