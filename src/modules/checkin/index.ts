/**
 * 05 · Ready to check in? (docs/04 §5).
 *  - Motion allowed, every screen size: the stage pins while scrolling opens the doors
 *    (--open 0 → 1 drives the door panels, the light and a copper flood); the door sound plays
 *    once at 30% open (only if sound is on); past 70% the registration card rises into the
 *    opening and then scrolls up over the open doors, inline, no sheet. Phones get a shorter
 *    sequence (100 vh of scroll against 150 vh on wide screens, set in checkin.css).
 *    When the realistic door frames arrive, a frame-sequence canvas replaces the panels and reads
 *    the same --open value.
 *  - Reduced motion, no JS: the static layout (doors ajar, then the card inline).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { door } from '../../stores/sound';

export function init(root: HTMLElement): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = root.querySelector<HTMLElement>('.checkin__stage');
  const spacer = root.querySelector<HTMLElement>('.checkin__spacer');
  if (reduced || !stage || !spacer) return () => {};

  gsap.registerPlugin(ScrollTrigger);
  let knocked = false;
  const set = (p: number) => {
    stage.style.setProperty('--open', p.toFixed(4));
    if (p >= 0.3 && !knocked) {
      knocked = true;
      door();
    }
    if (p < 0.05) knocked = false;
    root.classList.toggle('is-arrived', p >= 0.7);
  };

  root.classList.add('is-pinned');
  // "Check in" links land with the doors open and the card arriving (see anchors() in main.ts)
  const offset = () =>
    (root.dataset.akAnchorOffset = String(Math.round(spacer.offsetHeight + window.innerHeight * 0.1)));
  offset();
  const st = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: () => `+=${spacer.offsetHeight}`,
    invalidateOnRefresh: true,
    onRefresh: offset,
    onUpdate: (self) => set(self.progress),
  });
  set(st.progress);
  ScrollTrigger.refresh();

  if (import.meta.env.DEV)
    (window as unknown as Record<string, unknown>).__akCheckin = {
      st: () => ({ start: st.start, end: st.end }),
    };
  return () => {
    st.kill();
    root.classList.remove('is-pinned', 'is-arrived');
    stage.style.removeProperty('--open');
    delete root.dataset.akAnchorOffset;
  };
}
