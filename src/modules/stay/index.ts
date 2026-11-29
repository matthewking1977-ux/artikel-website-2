/**
 * 04 · Stay, "Every hotel has one" (docs/04 §4).
 *  - Pinned for six hours (100 vh each). As each hour comes up, the texture crossfades over
 *    1.8 s (CSS), the active texture drifts slowly (Ken Burns, CSS), and the print takes that
 *    hour's explicit colour pair. The shared hour store follows, so the nav clock and the music
 *    move with it. Hour chips scroll to their hour.
 *  - The print's soft 40 px glow takes the average colour of the texture behind it.
 *  - The loupe: a glass lens ×4.5 over the fingerprint (fine pointers, and the keyboard: L,
 *    arrows, Esc); on touch, a tap opens the print full screen, pinch-zoomable to ×6.
 * Reduced motion: no pinning, the chips swap the hour instantly; the print and loupe still work.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hourView } from '../../ui/hour-view';
import { setHour, HOURS, type Hour } from '../../stores/hour';
import { createLoupe, openSheet } from '../loupe';

/** Relative luminance of a #rrggbb colour, 0..1. */
function lum(hex: string): number {
  const v = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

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
    const read = () => {
      const c = averageColour(img);
      if (c) glows.set(h, c);
      if (root.dataset.akActiveHour === h) applyGlow(h);
    };
    if (img.complete && img.naturalWidth) read();
    else img.addEventListener('load', read, { once: true });
  }

  const print = root.querySelector<HTMLElement>('.stay__print');
  let prevColour = '';
  let flipTimer = 0;
  cleanups.push(() => clearTimeout(flipTimer));
  cleanups.push(
    hourView(root, 'stay', (h, active) => {
      const tex = active.find((p) => p.dataset.akPrintColor);
      if (!tex) return;
      const next = tex.dataset.akPrintColor!;
      // dark ink ↔ light ink: fade out in the old colour, change while invisible, fade back in,
      // so the print never passes through a low-contrast grey
      const flip = !!print && !!prevColour && Math.abs(lum(next) - lum(prevColour)) > 0.35;
      prevColour = next;
      clearTimeout(flipTimer);
      if (flip && print) {
        print.style.transition = 'opacity 0.9s var(--ease-inout)';
        print.style.opacity = '0';
        flipTimer = window.setTimeout(() => {
          print.style.transition = 'none';
          root.style.setProperty('--print-color', next);
          void print.offsetWidth;
          print.style.transition = 'opacity 0.9s var(--ease-inout)';
          print.style.opacity = '';
          flipTimer = window.setTimeout(() => (print.style.transition = ''), 950);
        }, 900);
      } else {
        if (print) {
          print.style.transition = '';
          print.style.opacity = '';
        }
        root.style.setProperty('--print-color', next);
      }
      root.style.setProperty('--print-opacity', tex.dataset.akPrintOpacity ?? '0.9');
      applyGlow(h);
    }),
  );

  // ---- the loupe ----
  const activeTexture = () => {
    const t = root.querySelector<HTMLElement>('.stay__texture[data-active]');
    const img = t?.querySelector('img');
    return t && img ? { src: img.currentSrc || img.src, rect: t.getBoundingClientRect() } : null;
  };
  if (print) {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine) {
      cleanups.push(
        createLoupe(print, {
          size: 240,
          zoom: 4.5,
          lerp: 0.2,
          backdrop: activeTexture,
          bgZoom: 1.6,
          keyboard: true,
          className: 'loupe--glass',
        }),
      );
    } else {
      let closeSheet: (() => void) | null = null;
      const open = () => {
        closeSheet = openSheet(print, {
          backdrop: activeTexture()?.src,
          max: 6,
          closeLabel: root.dataset.akCloseLabel,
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
