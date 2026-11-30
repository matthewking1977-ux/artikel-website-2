/**
 * Sound invite (replaces the preloader). Offers sound from the page: appears shortly after load
 * at the foot of the screen, unless sound is already on or the visitor has answered it before
 * (localStorage 'ak:sound-invite'). Turning sound on, or closing it, answers it. Scrolling deep into
 * the page only tucks it away for this visit. The button inside is a normal sound toggle, so the
 * click is the user gesture audio needs; nothing plays on its own.
 */
import { isOn } from '../stores/sound';

const KEY = 'ak:sound-invite';

function seen(): boolean {
  try {
    return localStorage.getItem(KEY) === 'seen';
  } catch {
    return false;
  }
}
function remember() {
  try {
    localStorage.setItem(KEY, 'seen');
  } catch {
    /* private mode */
  }
}

export function initSoundInvite(): void {
  const el = document.querySelector<HTMLElement>('[data-ak-sound-invite]');
  if (!el || seen() || isOn()) return;
  let shown = false;
  const hide = (answered: boolean) => {
    if (answered) remember();
    el.classList.remove('is-shown');
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('ak:sound', onSound);
    window.setTimeout(() => (el.hidden = true), 500);
  };
  const onScroll = () => {
    if (shown && window.scrollY > window.innerHeight * 2.5) hide(false);
  };
  const onSound = () => {
    if (isOn()) window.setTimeout(() => hide(true), 900);
  };
  el.querySelector('[data-ak-sound-invite-close]')?.addEventListener('click', () => hide(true));
  document.addEventListener('ak:sound', onSound);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.setTimeout(() => {
    if (window.scrollY > window.innerHeight * 2.5) return;
    el.hidden = false;
    shown = true;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-shown')));
  }, 1800);
}
