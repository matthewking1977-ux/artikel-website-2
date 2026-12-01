/**
 * The loupe (docs/04 §4, docs/05 §1). Shared by Stay (the fingerprint) and the exhibition
 * contact sheet.
 *  - Fine pointers: a circular lens follows the pointer (optionally eased, the same at any refresh
 *    rate). Inside, a clone of the target's DOM scaled ×zoom, placed so the point under the
 *    pointer stays fixed. Optionally a backdrop image magnified ×bgZoom sits behind it, so it
 *    reads as glass.
 *  - Paint mode (Stay): instead of a DOM clone, the lens is a small canvas. Each frame draws the
 *    matching piece of the backdrop image and of a pre-baked white-on-transparent bitmap of the
 *    target, tinted with source-in. A few hundred thousand pixels, never a huge layer.
 *    Leaving the target shrinks the lens to nothing over 0.3 s.
 *  - Keyboard (optional): the target is focusable; L toggles the lens, arrows move it 24 px,
 *    Esc closes.
 *  - Touch: openSheet() shows the target full screen, pannable and pinch-zoomable.
 * Not motion: it stays on under reduced motion.
 */
export type LoupeOptions = {
  size?: number;
  zoom?: number;
  /** 0..1 follow factor per 60 Hz frame (scaled to the real frame time); 1 = immediate. */
  lerp?: number;
  /** The image behind the target (magnified inside the lens), or null. In paint mode `img` is
   *  drawn on the canvas (object-fit: cover, mapped from its on-screen box). */
  backdrop?: () => { src: string; rect: DOMRect; img?: HTMLImageElement } | null;
  /** Paint mode: a white-on-transparent bitmap of the target, and its tint. */
  paint?: { src: string | (() => string); color: () => string; alpha?: () => number };
  bgZoom?: number;
  keyboard?: boolean;
  className?: string;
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

  // ---- paint mode: a canvas lens ----
  const paint = o.paint;
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let off: HTMLCanvasElement | null = null;
  let octx: CanvasRenderingContext2D | null = null;
  let bitmap: HTMLImageElement | null = null;
  let bitmapReady = false;
  let bitmapSrc = '';
  /** Load the bitmap for the current src (it can change, e.g. one print per hour). The old one
   *  keeps drawing until the new one has decoded. */
  const ensureBitmap = () => {
    if (!paint) return;
    const want = typeof paint.src === 'function' ? paint.src() : paint.src;
    if (want === bitmapSrc) return;
    bitmapSrc = want;
    const im = new Image();
    im.src = want;
    void im
      .decode()
      .then(() => {
        if (bitmapSrc !== want) return;
        bitmap = im;
        bitmapReady = true;
        if (on) kick();
      })
      .catch(() => undefined);
  };
  if (paint) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas = document.createElement('canvas');
    canvas.className = 'loupe__canvas';
    canvas.width = canvas.height = Math.round(size * dpr);
    ctx = canvas.getContext('2d');
    off = document.createElement('canvas');
    off.width = off.height = canvas.width;
    octx = off.getContext('2d');
    stage.replaceWith(canvas);
    bg.remove();
    // fetch and decode the big bitmap in idle time, never on pointer-enter
    const load = () => ensureBitmap();
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void) => number })
      .requestIdleCallback;
    if (ric) ric(load);
    else window.setTimeout(load, 200);
  }

  /** Draw the square (cx ± half, cy ± half) of `img` (image px) over the whole of `c`. */
  const drawPart = (
    c: CanvasRenderingContext2D,
    img: CanvasImageSource & { naturalWidth: number; naturalHeight: number },
    cx: number,
    cy: number,
    half: number,
  ) => {
    const W = c.canvas.width;
    const iw = img.naturalWidth,
      ih = img.naturalHeight;
    const x0 = cx - half,
      y0 = cy - half,
      span = half * 2;
    const sx = Math.max(0, x0),
      sy = Math.max(0, y0);
    const ex = Math.min(iw, x0 + span),
      ey = Math.min(ih, y0 + span);
    if (ex <= sx || ey <= sy) return;
    const k = W / span;
    c.drawImage(img, sx, sy, ex - sx, ey - sy, (sx - x0) * k, (sy - y0) * k, (ex - sx) * k, (ey - sy) * k);
  };

  const draw = () => {
    if (!ctx || !canvas || !paint) return;
    const W = canvas.width;
    ctx.clearRect(0, 0, W, W);
    const b = o.backdrop?.();
    const im = b?.img;
    if (im && im.complete && im.naturalWidth) {
      // object-fit: cover, centred, in the image's on-screen box (which includes any drift)
      const r = im.getBoundingClientRect();
      const s = Math.max(r.width / im.naturalWidth, r.height / im.naturalHeight);
      const ox = r.left + (r.width - im.naturalWidth * s) / 2;
      const oy = r.top + (r.height - im.naturalHeight * s) / 2;
      drawPart(ctx, im, (x - ox) / s, (y - oy) / s, size / 2 / bgZoom / s);
    }
    if (bitmapSrc) ensureBitmap();
    if (bitmap && bitmapReady && octx && off) {
      const k = bitmap.naturalWidth / rect.width;
      octx.globalCompositeOperation = 'source-over';
      octx.clearRect(0, 0, W, W);
      drawPart(octx, bitmap, (x - rect.left) * k, (y - rect.top) * k, (size / 2 / zoom) * k);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = paint.color();
      octx.fillRect(0, 0, W, W);
      ctx.globalAlpha = paint.alpha?.() ?? 1;
      ctx.drawImage(off, 0, 0);
      ctx.globalAlpha = 1;
    }
  };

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
    rect = target.getBoundingClientRect();
    if (paint) return;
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
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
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

  let lastT = 0;
  const place = (t: number) => {
    raf = 0;
    // the same easing at 60 Hz and 120 Hz: k is the share of the way covered per 60 Hz frame
    const dt = lastT ? Math.min(100, t - lastT) : 1000 / 60;
    lastT = t;
    const a = k >= 1 ? 1 : 1 - Math.pow(1 - k, dt / (1000 / 60));
    x += (tx - x) * a;
    y += (ty - y) * a;
    lens.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px, 0)`;
    const moving = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3;
    if (paint) {
      draw();
      if (moving) raf = requestAnimationFrame(place);
      else lastT = 0;
      return;
    }
    const lx = x - rect.left;
    const ly = y - rect.top;
    stage.style.transform = `translate3d(${(size / 2 - lx * zoom).toFixed(1)}px, ${(size / 2 - ly * zoom).toFixed(1)}px, 0) scale(${zoom})`;
    const b = o.backdrop?.();
    if (b) {
      const r = b.rect;
      bg.style.width = `${r.width * bgZoom}px`;
      bg.style.height = `${r.height * bgZoom}px`;
      bg.style.transform = `translate3d(${(size / 2 - (x - r.left) * bgZoom).toFixed(1)}px, ${(size / 2 - (y - r.top) * bgZoom).toFixed(1)}px, 0)`;
    }
    if (moving) raf = requestAnimationFrame(place);
    else lastT = 0;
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
  // Selection changes (aria-checked, grease pencil) re-clone the content; in paint mode a tint
  // change just redraws.
  const mo = new MutationObserver(() => {
    if (!on) return;
    if (paint) kick();
    else refresh();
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
    attributeFilter: paint ? ['style'] : ['aria-checked', 'src', 'data-active', 'class'],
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
  o: {
    backdrop?: string;
    max?: number;
    closeLabel?: string;
    label?: string;
    /** Show this instead of a clone of the target (Stay: the tinted high-res bitmap). */
    content?: HTMLElement;
    /** A short how-to shown at the bottom until the first pinch or drag. */
    hint?: string;
  } = {},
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
  let hintEl: HTMLElement | null = null;
  if (o.hint) {
    hintEl = document.createElement('p');
    hintEl.className = 'loupe-sheet__hint label';
    hintEl.textContent = o.hint;
    sheet.append(hintEl);
  }
  const dropHint = () => hintEl?.classList.add('is-gone');
  const clone = o.content ?? (target.cloneNode(true) as HTMLElement);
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
  // During a gesture the zoom is a transform (cheap, but the browser stretches the last raster,
  // so text goes soft). A moment after it ends, the zoom is "committed": the stage is laid out at
  // its zoomed size and drawn once, sharp, at that size.
  let committed = 1;
  let base = 0;
  let commitTimer = 0;
  const commit = () => {
    if (!base) base = stage.offsetWidth;
    if (Math.abs(s - committed) < 0.01) return;
    committed = s;
    stage.style.width = `${base * s}px`;
    apply();
  };
  const settle = () => {
    clearTimeout(commitTimer);
    commitTimer = window.setTimeout(commit, 220);
  };
  const apply = () => {
    const vw = view.clientWidth,
      vh = view.clientHeight;
    const cw = (stage.offsetWidth * s) / committed,
      ch = (stage.offsetHeight * s) / committed;
    // keep the print on screen
    const mx = Math.max(0, (cw - vw) / 2 + 40),
      my = Math.max(0, (ch - vh) / 2 + 40);
    px = Math.min(mx, Math.max(-mx, px));
    py = Math.min(my, Math.max(-my, py));
    stage.style.transform = `translate(-50%, -50%) translate3d(${px}px, ${py}px, 0) scale(${(s / committed).toFixed(4)})`;
  };
  apply();

  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; s: number; cx: number; cy: number; px: number; py: number } | null = null;
  const onDown = (e: PointerEvent) => {
    dropHint();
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
    if (!pts.size) settle();
  };
  const onWheel = (e: WheelEvent) => {
    // trackpads and mice inside the sheet (which the user opened on purpose)
    e.preventDefault();
    s = Math.min(max, Math.max(1, s * Math.exp(-e.deltaY * 0.002)));
    apply();
    settle();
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
  const onResize = () => {
    // the base size follows the screen: drop the committed size and lay out again
    committed = 1;
    base = 0;
    stage.style.width = '';
    apply();
    settle();
  };
  window.addEventListener('resize', onResize);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(commitTimer);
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
        settle();
      },
    };
  return close;
}

export function init(root: HTMLElement): () => void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  return createLoupe(root, { size: 240, zoom: 3 });
}
