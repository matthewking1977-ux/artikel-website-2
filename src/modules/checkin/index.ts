/**
 * 05 · Ready to check in? (docs/04 §5).
 *  - Wide screens, motion allowed: the stage pins for 250 vh. Scrolling the first 150 vh opens
 *    the doors (--open 0 → 1 drives the placeholder panels, the light and a copper flood); the
 *    door sound plays once at 30% open (only if sound is on); past 70% the registration card
 *    rises into the opening and then scrolls up over the open doors.
 *    When the Higgsfield H7 frames arrive, a frame-sequence canvas replaces the panels and reads
 *    the same --open value.
 *  - Phones: no pinning. A still door, the title, and a "Check in" button that opens the card
 *    as a full-screen sheet (Close, Esc, focus returns).
 *  - Reduced motion, no JS: the static layout (doors ajar, then the card inline).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { door } from '../../stores/sound';

export function init(root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 768px)');
  const cardWrap = root.querySelector<HTMLElement>('[data-ak-checkin-card]');
  const card = cardWrap?.querySelector<HTMLElement>('[data-ak-regcard]');

  // ---- phones: the card as a sheet ----
  const openBtn = root.querySelector<HTMLButtonElement>('[data-ak-checkin-open]');
  let closeSheet: (() => void) | null = null;
  const openSheet = () => {
    if (!card || !cardWrap) return;
    const sheet = document.createElement('div');
    sheet.className = 'checkin-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'checkin-title');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'checkin-sheet__close label';
    close.textContent = root.dataset.akCloseLabel ?? 'Close';
    sheet.append(close, card);
    document.body.append(sheet);
    document.documentElement.classList.add('has-sheet');
    requestAnimationFrame(() => sheet.classList.add('is-open'));
    card.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSheet?.();
    };
    sheet.addEventListener('keydown', onKey);
    closeSheet = () => {
      closeSheet = null;
      cardWrap.append(card); // back in the page, with whatever was typed
      sheet.remove();
      document.documentElement.classList.remove('has-sheet');
      openBtn?.focus({ preventScroll: true });
    };
    close.addEventListener('click', () => closeSheet?.());
  };
  const applyLayout = () => {
    root.classList.toggle('has-sheet-card', !wide.matches);
    if (wide.matches) closeSheet?.();
  };
  applyLayout();
  wide.addEventListener('change', applyLayout);
  openBtn?.addEventListener('click', openSheet);
  cleanups.push(() => {
    wide.removeEventListener('change', applyLayout);
    openBtn?.removeEventListener('click', openSheet);
    closeSheet?.();
    root.classList.remove('has-sheet-card');
  });

  // ---- wide screens: the pinned door sequence ----
  const stage = root.querySelector<HTMLElement>('.checkin__stage');
  const spacer = root.querySelector<HTMLElement>('.checkin__spacer');
  if (reduced || !stage || !spacer) return () => cleanups.forEach((c) => c());

  gsap.registerPlugin(ScrollTrigger);
  let st: ScrollTrigger | null = null;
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
  const build = () => {
    st?.kill();
    st = null;
    if (!wide.matches) {
      root.classList.remove('is-pinned', 'is-arrived');
      stage.style.removeProperty('--open');
      delete root.dataset.akAnchorOffset;
      return;
    }
    root.classList.add('is-pinned');
    // "Check in" links land with the doors open and the card arriving (see anchors() in main.ts)
    root.dataset.akAnchorOffset = String(Math.round(spacer.offsetHeight + window.innerHeight * 0.1));
    st = ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: () => `+=${spacer.offsetHeight}`,
      invalidateOnRefresh: true,
      onUpdate: (self) => set(self.progress),
    });
    set(st.progress);
    ScrollTrigger.refresh();
  };
  build();
  wide.addEventListener('change', build);
  if (import.meta.env.DEV)
    (window as unknown as Record<string, unknown>).__akCheckin = {
      st: () => (st ? { start: st.start, end: st.end } : null),
    };
  cleanups.push(() => {
    wide.removeEventListener('change', build);
    st?.kill();
    root.classList.remove('is-pinned', 'is-arrived');
  });
  return () => cleanups.forEach((c) => c());
}
