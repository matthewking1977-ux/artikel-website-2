/**
 * Countdown band (docs/05 §2): DD days · HH hours · MM minutes to the CMS opens-at.
 * Seconds are left out on purpose; it updates every 30 s. During the run it reads
 * "Now showing at The H Dubai until [end]". In the archive state CSS hides the band.
 */
import { getStatus, onStatus } from '../../ui/status';

export function init(root: HTMLElement): () => void {
  const target = new Date(root.dataset.akOpensAt ?? '').getTime();
  const before = root.querySelector<HTMLElement>('[data-ak-before]');
  const during = root.querySelector<HTMLElement>('[data-ak-during]');
  const d = root.querySelector('[data-ak-days]');
  const h = root.querySelector('[data-ak-hours]');
  const m = root.querySelector('[data-ak-minutes]');

  const show = () => {
    const live = getStatus() === 'live';
    if (before) before.hidden = live;
    if (during) during.hidden = !live;
  };
  const tick = () => {
    if (Number.isNaN(target)) return;
    const ms = Math.max(0, target - Date.now());
    const mins = Math.ceil(ms / 60000);
    if (d) d.textContent = String(Math.floor(mins / 1440));
    if (h) h.textContent = String(Math.floor((mins % 1440) / 60)).padStart(2, '0');
    if (m) m.textContent = String(mins % 60).padStart(2, '0');
  };
  show();
  tick();
  const off = onStatus(show);
  const id = window.setInterval(tick, 30_000);
  return () => {
    clearInterval(id);
    off();
  };
}
