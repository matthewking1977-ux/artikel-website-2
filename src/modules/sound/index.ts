import { hourView } from '../../ui/hour-view';

/**
 * 03 · Sound. PHASE 0: the still plate per hour and the track list as an hour selector.
 * The dial is wired to the sound store by main.ts (it stores the setting but plays nothing yet).
 * Phase 3 adds the Web Audio engine and the GPU Chladni plate.
 */
export function init(root: HTMLElement): () => void {
  return hourView(root, 'sound');
}
