/**
 * Prints: the print ring (docs/05 §6), adapted from reference/motionsites/print-ring.md.
 *
 * In-page: a pinned section (100 vh stage, 200 vh of scroll) where scroll progress turns the
 * ring about 1.25 turns. There is no wheel listener here, so the page always scrolls past.
 * Print room: a full-screen overlay the visitor opens on purpose ("Enter the print room"),
 * with the original wheel / drag / tilt / keyboard behaviour, the print panel, thumbnails with
 * the ink-soak change, Front view and Gallery light.
 *
 * Content comes from the [data-ak-print] list (the CMS collection). That list stays as the
 * accessible version: with the ring on it is visually hidden but every print in it can still be
 * focused, which turns the ring to it; "Enter the print room" on an item opens that print.
 * No WebGL2: the list is shown as the grid it already is.
 */
import { Ring, type PrintData, type FrameInfo } from './ring';
import { getStatus } from '../../ui/status';

type Lenis = {
  scrollTo: (y: number, o?: { immediate?: boolean; force?: boolean }) => void;
  stop: () => void;
  start: () => void;
};
const lenis = () => (window as unknown as { __lenis?: Lenis | null }).__lenis ?? null;

const TURNS = 1.25;

function readPrints(root: HTMLElement): PrintData[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-ak-print]')).map((el) => ({
    n: Number(el.dataset.akNumber),
    title: el.dataset.akTitle ?? '',
    year: el.dataset.akYear ?? '',
    edition: Number(el.dataset.akEdition ?? 10),
    remaining: Number(el.dataset.akRemaining ?? 0),
    size: el.dataset.akSize ?? '',
    story: el.dataset.akStory ?? '',
    src: el.dataset.akSrc ?? '',
    thumb: el.dataset.akThumb ?? el.dataset.akSrc ?? '',
    w: Number(el.dataset.akW ?? 4),
    h: Number(el.dataset.akH ?? 5),
    el,
  }));
}

const pad = (n: number) => String(n).padStart(2, '0');
const isTbc = (s: string) => !s || s.includes('[TBC');

/** Fill an element with text, marking [TBC…] values like the render layer does. */
function setText(el: Element | null, v: string): void {
  if (!el) return;
  el.textContent = '';
  if (isTbc(v)) {
    const s = document.createElement('span');
    s.className = 'tbc';
    s.textContent = v || '[TBC]';
    el.append(s);
  } else el.textContent = v;
}

export function init(root: HTMLElement): () => void {
  const prints = readPrints(root);
  const ringEl = root.querySelector<HTMLElement>('[data-ak-ring]');
  const pageStage = root.querySelector<HTMLElement>('[data-ak-ring] [data-ak-stage]');
  const track = root.querySelector<HTMLElement>('.ring__track');
  const enter = root.querySelector<HTMLButtonElement>('[data-ak-enter]');
  const tpl = root.querySelector<HTMLTemplateElement>('[data-ak-room-template]');
  if (!prints.length || !ringEl || !pageStage || !track || !tpl) return () => {};

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'ring__canvas';
  canvas.tabIndex = -1;
  canvas.setAttribute('aria-hidden', 'true');
  let ring: Ring;
  try {
    ring = new Ring(canvas, prints, { reduced });
  } catch (err) {
    console.warn('[ak] print ring: WebGL2 unavailable, keeping the grid', err);
    return () => {};
  }
  ring.onTexture = () => {
    dirty = true;
    kick();
  };
  const accent = getComputedStyle(document.body).getPropertyValue('--ak-accent').trim();
  const m = /^#?([0-9a-f]{6})$/i.exec(accent);
  if (m) ring.accent = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);

  // ---- DOM: the ring replaces the grid visually; the list stays for keyboard and screen readers
  root.classList.add('has-ring');
  ringEl.hidden = false;
  if (reduced) ringEl.classList.add('is-reduced');
  const numbers = document.createElement('div');
  numbers.className = 'ring__numbers';
  numbers.setAttribute('aria-hidden', 'true');
  const nums = prints.map((p) => {
    const s = document.createElement('span');
    s.className = 'ring__no label tnum';
    s.textContent = pad(p.n);
    numbers.append(s);
    return s;
  });
  pageStage.prepend(canvas, numbers);
  if (enter) enter.disabled = false;
  const steps = ringEl.querySelector<HTMLElement>('[data-ak-steps]');
  if (steps && reduced) steps.hidden = false;

  // ---- room (built from the template on first use)
  let room: HTMLElement | null = null;
  let roomStage: HTMLElement | null = null;
  let mode: 'page' | 'room' = 'page';
  let lastFocus: HTMLElement | null = null;
  let panelTimer = 0;
  let wheelIgnoreUntil = 0;

  // ---- sizing
  const size = () => {
    const host = mode === 'room' ? roomStage : pageStage;
    if (!host) return;
    const r = host.getBoundingClientRect();
    ring.resize(Math.max(1, r.width), Math.max(1, r.height));
    room?.setAttribute('data-tier', ring.tier);
    if (room && ring.tier === 'tall') {
      const panel = room.querySelector<HTMLElement>('[data-ak-panel]');
      if (panel) ring.setTextTop(panel.getBoundingClientRect().top - r.top);
    }
    dirty = true;
  };
  const ro = new ResizeObserver(size);
  ro.observe(pageStage);

  // ---- captions
  let capFront = -1;
  const caption = (host: ParentNode | null, i: number, animate: boolean) => {
    if (!host) return;
    const no = host.querySelector('[data-ak-cap-no]');
    const title = host.querySelector<HTMLElement>('[data-ak-cap-title]');
    if (no) no.textContent = `${pad(prints[i].n)} / ${pad(prints.length)}`;
    if (title) {
      setText(title, prints[i].title);
      if (animate && !reduced) {
        title.classList.remove('is-rising');
        void title.offsetWidth;
        title.classList.add('is-rising');
      }
    }
  };

  // ---- the frame loop
  let raf = 0;
  let last = performance.now();
  let visible = false;
  let dirty = true;
  let lastProgress = -1;

  const pageProgress = (): number => {
    const r = track.getBoundingClientRect();
    const span = r.height - pageStage.offsetHeight;
    if (span <= 1) return 0;
    return Math.min(1, Math.max(0, -r.top / span));
  };

  const applyFrame = (f: FrameInfo) => {
    const W = ring.viewW;
    const H = ring.viewH;
    f.numbers.forEach((n, i) => {
      const s = nums[i];
      const off = n.x < -40 || n.x > W + 40 || n.y < 0 || n.y > H;
      const o = off ? 0 : n.o;
      s.style.opacity = o < 0.01 ? '0' : o.toFixed(3);
      s.style.transform = `translate3d(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px, 0) translate(-0%, -100%)`;
      s.classList.toggle('is-front', n.front);
    });
    if (f.front !== capFront) {
      const first = capFront < 0;
      capFront = f.front;
      if (ring.openIdx < 0) {
        caption(pageStage, f.front, !first);
        caption(room, f.front, !first);
      }
    }
    if (room && f.openCorner && f.openRect) {
      const thumbs = room.querySelector<HTMLElement>('[data-ak-thumbs]');
      if (thumbs) {
        const gap = ring.tier === 'wide' ? 16 : 8;
        thumbs.style.transform = `translate3d(${f.openCorner.x.toFixed(1)}px, ${(f.openCorner.y + gap).toFixed(1)}px, 0)`;
        thumbs.style.setProperty('--th', `${ring.thumbH}px`);
      }
      openRect = f.openRect;
    }
  };
  let openRect: FrameInfo['openRect'] = null;

  const loop = (now: number) => {
    raf = 0;
    const t = now / 1000;
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
    last = now;
    if (ring.lost) return;
    if (mode === 'page' && !reduced) {
      const p = pageProgress();
      if (Math.abs(p - lastProgress) > 1e-5) {
        lastProgress = p;
        ring.setTarget(p * TURNS * prints.length);
        dirty = true;
      }
    }
    ring.update(t, dt);
    if (dirty || ring.busy) {
      applyFrame(ring.render());
      dirty = false;
    }
    if (visible || mode === 'room') raf = requestAnimationFrame(loop);
  };
  const kick = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        kick();
        void ring.loadThumbs();
      }
    },
    { rootMargin: '50% 0px' },
  );
  io.observe(track);

  // ---- page mode: scroll the page so the ring shows print i (keyboard path, buttons)
  const showInPage = (i: number) => {
    if (reduced) {
      ring.goTo(i, performance.now() / 1000);
      dirty = true;
      kick();
      return;
    }
    const target = Math.min(i, TURNS * prints.length) / (TURNS * prints.length);
    const r = track.getBoundingClientRect();
    const span = r.height - pageStage.offsetHeight;
    const y = window.scrollY + r.top + target * span;
    const l = lenis();
    if (l) l.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
    // glide straight to the print; the scroll position now matches it
    lastProgress = pageProgress();
    ring.goTo(i, performance.now() / 1000, 0.9);
    dirty = true;
    kick();
  };

  const onListFocus = (e: FocusEvent) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>('[data-ak-print]');
    if (!item || mode !== 'page') return;
    const i = prints.findIndex((p) => p.el === item);
    if (i < 0) return;
    pageStage.classList.add('is-kbd');
    showInPage(i);
  };
  const onListBlur = () => pageStage.classList.remove('is-kbd');
  const grid = root.querySelector<HTMLElement>('.prints__grid');
  grid?.addEventListener('focusin', onListFocus);
  grid?.addEventListener('focusout', onListBlur);

  // page-mode click on a front-facing print → the print room, opened on that print
  const onPageClick = (e: MouseEvent) => {
    if (mode !== 'page') return;
    const r = canvas.getBoundingClientRect();
    const i = ring.hit(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0) openRoom(i);
  };
  canvas.addEventListener('click', onPageClick);
  const onPageMove = (e: PointerEvent) => {
    if (mode !== 'page') return;
    const r = canvas.getBoundingClientRect();
    canvas.style.cursor = ring.hit(e.clientX - r.left, e.clientY - r.top) >= 0 ? 'pointer' : '';
  };
  canvas.addEventListener('pointermove', onPageMove);

  steps?.querySelector('[data-ak-prev]')?.addEventListener('click', () => {
    ring.step1(-1, performance.now() / 1000);
    dirty = true;
    kick();
  });
  steps?.querySelector('[data-ak-next]')?.addEventListener('click', () => {
    ring.step1(1, performance.now() / 1000);
    dirty = true;
    kick();
  });

  // ---- the print room
  const buildRoom = (): HTMLElement => {
    const frag = tpl.content.cloneNode(true) as DocumentFragment;
    const el = frag.firstElementChild as HTMLElement;
    el.hidden = true;
    document.body.append(el);
    roomStage = el.querySelector<HTMLElement>('[data-ak-stage]');
    el.querySelector('[data-ak-leave]')?.addEventListener('click', () => closeRoom());
    el.querySelector('[data-ak-back]')?.addEventListener('click', () => closePrint());
    el.querySelector('[data-ak-front]')?.addEventListener('click', () => {
      ring.tilt(0);
      kick();
    });
    const light = el.querySelector<HTMLButtonElement>('[data-ak-light]');
    light?.addEventListener('click', () => {
      const to = ring.theme === 'night' ? 'light' : 'night';
      const b = light.getBoundingClientRect();
      const s = roomStage!.getBoundingClientRect();
      ring.themeDrop(
        to,
        b.left + b.width / 2 - s.left,
        b.top + b.height / 2 - s.top,
        performance.now() / 1000,
      );
      light.setAttribute('aria-pressed', String(to === 'light'));
      // UI text follows the drop: it changes as the edge passes the controls
      window.setTimeout(() => el.setAttribute('data-room-theme', to), reduced ? 0 : 380);
      kick();
    });
    el.querySelector('[data-ak-p-reserve]')?.addEventListener('click', reserveOpen);
    el.addEventListener('keydown', onRoomKey);
    roomStage?.addEventListener('wheel', onWheel, { passive: false });
    roomStage?.addEventListener('pointerdown', onDown);
    return el;
  };

  const openRoom = (openAt = -1) => {
    if (mode === 'room') return;
    room ??= buildRoom();
    lastFocus = (document.activeElement as HTMLElement) ?? enter;
    mode = 'room';
    room.hidden = false;
    document.documentElement.classList.add('room-open');
    lenis()?.stop();
    roomStage!.prepend(canvas, numbers);
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-hidden', 'false');
    canvas.setAttribute('role', 'img');
    ro.unobserve(pageStage);
    ro.observe(roomStage!);
    size();
    caption(room, ring.front, false);
    capFront = ring.front;
    requestAnimationFrame(() => room?.classList.add('is-in'));
    canvas.focus({ preventScroll: true });
    updateCanvasLabel();
    kick();
    if (openAt >= 0) window.setTimeout(() => openPrint(openAt), reduced ? 0 : 450);
  };

  const closeRoom = (instant = false) => {
    if (mode !== 'room' || !room) return;
    const t = performance.now() / 1000;
    if (ring.busyOpen) ring.close(t);
    hidePanel(true);
    room.classList.remove('is-in');
    const done = () => {
      if (!room) return;
      room.hidden = true;
      mode = 'page';
      document.documentElement.classList.remove('room-open');
      lenis()?.start();
      canvas.tabIndex = -1;
      canvas.setAttribute('aria-hidden', 'true');
      canvas.removeAttribute('role');
      pageStage.prepend(canvas, numbers);
      ro.unobserve(roomStage!);
      ro.observe(pageStage);
      if (ring.busyOpen) ring.close(t);
      ring.tilt(0);
      size();
      lastProgress = -1;
      kick();
      if (!instant) (lastFocus ?? enter)?.focus({ preventScroll: true });
    };
    if (instant || reduced) done();
    else window.setTimeout(done, 280);
  };

  const updateCanvasLabel = () => {
    const i = ring.openIdx >= 0 ? ring.openIdx : ring.front;
    const p = prints[i];
    canvas.setAttribute('aria-label', `${pad(p.n)} / ${pad(prints.length)} · ${p.title}`);
  };

  // ---- opening a print
  const fillPanel = (i: number) => {
    if (!room) return;
    const p = prints[i];
    const q = (s: string) => room!.querySelector<HTMLElement>(s);
    const no = q('[data-ak-p-no]');
    if (no) no.textContent = `No ${pad(p.n)} / ${pad(prints.length)}`;
    setText(q('[data-ak-p-title]'), p.title);
    setText(q('[data-ak-p-year]'), p.year);
    const ed = p.el.querySelector('.print__meta')?.textContent?.split(' · ') ?? [];
    setText(q('[data-ak-p-edition]'), ed[0] ?? String(p.edition));
    setText(q('[data-ak-p-remaining]'), ed[1] ?? '');
    setText(q('[data-ak-p-size]'), p.size);
    setText(q('[data-ak-p-story]'), p.story);
    const reserve = q('[data-ak-p-reserve]');
    const span = reserve?.querySelector('span');
    if (reserve && span)
      span.textContent = (p.remaining <= 0 ? reserve.dataset.waitlist : reserve.dataset.reserve) ?? '';
    const v = q('[data-ak-p-virtual]') as HTMLAnchorElement | null;
    if (v) {
      const open = document.body.dataset.akVirtual === 'open' && v.getAttribute('href') !== '#';
      const vspan = v.querySelector('span');
      if (vspan) vspan.textContent = (open ? v.dataset.label : v.dataset.from) ?? '';
      v.toggleAttribute('aria-disabled', !open);
      v.classList.toggle('is-disabled', !open);
      v.tabIndex = open ? 0 : -1;
      const deep = p.el.dataset.akVirtualLink;
      if (open && deep && !isTbc(deep)) v.href = deep;
    }
    const archive = getStatus() === 'archive';
    room.querySelector('.room__actions')?.toggleAttribute('hidden', archive);
    // on tall screens the print sits above the panel: measure where the words start
    requestAnimationFrame(() => {
      const panel = room?.querySelector<HTMLElement>('[data-ak-panel]');
      if (panel && roomStage)
        ring.setTextTop(panel.getBoundingClientRect().top - roomStage.getBoundingClientRect().top);
      dirty = true;
      kick();
    });
  };

  const fillThumbs = (i: number) => {
    const list = room?.querySelector<HTMLElement>('[data-ak-thumbs]');
    if (!list) return;
    list.replaceChildren();
    for (let k = 0; k < 4; k++) {
      const j = (i + k) % prints.length;
      const li = document.createElement('li');
      li.style.setProperty('--k', String(k));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'room__thumb';
      b.dataset.idx = String(j);
      b.setAttribute('aria-label', `${pad(prints[j].n)} / ${pad(prints.length)} · ${prints[j].title}`);
      if (k === 0) b.setAttribute('aria-current', 'true');
      const im = document.createElement('img');
      im.src = prints[j].thumb;
      im.alt = '';
      im.decoding = 'async';
      b.append(im);
      let hoverT = 0;
      b.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        hoverT = window.setTimeout(() => soakTo(j, b), 60);
      });
      b.addEventListener('pointerleave', () => clearTimeout(hoverT));
      b.addEventListener('click', () => soakTo(j, b));
      li.append(b);
      list.append(li);
    }
  };

  const soakTo = (j: number, btn: HTMLElement) => {
    if (!openRect || j === ring.openIdx || ring.soaking) return;
    const b = btn.getBoundingClientRect();
    const s = roomStage!.getBoundingClientRect();
    const o = ring.toPrintUnits(b.left + b.width / 2 - s.left, b.top + b.height / 2 - s.top, openRect);
    if (!ring.soakTo(j, o.x, o.y, performance.now() / 1000)) return;
    kick();
    room?.querySelectorAll('.room__thumb').forEach((t) => t.toggleAttribute('aria-current', t === btn));
    const panel = room?.querySelector<HTMLElement>('[data-ak-panel]');
    panel?.classList.add('is-swapping');
    window.setTimeout(
      () => {
        fillPanel(j);
        caption(room, j, true);
        updateCanvasLabel();
        panel?.classList.remove('is-swapping');
      },
      reduced ? 0 : 900,
    );
  };

  const showPanel = () => {
    const panel = room?.querySelector<HTMLElement>('[data-ak-panel]');
    const thumbs = room?.querySelector<HTMLElement>('[data-ak-thumbs]');
    panel?.removeAttribute('inert');
    thumbs?.removeAttribute('inert');
    room?.classList.add('is-open');
    room?.classList.remove('is-leaving');
  };
  const hidePanel = (now = false) => {
    clearTimeout(panelTimer);
    if (!room) return;
    room.querySelector('[data-ak-panel]')?.setAttribute('inert', '');
    room.querySelector('[data-ak-thumbs]')?.setAttribute('inert', '');
    room.classList.add('is-leaving');
    room.classList.remove('is-open');
    if (now) room.classList.remove('is-leaving');
    else window.setTimeout(() => room?.classList.remove('is-leaving'), 280);
  };

  const openPrint = (i: number) => {
    if (mode !== 'room' || ring.busyOpen) return;
    const t = performance.now() / 1000;
    ring.open(i, t);
    fillPanel(i);
    fillThumbs(i);
    caption(room, i, true);
    updateCanvasLabel();
    room?.classList.add('has-print');
    clearTimeout(panelTimer);
    panelTimer = window.setTimeout(showPanel, reduced ? 0 : 1500);
    kick();
  };
  const closePrint = () => {
    if (!ring.isOpen) return;
    ring.close(performance.now() / 1000);
    hidePanel();
    room?.classList.remove('has-print');
    updateCanvasLabel();
    canvas.focus({ preventScroll: true });
    kick();
  };

  const reserveOpen = () => {
    const i = ring.openIdx;
    if (i < 0) return;
    const link = prints[i].el.querySelector<HTMLAnchorElement>('[data-ak-reserve]');
    closeRoom(true);
    link?.click();
  };

  // ---- room input: wheel, drag/tilt, keys
  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const t = performance.now() / 1000;
    if (t < wheelIgnoreUntil) {
      wheelIgnoreUntil = Math.max(wheelIgnoreUntil, t + 0.25);
      return;
    }
    if (ring.isOpen) {
      closePrint();
      wheelIgnoreUntil = t + 0.9;
      return;
    }
    if (ring.busyOpen) return;
    const k = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? ring.viewH : 1;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    ring.wheel(d * k, t);
    kick();
  }

  let drag: {
    x: number;
    y: number;
    pos: number;
    tilt: number;
    pan: number;
    moved: boolean;
    id: number;
    lastX: number;
    lastT: number;
  } | null = null;
  function onDown(e: PointerEvent) {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, a')) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      pos: ring.pos.x,
      tilt: ring.tiltDeg,
      pan: ring.panDragPx,
      moved: false,
      id: e.pointerId,
      lastX: e.clientX,
      lastT: performance.now(),
    };
    roomStage?.setPointerCapture(e.pointerId);
    roomStage?.addEventListener('pointermove', onMove);
    roomStage?.addEventListener('pointerup', onUp);
    roomStage?.addEventListener('pointercancel', onUp);
  }
  function onMove(e: PointerEvent) {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    if (ring.isOpen) {
      // slide the open print along the straight rail, edges kept 24 px inside
      if (!openRect) return;
      const W = ring.viewW;
      const lo = 24 - (openRect.x - ring.panDragPx);
      const hi = W - 24 - (openRect.x - ring.panDragPx + openRect.w);
      ring.setPanDrag(Math.min(Math.max(drag.pan + dx, Math.min(lo, hi)), Math.max(lo, hi)));
    } else if (!ring.busyOpen) {
      ring.dragTo(drag.pos - dx / ring.spacing());
      ring.tilt(drag.tilt + 0.28 * dy);
    }
    kick();
  }
  function onUp(e: PointerEvent) {
    roomStage?.removeEventListener('pointermove', onMove);
    roomStage?.removeEventListener('pointerup', onUp);
    roomStage?.removeEventListener('pointercancel', onUp);
    const d = drag;
    drag = null;
    if (!d) return;
    if (d.moved) {
      if (!ring.busyOpen) ring.release();
      kick();
      return;
    }
    // a click
    if (ring.isOpen) {
      closePrint();
      return;
    }
    if (ring.busyOpen) return;
    const r = canvas.getBoundingClientRect();
    const i = ring.hit(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0) openPrint(i);
  }

  function onRoomKey(e: KeyboardEvent) {
    const t = performance.now() / 1000;
    const onCanvas = document.activeElement === canvas;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (ring.isOpen) closePrint();
      else closeRoom();
      return;
    }
    if (e.key === 'Tab') {
      // keep focus inside the dialog
      const f = Array.from(
        room!.querySelectorAll<HTMLElement>('canvas, button:not([disabled]), a[href]:not([tabindex="-1"])'),
      ).filter((el) => !el.closest('[inert]') && !el.closest('[hidden]') && el.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        f[0].focus();
      }
      return;
    }
    if (!onCanvas) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (ring.isOpen) closePrint();
      else if (!ring.busyOpen) ring.step1(e.key === 'ArrowLeft' ? -1 : 1, t);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (!ring.busyOpen) ring.tilt(ring.tiltDeg + (e.key === 'ArrowUp' ? -12 : 12));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (ring.isOpen) closePrint();
      else if (!ring.busyOpen) openPrint(ring.front);
    } else return;
    updateCanvasLabel();
    kick();
  }

  // ---- entry points
  const onEnter = () => openRoom();
  enter?.addEventListener('click', onEnter);
  const onOpenItem = (e: Event) => {
    const b = (e.target as HTMLElement).closest('[data-ak-open-print]');
    if (!b) return;
    const item = b.closest<HTMLElement>('[data-ak-print]');
    const i = prints.findIndex((p) => p.el === item);
    if (i >= 0) openRoom(i);
  };
  root.addEventListener('click', onOpenItem);

  // ---- WebGL context loss
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    ring.lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    ring.lost = false;
    ring.build();
    size();
    void ring.loadThumbs();
    kick();
  });

  size();
  if (reduced) ring.setTarget(0);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    enter?.removeEventListener('click', onEnter);
    root.removeEventListener('click', onOpenItem);
    grid?.removeEventListener('focusin', onListFocus);
    grid?.removeEventListener('focusout', onListBlur);
    room?.remove();
    canvas.remove();
    numbers.remove();
    root.classList.remove('has-ring');
    ringEl.hidden = true;
  };
}
