/**
 * The loupe (docs/04 §4, docs/05 §1). Shared by Stay (the fingerprint) and the exhibition
 * contact sheet.
 *  - Fine pointers: a circular lens follows the pointer (optionally with lerp). Inside, a clone
 *    of the target's DOM scaled ×zoom, placed so the point under the pointer stays fixed.
 *    Optionally a backdrop image magnified ×bgZoom sits behind it, so it reads as glass.
 *    Leaving the target shrinks the lens to nothing over 0.3 s.
 *  - Keyboard (optional): the target is focusable; L toggles the lens, arrows move it 24 px,
 *    Esc closes.
 *  - Touch: openSheet() shows the target full screen, pannable and pinch-zoomable.
 * Not motion: it stays on under reduced motion.
 */
export type LoupeOptions = {
  size?: number;
  zoom?: number;
  /** 0..1 follow factor per frame; 1 = immediate. */
  lerp?: number;
  /** The image behind the target (magnified inside the lens), or null. */
  backdrop?: () => { src: string; rect: DOMRect } | null;
  bgZoom?: number;
  keyboard?: boolean;
  className?: string;
  /** The target is vector (SVG): draw the clone at the zoomed size instead of scaling it, so
   *  moving the lens is a pure translate and never repaints. */
  vector?: boolean;
};

export function createLoupe(target: HTMLElement, o: LoupeOptions = {}): () => void {
  const size = o.size ?? 240;
  const zoom = o.zoom ?? 3;
  const k = o.lerp ?? 1;
  const bgZoom = o.bgZoom ?? 1.6;
  const lens = document.createElement('div');
  lens.className = `loupe${o.className ? ` ${o.className}` : ''}`;
  lens.setAttribute('aria-hidden', 'true');
  lens.style.setProperty('--loupe', `${size}px`);
  lens.innerHTML =
    '<div class="loupe__body"><div class="loupe__bg"></div><div class="loupe__stage"></div><span class="loupe__rim"></span></div>';
  const stage = lens.querySelector<HTMLElement>('.loupe__stage')!;
  const bg = lens.querySelector<HTMLElement>('.loupe__bg')!;
  document.body.append(lens);

  let clone: HTMLElement | null = null;
  let rect = target.getBoundingClientRect();
  let raf = 0;
  let on = false;
  // target and current lens centre, in client px
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0;

  const refresh = () => {
    clone?.remove();
    clone = target.cloneNode(true) as HTMLElement;
    clone.removeAttribute('data-ak-module');
    clone.removeAttribute('role');
    clone.removeAttribute('aria-label');
    clone.removeAttribute('tabindex');
    clone.inert = true;
    clone.removeAttribute('id');
    clone.querySelectorAll('img').forEach((im) => {
      im.loading = 'eager';
    });
    rect = target.getBoundingClientRect();
    const drawn = o.vector ? zoom : 1;
    clone.style.width = `${rect.width * drawn}px`;
    clone.style.height = `${rect.height * drawn}px`;
    clone.style.margin = '0';
    // a clone keeps the target's computed colour without its transitions
    const cs = getComputedStyle(target);
    clone.style.color = cs.color;
    clone.style.opacity = cs.opacity;
    clone.style.transition = 'none';
    clone.style.filter = 'none';
    stage.replaceChildren(clone);
    const b = o.backdrop?.();
    bg.style.display = b ? '' : 'none';
    if (b) bg.style.backgroundImage = `url("${b.src}")`;
  };

  const place = () => {
    raf = 0;
    x += (tx - x) * k;
    y += (ty - y) * k;
    const lx = x - rect.left;
    const ly = y - rect.top;
    lens.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px, 0)`;
    stage.style.transform = `translate3d(${(size / 2 - lx * zoom).toFixed(1)}px, ${(size / 2 - ly * zoom).toFixed(1)}px, 0)${o.vector ? '' : ` scale(${zoom})`}`;
    const b = o.backdrop?.();
    if (b) {
      const r = b.rect;
      bg.style.width = `${r.width * bgZoom}px`;
      bg.style.height = `${r.height * bgZoom}px`;
      bg.style.transform = `translate3d(${(size / 2 - (x - r.left) * bgZoom).toFixed(1)}px, ${(size / 2 - (y - r.top) * bgZoom).toFixed(1)}px, 0)`;
    }
    if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(place);
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(place);
  };

  const show = (cx: number, cy: number, jump: boolean) => {
    if (!on) {
      refresh();
      on = true;
      lens.classList.add('is-on');
      target.classList.add('has-loupe');
    }
    tx = cx;
    ty = cy;
    if (jump) {
      x = cx;
      y = cy;
    }
    kick();
  };
  const hide = () => {
    on = false;
    lens.classList.remove('is-on');
    target.classList.remove('has-loupe');
  };

  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    show(e.clientX, e.clientY, true);
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (!on) show(e.clientX, e.clientY, true);
    tx = e.clientX;
    ty = e.clientY;
    kick();
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') hide();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      if (on) hide();
      else {
        rect = target.getBoundingClientRect();
        show(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
      }
      return;
    }
    if (e.key === 'Escape' && on) {
      e.preventDefault();
      hide();
      return;
    }
    if (!on) return;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-24, 0],
      ArrowRight: [24, 0],
      ArrowUp: [0, -24],
      ArrowDown: [0, 24],
    };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    rect = target.getBoundingClientRect();
    tx = Math.min(rect.right, Math.max(rect.left, tx + m[0]));
    ty = Math.min(rect.bottom, Math.max(rect.top, ty + m[1]));
    kick();
  };
  // Selection changes (aria-checked, grease pencil) re-clone the content.
  const mo = new MutationObserver(() => {
    if (on) refresh();
  });
  const onScroll = () => {
    rect = target.getBoundingClientRect();
    if (on) kick();
  };

  target.addEventListener('pointerenter', onEnter);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerleave', onLeave);
  target.addEventListener('blur', hide);
  if (o.keyboard) target.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });
  mo.observe(target, {
    subtree: true,
    attributes: true,
    childList: true,
    attributeFilter: ['aria-checked', 'src', 'data-active', 'class'],
  });

  return () => {
    cancelAnimationFrame(raf);
    mo.disconnect();
    target.removeEventListener('pointerenter', onEnter);
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerleave', onLeave);
    target.removeEventListener('blur', hide);
    target.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', onScroll);
    target.classList.remove('has-loupe');
    lens.remove();
  };
}

/**
 * Touch: the target full screen on a night sheet (backdrop image at 30%), pan with one finger,
 * pinch from ×1 to ×max. Returns a close function. Focus moves to the close button and back.
 */
export function openSheet(
  target: HTMLElement,
  o: { backdrop?: string; max?: number; closeLabel?: string; label?: string } = {},
): () => void {
  const max = o.max ?? 6;
  const opener = document.activeElement as HTMLElement | null;
  const sheet = document.createElement('div');
  sheet.className = 'loupe-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  if (o.label) sheet.setAttribute('aria-label', o.label);
  sheet.innerHTML = `<div class="loupe-sheet__bg"></div><div class="loupe-sheet__view"><div class="loupe-sheet__stage"></div></div><button type="button" class="loupe-sheet__close label"></button>`;
  const bgEl = sheet.querySelector<HTMLElement>('.loupe-sheet__bg')!;
  if (o.backdrop) bgEl.style.backgroundImage = `url("${o.backdrop}")`;
  const view = sheet.querySelector<HTMLElement>('.loupe-sheet__view')!;
  const stage = sheet.querySelector<HTMLElement>('.loupe-sheet__stage')!;
  const btn = sheet.querySelector<HTMLButtonElement>('.loupe-sheet__close')!;
  btn.textContent = o.closeLabel ?? 'Close';
  const clone = target.cloneNode(true) as HTMLElement;
  clone.removeAttribute('tabindex');
  clone.removeAttribute('role');
  clone.removeAttribute('aria-label');
  clone.inert = true;
  const cs = getComputedStyle(target);
  clone.style.color = cs.color;
  clone.style.opacity = cs.opacity;
  clone.style.transition = 'none';
  clone.style.width = '100%';
  stage.append(clone);
  document.body.append(sheet);
  document.documentElement.classList.add('has-sheet');
  requestAnimationFrame(() => sheet.classList.add('is-open'));
  btn.focus({ preventScroll: true });

  let s = 1,
    px = 0,
    py = 0;
  const apply = () => {
    const vw = view.clientWidth,
      vh = view.clientHeight;
    const cw = stage.offsetWidth * s,
      ch = stage.offsetHeight * s;
    // keep the print on screen
    const mx = Math.max(0, (cw - vw) / 2 + 40),
      my = Math.max(0, (ch - vh) / 2 + 40);
    px = Math.min(mx, Math.max(-mx, px));
    py = Math.min(my, Math.max(-my, py));
    stage.style.transform = `translate(-50%, -50%) translate3d(${px}px, ${py}px, 0) scale(${s})`;
  };
  apply();

  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; s: number; cx: number; cy: number; px: number; py: number } | null = null;
  const onDown = (e: PointerEvent) => {
    view.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, px, py };
    }
  };
  const onMove = (e: PointerEvent) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      const ns = Math.min(max, Math.max(1, (pinch.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d));
      // zoom about the pinch centre
      const vr = view.getBoundingClientRect();
      const ox = pinch.cx - (vr.left + vr.width / 2),
        oy = pinch.cy - (vr.top + vr.height / 2);
      px = ox - ((ox - pinch.px) * ns) / pinch.s + ((a.x + b.x) / 2 - pinch.cx);
      py = oy - ((oy - pinch.py) * ns) / pinch.s + ((a.y + b.y) / 2 - pinch.cy);
      s = ns;
    } else if (pts.size === 1) {
      px += dx;
      py += dy;
    }
    apply();
  };
  const onUp = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
  };
  const onWheel = (e: WheelEvent) => {
    // trackpads and mice inside the sheet (which the user opened on purpose)
    e.preventDefault();
    s = Math.min(max, Math.max(1, s * Math.exp(-e.deltaY * 0.002)));
    apply();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      e.preventDefault();
      btn.focus();
    }
  };
  view.addEventListener('pointerdown', onDown);
  view.addEventListener('pointermove', onMove);
  view.addEventListener('pointerup', onUp);
  view.addEventListener('pointercancel', onUp);
  view.addEventListener('wheel', onWheel, { passive: false });
  sheet.addEventListener('keydown', onKey);
  btn.addEventListener('click', () => close());
  const onResize = () => apply();
  window.addEventListener('resize', onResize);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    window.removeEventListener('resize', onResize);
    document.documentElement.classList.remove('has-sheet');
    sheet.classList.remove('is-open');
    window.setTimeout(() => sheet.remove(), 300);
    opener?.focus({ preventScroll: true });
  }
  if (import.meta.env.DEV)
    (window as unknown as Record<string, unknown>).__akSheet = {
      zoom: (z: number) => {
        s = z;
        apply();
      },
    };
  return close;
}

export function init(root: HTMLElement): () => void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  return createLoupe(root, { size: 240, zoom: 3 });
}
