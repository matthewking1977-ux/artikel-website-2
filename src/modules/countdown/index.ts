/**
 * Countdown band (docs/05 §2): DD days · HH hours · MM minutes to the CMS opens-at.
 * Seconds are left out on purpose; it updates once a minute. Hides itself after opening
 * (the "Now showing" and archive states arrive with Phase 6).
 */
export function init(root: HTMLElement): () => void {
  const target = new Date(root.dataset.akOpensAt ?? '').getTime();
  if (Number.isNaN(target)) return () => {};
  const d = root.querySelector('[data-ak-days]');
  const h = root.querySelector('[data-ak-hours]');
  const m = root.querySelector('[data-ak-minutes]');
  const tick = () => {
    const ms = Math.max(0, target - Date.now());
    const mins = Math.floor(ms / 60000);
    if (d) d.textContent = String(Math.floor(mins / 1440));
    if (h) h.textContent = String(Math.floor((mins % 1440) / 60)).padStart(2, '0');
    if (m) m.textContent = String(mins % 60).padStart(2, '0');
    if (ms === 0) root.hidden = true;
  };
  tick();
  const id = window.setInterval(tick, 30_000);
  return () => clearInterval(id);
}
