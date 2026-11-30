/**
 * Preloader (docs/04 §0). Shown only when index.html's inline script added .ak-preload (first
 * visit per session, motion allowed, not a bot). The hairline fills as the critical assets
 * load (fonts, the first hero image, the page load event). The two buttons appear when that's
 * done, or after 2.5 s at most; the rest keeps loading behind. "With sound" enables sound inside
 * the click (the one gesture that can unlock audio). Either button raises the curtain.
 */
import { enable } from '../../stores/sound';

const MAX_WAIT = 2500;

export function initPreloader(): void {
  const html = document.documentElement;
  const el = document.querySelector<HTMLElement>('[data-ak-preloader]');
  if (!el) return;
  if (!html.classList.contains('ak-preload')) {
    el.remove();
    return;
  }
  const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } | null }).__lenis;
  lenis?.stop();
  const bar = el.querySelector<HTMLElement>('[data-ak-preload-bar]');
  const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('[data-ak-enter]'));
  requestAnimationFrame(() => el.classList.add('is-on'));

  // ---- progress ----
  const heroImg = document.querySelector<HTMLImageElement>('#top img, .hero img');
  const tasks: Promise<unknown>[] = [
    document.fonts?.ready ?? Promise.resolve(),
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((r) => window.addEventListener('load', r, { once: true })),
    heroImg?.decode?.().catch(() => undefined) ?? Promise.resolve(),
  ];
  let done = 0;
  const step = () => {
    done++;
    bar?.style.setProperty('--p', String(done / tasks.length));
  };
  tasks.forEach((t) => void t.then(step, step));

  let ready = false;
  const showButtons = () => {
    if (ready) return;
    ready = true;
    bar?.style.setProperty('--p', '1');
    el.classList.add('is-ready');
    buttons[0]?.focus({ preventScroll: true });
  };
  void Promise.all(tasks.map((t) => t.catch(() => undefined))).then(showButtons);
  window.setTimeout(showButtons, Math.max(0, MAX_WAIT - performance.now()));

  // ---- leaving ----
  const leave = (withSound: boolean) => {
    if (withSound) void enable(); // inside the click: allowed to start audio
    try {
      sessionStorage.setItem('ak:entered', '1');
    } catch {
      /* private mode: it shows again next visit */
    }
    el.classList.add('is-leaving');
    html.classList.add('ak-entering');
    window.setTimeout(() => {
      html.classList.remove('ak-preload', 'ak-entering');
      el.remove();
      lenis?.start();
      document.getElementById('main')?.focus({ preventScroll: true });
    }, 1200);
  };
  buttons.forEach((b) => b.addEventListener('click', () => leave(b.dataset.akEnter === 'sound')));
  // keep focus inside while it's up
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !buttons.length) return;
    e.preventDefault();
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
  });
}
