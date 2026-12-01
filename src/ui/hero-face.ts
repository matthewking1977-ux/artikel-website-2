/**
 * The hero face follows the hotel clock (Matt, 2026-12-01): the petal portrait for dawn and
 * morning, the amber eye for midday and golden hour, the black-and-white face for dusk and night.
 * ?face=amber | bw | petal | blue forces one. The faces are listed in data-ak-face-alts, each with
 * the grade that recolours the iris close-up to match it. Runs before the Story module starts,
 * so the module simply reads the swapped data attributes. Without JS the hero is the amber face.
 */
import { getHour, type Hour } from '../stores/hour';

interface Alt {
  src: string;
  small: string;
  anchor: string;
  pos: string;
  phone: string;
  grade: string;
}

const BY_HOUR: Record<Hour, string> = {
  dawn: 'petal',
  morning: 'petal',
  midday: 'amber',
  golden: 'amber',
  dusk: 'bw',
  night: 'bw',
};
const DEFAULT = 'amber'; // what the static HTML already shows

export function initHeroFace(): void {
  const seq = document.querySelector<HTMLElement>('.seq[data-ak-face-alts]');
  if (!seq) return;
  const key = new URLSearchParams(location.search).get('face') ?? BY_HOUR[getHour()];
  let alts: Record<string, Alt>;
  try {
    alts = JSON.parse(seq.dataset.akFaceAlts ?? '{}') as Record<string, Alt>;
  } catch {
    return;
  }
  const a = alts[key];
  if (!a || key === DEFAULT) return;
  Object.assign(seq.dataset, {
    akFace: a.src,
    akFaceSmall: a.small,
    akFaceAnchor: a.anchor,
    akFacePos: a.pos,
    akFacePosPhone: a.phone,
    akMacroGrade: a.grade,
  });
  const img = seq.querySelector<HTMLImageElement>('.hero__img img');
  if (!img) return;
  const phone = innerWidth < 768;
  img
    .closest('picture')
    ?.querySelectorAll('source')
    .forEach((s) => s.remove());
  img.removeAttribute('srcset');
  img.src = phone ? a.small : a.src;
  const [x, y] = (phone ? a.phone : a.pos).split(' ').map((v) => `${Number(v) * 100}%`);
  img.style.setProperty('object-position', `${x} ${y}`, 'important');
}
