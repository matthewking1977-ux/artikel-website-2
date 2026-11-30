/**
 * Text and image reveals (docs/06: "quieter than the home page"). Elements marked
 * [data-ak-reveal] fade up (or, for "image", unmask from the bottom) the first time they enter
 * the viewport. The hidden state is CSS that only applies with JS on and motion allowed, so the
 * page reads complete without JS and under reduced motion.
 */
export function initReveals(): void {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-ak-reveal]'));
  if (!els.length) return;
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  els.forEach((el) => io.observe(el));
}
