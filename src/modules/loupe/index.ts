/**
 * The photographer's loupe (docs/05 §1; reused by Stay in Phase 4).
 * A 240 px circle that magnifies what's under the pointer ×3. It clones the target's DOM
 * into the lens and scales it, so frame numbers and the grease pencil magnify too.
 * Fine pointers only: no loupe on touch. Not motion, so it stays on under reduced motion.
 */
export type LoupeOptions = { size?: number; zoom?: number };

export function createLoupe(target: HTMLElement, o: LoupeOptions = {}): () => void {
  const size = o.size ?? 240;
  const zoom = o.zoom ?? 3;
  const lens = document.createElement('div');
  lens.className = 'loupe';
  lens.setAttribute('aria-hidden', 'true');
  lens.style.setProperty('--loupe', `${size}px`);
  const stage = document.createElement('div');
  stage.className = 'loupe__stage';
  lens.append(stage);
  document.body.append(lens);

  let clone: HTMLElement | null = null;
  let rect = target.getBoundingClientRect();
  let raf = 0;
  let last: PointerEvent | null = null;

  const refresh = () => {
    clone?.remove();
    clone = target.cloneNode(true) as HTMLElement;
    clone.removeAttribute('data-ak-module');
    clone.removeAttribute('role');
    clone.removeAttribute('aria-label');
    clone.inert = true;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    clone.querySelectorAll('img').forEach((im) => {
      im.loading = 'eager';
    });
    rect = target.getBoundingClientRect();
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.margin = '0';
    stage.replaceChildren(clone);
  };

  const place = () => {
    raf = 0;
    if (!last) return;
    const x = last.clientX - rect.left;
    const y = last.clientY - rect.top;
    lens.style.transform = `translate3d(${last.clientX - size / 2}px, ${last.clientY - size / 2}px, 0)`;
    stage.style.transform = `translate3d(${size / 2 - x * zoom}px, ${size / 2 - y * zoom}px, 0) scale(${zoom})`;
  };

  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    refresh();
    last = e;
    place();
    lens.classList.add('is-on');
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    last = e;
    if (!raf) raf = requestAnimationFrame(place);
  };
  const onLeave = () => lens.classList.remove('is-on');
  // Selection changes (aria-checked, grease pencil) re-clone the content.
  const mo = new MutationObserver(() => {
    if (lens.classList.contains('is-on')) refresh();
  });
  const onScroll = () => {
    rect = target.getBoundingClientRect();
  };

  target.addEventListener('pointerenter', onEnter);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerleave', onLeave);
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
    window.removeEventListener('scroll', onScroll);
    lens.remove();
  };
}

export function init(root: HTMLElement): () => void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  return createLoupe(root, { size: 240, zoom: 3 });
}
