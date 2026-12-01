/**
 * 08 · The Voice (docs/04 §8).
 *  - The featured player is a YouTube facade: a thumbnail and a copper play disc. Only a click
 *    loads the (privacy-enhanced) YouTube iframe. While the episode's video ID is [TBC] the
 *    play button stays disabled.
 *  - The rail: every episode as a card. Clicking a card loads it into the featured player (no
 *    page jump) and sets the URL hash to #ep-07. Opening the page with #ep-07 selects it.
 *  - Desktop: drag the rail with the mouse (a drag never counts as a click). Phones: native
 *    scroll with snap.
 * All episode text comes from the cards' DOM (data attributes and child elements).
 */
const isTbc = (v: string | undefined) => !v || v.includes('[TBC');

/** Text from the CMS, with [TBC] values styled as placeholders (as the render step does). */
function cmsNode(v: string | undefined): Node {
  if (!isTbc(v)) return document.createTextNode(v!);
  const s = document.createElement('span');
  s.className = 'tbc';
  s.textContent = v || '[TBC: missing]';
  return s;
}

export function init(root: HTMLElement): () => void {
  const rail = root.querySelector<HTMLElement>('[data-ak-rail]');
  const player = root.querySelector<HTMLElement>('[data-ak-player]');
  const cards = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-ak-episode]'));
  if (!rail || !player || !cards.length) return () => {};
  const facade = player.innerHTML;
  const field = (k: string) => root.querySelector<HTMLElement>(`[data-ak-ep="${k}"]`);
  let youtube = cards.find((c) => c.getAttribute('aria-current') === 'true')?.dataset.akEpYoutube ?? '';

  /** maxresdefault is missing for some videos (YouTube serves a 120 px grey stand-in). */
  const fixThumb = () => {
    const img = player.querySelector<HTMLImageElement>('[data-ak-thumb]');
    if (!img) return;
    const check = () => {
      if (img.naturalWidth > 0 && img.naturalWidth <= 120)
        img.src = img.src.replace('maxresdefault', 'hqdefault');
    };
    if (img.complete) check();
    else img.addEventListener('load', check, { once: true });
    img.addEventListener('error', () => (img.src = img.src.replace('maxresdefault', 'hqdefault')), {
      once: true,
    });
  };

  const bindPlay = () => {
    const btn = player.querySelector<HTMLButtonElement>('[data-ak-play]');
    if (!btn) return;
    btn.disabled = isTbc(youtube);
    btn.addEventListener('click', () => {
      if (isTbc(youtube)) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtube)}?autoplay=1&rel=0`;
      f.title = btn.getAttribute('aria-label') ?? 'Episode';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.className = 'voice__iframe';
      player.replaceChildren(f);
    });
  };

  const select = (card: HTMLAnchorElement, setHash: boolean) => {
    const d = card.dataset;
    cards.forEach((c) => c.toggleAttribute('aria-current', c === card));
    card.setAttribute('aria-current', 'true');
    const no = field('no');
    if (no) no.textContent = d.akEpNo ?? '';
    const title = field('title');
    const srcTitle = card.querySelector('.ep-card__title');
    if (title && srcTitle)
      title.replaceChildren(...Array.from(srcTitle.childNodes).map((n) => n.cloneNode(true)));
    for (const [k, v] of [
      ['guest', d.akEpGuest],
      ['role', d.akEpRole],
      ['date', d.akEpDate],
      ['duration', d.akEpDuration],
    ] as const)
      field(k)?.replaceChildren(cmsNode(v));
    youtube = d.akEpYoutube ?? '';
    player.innerHTML = facade;
    const img = player.querySelector<HTMLImageElement>('[data-ak-thumb]');
    if (img && !isTbc(youtube))
      img.src = `https://i.ytimg.com/vi/${encodeURIComponent(youtube)}/maxresdefault.jpg`;
    fixThumb();
    player.querySelector('[data-ak-play]')?.setAttribute('aria-label', `Play ${d.akEpNo ?? ''}`);
    bindPlay();
    if (setHash) history.replaceState(null, '', `#${card.id}`);
  };

  // ---- drag to scroll (mouse only; touch keeps native scrolling) ----
  let down: { x: number; left: number; id: number } | null = null;
  let moved = 0;
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = { x: e.clientX, left: rail.scrollLeft, id: e.pointerId };
    moved = 0;
  };
  const onMove = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 6) {
      if (!rail.classList.contains('is-dragging')) {
        rail.classList.add('is-dragging');
        rail.setPointerCapture(e.pointerId);
      }
      rail.scrollLeft = down.left - dx;
    }
  };
  const onUp = () => {
    if (!down) return;
    down = null;
    rail.classList.remove('is-dragging');
  };
  const onClick = (e: MouseEvent) => {
    const card = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-ak-episode]');
    if (!card) return;
    e.preventDefault();
    if (moved > 6) {
      moved = 0;
      return;
    }
    select(card, true);
  };
  const onDragStart = (e: DragEvent) => e.preventDefault();
  rail.addEventListener('pointerdown', onDown);
  rail.addEventListener('pointermove', onMove);
  rail.addEventListener('pointerup', onUp);
  rail.addEventListener('pointercancel', onUp);
  rail.addEventListener('click', onClick);
  rail.addEventListener('dragstart', onDragStart);

  fixThumb();
  bindPlay();
  const fromHash = cards.find((c) => `#${c.id}` === location.hash);
  if (fromHash) select(fromHash, false);

  return () => {
    rail.removeEventListener('pointerdown', onDown);
    rail.removeEventListener('pointermove', onMove);
    rail.removeEventListener('pointerup', onUp);
    rail.removeEventListener('pointercancel', onUp);
    rail.removeEventListener('click', onClick);
    rail.removeEventListener('dragstart', onDragStart);
  };
}
