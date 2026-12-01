/**
 * The viewfinder cursor state (docs/04 §2): 3:2 corner brackets with a centre AF point and an
 * EXIF-style readout. On a fine pointer it follows the pointer (lerp 0.18) and "locks" when the
 * pointer rests for 350 ms; on touch it sits fixed in the centre. Purely visual (aria-hidden):
 * the readout is a copy of text that is already in the DOM.
 */
export interface Viewfinder {
  el: HTMLElement;
  /** Centre and half-size in CSS px, relative to the host. */
  rect(): { x: number; y: number; hw: number; hh: number };
  setReadout(text: string): void;
  readout(): string;
  setVisible(on: boolean): void;
  blink(): void;
  fine: boolean;
  destroy(): void;
}

const VB_W = 120,
  VB_H = 80;

export function createViewfinder(host: HTMLElement): Viewfinder {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // a 3:2 frame, about a sixth of the stage wide (240 × 160 on a 1440 screen)
  const W = Math.round(Math.min(300, Math.max(168, host.clientWidth / 6)) / 3) * 3;
  const H = (W / 3) * 2;
  const el = document.createElement('div');
  el.className = `vf${fine ? ' vf--follow' : ' vf--fixed'}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="vf__frame">
<svg class="vf__brackets" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="none" fill="none">
<path d="M1 17V1h20M99 1h20v16M119 63v16H99M21 79H1V63" vector-effect="non-scaling-stroke"/>
</svg>
<span class="vf__af"></span>
<span class="vf__blink"></span>
</div>
<p class="vf__readout label tnum"></p>`;
  el.style.width = `${W}px`;
  el.style.height = `${H}px`;
  host.append(el);
  const readout = el.querySelector<HTMLElement>('.vf__readout')!;

  let tx = host.clientWidth / 2,
    ty = host.clientHeight / 2;
  let x = tx,
    y = ty;
  let raf = 0;
  let restTimer = 0;
  let inside = false;

  const place = () => {
    el.style.transform = `translate3d(${(x - W / 2).toFixed(1)}px, ${(y - H / 2).toFixed(1)}px, 0)`;
  };
  const loop = () => {
    raf = 0;
    x += (tx - x) * 0.18;
    y += (ty - y) * 0.18;
    place();
    if (Math.abs(tx - x) > 0.2 || Math.abs(ty - y) > 0.2) raf = requestAnimationFrame(loop);
    host.dispatchEvent(new CustomEvent('ak:vf-move'));
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    tx = Math.min(Math.max(e.clientX - r.left, W / 2), r.width - W / 2);
    ty = Math.min(Math.max(e.clientY - r.top, H / 2), r.height - H / 2);
    if (!inside) {
      inside = true;
      el.classList.add('is-on');
      x = tx;
      y = ty;
    }
    el.classList.remove('is-locked');
    clearTimeout(restTimer);
    restTimer = window.setTimeout(() => el.classList.add('is-locked'), 350);
    kick();
  };
  const onLeave = () => {
    inside = false;
    el.classList.remove('is-on', 'is-locked');
    clearTimeout(restTimer);
    host.dispatchEvent(new CustomEvent('ak:vf-move'));
  };
  const centre = () => {
    tx = x = host.clientWidth / 2;
    ty = y = host.clientHeight / 2;
    place();
  };

  if (fine) {
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
  } else {
    centre();
    el.classList.add('is-on');
    window.addEventListener('resize', centre);
  }
  place();

  return {
    el,
    fine,
    rect: () => ({ x, y, hw: W / 2, hh: H / 2 }),
    readout: () => readout.textContent ?? '',
    setReadout: (t) => {
      if (readout.textContent !== t) readout.textContent = t;
    },
    setVisible: (on) => {
      el.classList.toggle('is-hidden', !on);
      if (!fine) el.classList.toggle('is-on', on);
    },
    blink: () => {
      el.classList.remove('is-blink');
      void el.offsetWidth;
      el.classList.add('is-blink');
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      clearTimeout(restTimer);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', centre);
      el.remove();
    },
  };
}
