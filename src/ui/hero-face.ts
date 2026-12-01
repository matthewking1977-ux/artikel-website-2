/**
 * Hero options for review: ?face=blue | bw | petal swaps the hero photo (and the face the Story
 * sequence pushes into) for one of the alternates listed in data-ak-face-alts. Runs before the
 * Story module starts, so the module simply reads the swapped data attributes.
 */
interface Alt {
  src: string;
  small: string;
  anchor: string;
  pos: string;
  phone: string;
}

export function initHeroFace(): void {
  const key = new URLSearchParams(location.search).get('face');
  const seq = document.querySelector<HTMLElement>('.seq[data-ak-face-alts]');
  if (!key || !seq) return;
  let alts: Record<string, Alt>;
  try {
    alts = JSON.parse(seq.dataset.akFaceAlts ?? '{}') as Record<string, Alt>;
  } catch {
    return;
  }
  const a = alts[key];
  if (!a) return;
  Object.assign(seq.dataset, {
    akFace: a.src,
    akFaceSmall: a.small,
    akFaceAnchor: a.anchor,
    akFacePos: a.pos,
    akFacePosPhone: a.phone,
  });
  const img = seq.querySelector<HTMLImageElement>('.hero__img img');
  if (!img) return;
  img
    .closest('picture')
    ?.querySelectorAll('source')
    .forEach((s) => s.remove());
  img.removeAttribute('srcset');
  img.src = innerWidth < 768 ? a.small : a.src;
  const [x, y] = (innerWidth < 768 ? a.phone : a.pos).split(' ').map((v) => `${Number(v) * 100}%`);
  img.style.setProperty('object-position', `${x} ${y}`, 'important');
}
