/**
 * 04 · Stay, "Every hotel has one" (docs/04 §4).
 *  - Pinned for six hours (70 vh each). As each hour comes up, the texture crossfades over
 *    1.8 s (CSS), the active texture drifts slowly on large desktop screens (Ken Burns, CSS), and
 *    the print crossfades to that hour's colour.
 *  - Each hour has its own print, carrying that hour's microtext lines. The print is a
 *    pre-baked bitmap (npm run print-bitmap) used as a mask on two flat colour
 *    layers. An hour change tints the hidden layer and fades it in on top: opacity only, so
 *    nothing repaints. (The live SVG text, ~20,000 glyphs on curves, took 0.3–0.8 s to repaint.) The shared hour store follows, so the nav clock and the music
 *    move with it. Hour chips scroll to their hour.
 *  - The print's soft 40 px glow takes the average colour of the texture behind it.
 *  - The loupe: a glass lens ×4.5 over the fingerprint (fine pointers, and the keyboard: L,
 *    arrows, Esc), drawn on a small canvas from the high-res bitmap and the hour's texture; on
 *    touch, a tap opens the high-res print full screen, pinch-zoomable to ×6.
 * Reduced motion: no pinning, the chips swap the hour instantly; the print and loupe still work.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hourView } from '../../ui/hour-view';
import { setHour, HOURS, type Hour } from '../../stores/hour';
import { createLoupe, openSheet } from '../loupe';

function averageColour(img: HTMLImageElement): string | null {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) return null;
    x.drawImage(img, 0, 0, 8, 8);
    const d = x.getImageData(0, 0, 8, 8).data;
    let r = 0,
      g = 0,
      b = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
    }
    const n = d.length / 4;
    return `rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)} / 0.55)`;
  } catch {
    return null;
  }
}

export function init(root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];
  const glows = new Map<Hour, string>();
  const textures = Array.from(root.querySelectorAll<HTMLElement>('.stay__texture[data-ak-hour]'));
  const applyGlow = (h: Hour) => {
    const g = glows.get(h);
    if (g) root.style.setProperty('--print-glow', g);
  };
  for (const t of textures) {
    const img = t.querySelector('img');
    const h = t.dataset.akHour as Hour;
    if (!img) continue;
    // fetch and decode every hour up front, so the first crossfade to an hour doesn't stall a frame
    img.loading = 'eager';
    void img.decode?.().catch(() => undefined);
    const read = () => {
      const c = averageColour(img);
      if (c) glows.set(h, c);
      if (root.dataset.akActiveHour === h) applyGlow(h);
    };
    if (img.complete && img.naturalWidth) read();
    else img.addEventListener('load', read, { once: true });
  }

  const print = root.querySelector<HTMLElement>('.stay__print');
  const tints = Array.from(root.querySelectorAll<HTMLElement>('.print-tint'));
  let colour = '';
  let front = 0;
  let flipTimer = 0;
  cleanups.push(() => clearTimeout(flipTimer));
  // one print per hour, each carrying that hour's own lines (npm run print-bitmap)
  const maskUrl = (h: Hour) => `/assets/gen/print/${h}-1200.webp`;
  const masks = new Map<Hour, Promise<void>>();
  const loadMask = (h: Hour) => {
    let p = masks.get(h);
    if (!p) {
      const im = new Image();
      im.src = maskUrl(h);
      p = im.decode().catch(() => undefined);
      masks.set(h, p);
    }
    return p;
  };
  const setMask = (el: HTMLElement, h: Hour) => {
    const v = `url("${maskUrl(h)}")`;
    el.style.maskImage = v;
    el.style.setProperty('-webkit-mask-image', v);
  };
  let shown: Hour | null = null;
  let want = 0;
  const tint = (next: string, h: Hour) => {
    if (next === colour && h === shown) return;
    const first = !colour;
    const ticket = ++want;
    // neighbours next, so scrolling on finds them ready
    const i = HOURS.indexOf(h);
    const warm = () => [HOURS[i + 1], HOURS[i - 1]].forEach((n) => n && void loadMask(n));
    void loadMask(h).then(() => {
      if (ticket !== want) return;
      warm();
      swap(next, h, first);
    });
  };
  const swap = (next: string, h: Hour, first: boolean) => {
    colour = next;
    shown = h;
    root.style.setProperty('--print-color', next);
    if (first || tints.length < 2) {
      tints.forEach((t) => {
        t.style.backgroundColor = next;
        setMask(t, h);
      });
      return;
    }
    // tint the hidden layer while it's invisible, put it on top, fade it in; then hide the old one
    const old = tints[front];
    const nu = tints[1 - front];
    front = 1 - front;
    clearTimeout(flipTimer);
    nu.style.transition = 'none';
    nu.style.opacity = '0';
    nu.style.backgroundColor = next;
    setMask(nu, h);
    nu.style.zIndex = '2';
    old.style.zIndex = '1';
    old.style.opacity = '1';
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        nu.style.transition = '';
        nu.style.opacity = '1';
      }),
    );
    flipTimer = window.setTimeout(() => {
      old.style.transition = 'none';
      old.style.opacity = '0';
    }, 700);
  };
  cleanups.push(
    hourView(root, 'stay', (h, active) => {
      const tex = active.find((p) => p.dataset.akPrintColor);
      if (!tex) return;
      tint(tex.dataset.akPrintColor!, h);
      root.style.setProperty('--print-opacity', tex.dataset.akPrintOpacity ?? '0.9');
      applyGlow(h);
    }),
  );

  // ---- the loupe ----
  const activeTexture = () => {
    const t = root.querySelector<HTMLElement>('.stay__texture[data-active]');
    const img = t?.querySelector('img');
    return t && img ? { src: img.currentSrc || img.src, rect: t.getBoundingClientRect(), img } : null;
  };
  const hiRes = () => `/assets/gen/print/${shown ?? 'dawn'}-3200.webp`;
  const vectors = new Map<string, Promise<string>>();
  const printAlpha = () => Number(getComputedStyle(print!).opacity) || 1;
  if (print) {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine) {
      cleanups.push(
        createLoupe(print, {
          size: 240,
          zoom: 4.5,
          lerp: 0.35,
          backdrop: activeTexture,
          paint: { src: hiRes, color: () => colour || '#f3efe6', alpha: printAlpha },
          bgZoom: 1.6,
          keyboard: true,
          className: 'loupe--glass',
        }),
      );
    } else {
      let closeSheet: (() => void) | null = null;
      const open = () => {
        // the sheet is a night backdrop, so the print is always bone there, whatever the hour
        const big = document.createElement('div');
        big.className = 'loupe-sheet__print';
        big.innerHTML = '<div class="loupe-sheet__bitmap"></div>';
        const hour = shown ?? 'dawn';
        const bmp = big.firstElementChild as HTMLElement;
        bmp.style.maskImage = `url("${hiRes()}")`;
        bmp.style.setProperty('-webkit-mask-image', `url("${hiRes()}")`);
        // the real text for sharp zooming: the same SVG the bitmaps are baked from
        let vec = vectors.get(hour);
        if (!vec) {
          vec = fetch(`/assets/gen/print/${hour}.svg`)
            .then((r) => (r.ok ? r.text() : ''))
            .catch(() => '');
          vectors.set(hour, vec);
        }
        void vec.then((svg) => {
          if (!svg || !big.isConnected) return;
          big.insertAdjacentHTML('beforeend', svg);
          big.classList.add('has-vector');
        });
        closeSheet = openSheet(print, {
          content: big,
          backdrop: activeTexture()?.src,
          max: 6,
          closeLabel: root.dataset.akCloseLabel,
          hint: root.dataset.akPinchHint,
          label: print.getAttribute('aria-label') ?? undefined,
        });
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          open();
        }
      };
      print.addEventListener('click', open);
      print.addEventListener('keydown', onKey);
      cleanups.push(() => {
        print.removeEventListener('click', open);
        print.removeEventListener('keydown', onKey);
        closeSheet?.();
      });
    }
  }

  // ---- pinned hours ----
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pin = root.querySelector<HTMLElement>('.stay__pin');
  if (reduced || !pin) return () => cleanups.forEach((c) => c());

  root.classList.add('is-pinned');
  gsap.registerPlugin(ScrollTrigger);
  let last = -1;
  const st = ScrollTrigger.create({
    trigger: pin,
    start: 'top top',
    end: 'bottom bottom',
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      const i = Math.min(5, Math.floor(self.progress * 6));
      if (i !== last) {
        last = i;
        setHour(HOURS[i], 'stay');
      }
    },
    onToggle: (self) => {
      if (!self.isActive) last = -1;
    },
  });
  const scrollToHour = (i: number) => {
    const y = st.start + ((i + 0.5) / 6) * (st.end - st.start);
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number) => void } | null }).__lenis;
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y });
  };
  // chips move through the pinned day instead of switching in place
  const onChip = (e: Event) => {
    const chip = (e.target as HTMLElement).closest<HTMLElement>('.chip[data-ak-hour]');
    if (!chip || !root.contains(chip)) return;
    const i = HOURS.indexOf(chip.dataset.akHour as Hour);
    if (e instanceof KeyboardEvent) {
      let n = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = Math.min(5, i + 1);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = Math.max(0, i - 1);
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = 5;
      if (n < 0) return;
      e.preventDefault();
      e.stopPropagation();
      scrollToHour(n);
      root.querySelector<HTMLElement>(`.chip[data-ak-hour="${HOURS[n]}"]`)?.focus({ preventScroll: true });
      return;
    }
    e.stopPropagation();
    scrollToHour(i);
  };
  root.addEventListener('click', onChip, true);
  root.addEventListener('keydown', onChip, true);
  ScrollTrigger.refresh();

  if (import.meta.env.DEV)
    (window as unknown as Record<string, unknown>).__akStay = {
      st: () => ({ start: st.start, end: st.end }),
    };

  cleanups.push(() => {
    st.kill();
    root.removeEventListener('click', onChip, true);
    root.removeEventListener('keydown', onChip, true);
    root.classList.remove('is-pinned');
  });
  return () => cleanups.forEach((c) => c());
}
