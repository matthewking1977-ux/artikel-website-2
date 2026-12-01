/**
 * Boot: smooth scroll, shared stores, always-on UI, and the lazy module loader (docs/02 §4).
 * Modules are found by [data-ak-module] and imported when their root comes within one
 * viewport of the screen. Each exports init(root) and returns a destroy function.
 */
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initClocks } from './ui/clock';
import { bindSoundToggles } from './stores/sound';
import { initForms } from './ui/forms';
import { initCopy, initReserveSheet } from './ui/misc';
import { initStatus } from './ui/status';
import { init as initNav } from './modules/nav';
import { initHeroFace } from './ui/hero-face';
import { initSoundInvite } from './ui/sound-invite';
import { initReveals } from './ui/reveal';

type Init = (root: HTMLElement) => () => void;
const loaders: Record<string, () => Promise<{ init: Init }>> = {
  story: () => import('./modules/story'),
  image: () => import('./modules/image'),
  sound: () => import('./modules/sound'),
  stay: () => import('./modules/stay'),
  carousel: () => import('./modules/carousel'),
  countdown: () => import('./modules/countdown'),
  darkroom: () => import('./modules/darkroom'),
  loupe: () => import('./modules/loupe'),
  'print-ring': () => import('./modules/print-ring'),
  checkin: () => import('./modules/checkin'),
  'voice-rail': () => import('./modules/voice-rail'),
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.toggle('reduced-motion', reduced.matches);

function smoothScroll(): Lenis | null {
  if (reduced.matches) return null;
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ lerp: 0.08 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

function lazyModules(): void {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-ak-module]')).filter(
    (r) => r.dataset.akModule !== 'nav',
  );
  const started = new WeakSet<HTMLElement>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const root = e.target as HTMLElement;
        io.unobserve(root);
        root.classList.add('is-near'); // lets CSS hold back heavy backgrounds and masks until now
        if (started.has(root)) continue;
        started.add(root);
        const load = loaders[root.dataset.akModule ?? ''];
        if (!load) continue;
        load()
          .then((m) => m.init(root))
          .catch((err) => console.error(`[ak] module ${root.dataset.akModule} failed`, err));
      }
    },
    { rootMargin: '100% 0px' },
  );
  roots.forEach((r) => io.observe(r));
}

/**
 * In-page links (#checkin, #story, the skip link). Pinned chapters only get their full height
 * once their module starts, and modules start as they come near the screen, so a long jump can
 * land in the wrong place while sections above the target grow. Jump, then re-align a few times
 * until the target stays put. A target can ask to land further in with data-ak-anchor-offset
 * (px): Check-in uses it to land with the doors open and the card arriving.
 */
function anchors(lenis: Lenis | null): void {
  const yOf = (el: HTMLElement) =>
    el.getBoundingClientRect().top + window.scrollY + Number(el.dataset.akAnchorOffset ?? 0);
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash || url.hash === '#') return;
    const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!el || el.closest('[data-ak-rail]')) return; // the episode rail handles its own hashes
    e.preventDefault();
    history.pushState(null, '', url.hash);
    const go = (immediate: boolean) => {
      const y = yOf(el);
      lenis?.resize(); // pinned sections may have grown since Lenis last measured the page
      if (lenis) lenis.scrollTo(y, { immediate, force: true });
      else window.scrollTo({ top: y, behavior: immediate || reduced.matches ? 'auto' : 'smooth' });
    };
    go(false);
    let tries = 0;
    let last = -1e9;
    const settle = () => {
      const y = yOf(el);
      const off = Math.abs(y - window.scrollY) > 4;
      if ((Math.abs(y - last) > 2 || off) && tries++ < 8) {
        last = y;
        if (off) go(true);
        window.setTimeout(settle, 350);
        return;
      }
      if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    };
    window.setTimeout(settle, lenis ? 1300 : 600);
  });
}

function boot() {
  initHeroFace(); // first: it may swap the hero image
  const lenis = smoothScroll();
  (window as unknown as { __lenis?: Lenis | null }).__lenis = lenis;
  const nav = document.querySelector<HTMLElement>('[data-ak-module="nav"]');
  if (nav) initNav(nav);
  initStatus();
  initClocks();
  bindSoundToggles();
  initSoundInvite();
  initForms();
  initCopy();
  initReveals();
  initReserveSheet();
  lazyModules();
  anchors(lenis);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
