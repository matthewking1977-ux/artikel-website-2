/**
 * Said of us (docs/04 §9). One quote at a time, previous/next, a progress hairline.
 * Auto-advances every 9 s only while in view, pauses on hover/focus, never with reduced motion.
 */
export function init(root: HTMLElement): () => void {
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-ak-slide]'));
  const prev = root.querySelector<HTMLButtonElement>('[data-ak-prev]');
  const next = root.querySelector<HTMLButtonElement>('[data-ak-next]');
  const bar = root.querySelector<HTMLElement>('[data-ak-progress]');
  if (slides.length < 2) {
    root.querySelector('.said__controls')?.setAttribute('hidden', '');
    return () => {};
  }
  let i = Math.max(
    0,
    slides.findIndex((s) => s.hasAttribute('data-active')),
  );
  const show = (n: number) => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => {
      s.toggleAttribute('data-active', k === i);
      s.setAttribute('aria-hidden', String(k !== i));
    });
    bar?.style.setProperty('--p', String((i + 1) / slides.length));
  };
  const goPrev = () => show(i - 1);
  const goNext = () => show(i + 1);
  prev?.addEventListener('click', goPrev);
  next?.addEventListener('click', goNext);
  show(i);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = 0;
  let inView = false;
  let paused = false;
  const schedule = () => {
    clearInterval(timer);
    if (!reduced && inView && !paused) timer = window.setInterval(goNext, 9000);
  };
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    schedule();
  });
  io.observe(root);
  const pause = () => {
    paused = true;
    schedule();
  };
  const resume = () => {
    paused = false;
    schedule();
  };
  root.addEventListener('pointerenter', pause);
  root.addEventListener('pointerleave', resume);
  root.addEventListener('focusin', pause);
  root.addEventListener('focusout', resume);

  return () => {
    clearInterval(timer);
    io.disconnect();
    prev?.removeEventListener('click', goPrev);
    next?.removeEventListener('click', goNext);
    root.removeEventListener('pointerenter', pause);
    root.removeEventListener('pointerleave', resume);
    root.removeEventListener('focusin', pause);
    root.removeEventListener('focusout', resume);
  };
}
