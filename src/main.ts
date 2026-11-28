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
  // Later phases: story (1), cursor (2), checkin (5), voice-rail (5), preloader (5),
  // darkroom, loupe, print-ring (6).
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.toggle('reduced-motion', reduced.matches);

function smoothScroll(): Lenis | null {
  if (reduced.matches) return null;
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ lerp: 0.08, anchors: { offset: 0 } });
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

function boot() {
  const lenis = smoothScroll();
  (window as unknown as { __lenis?: Lenis | null }).__lenis = lenis;
  const nav = document.querySelector<HTMLElement>('[data-ak-module="nav"]');
  if (nav) initNav(nav);
  initStatus();
  initClocks();
  bindSoundToggles();
  initForms();
  initCopy();
  initReserveSheet();
  lazyModules();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
