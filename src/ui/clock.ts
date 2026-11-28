import {
  dubaiTime,
  getHour,
  getSource,
  hourForDubaiTime,
  HOUR_CLOCK,
  HOUR_LABELS,
  onHour,
  setHour,
} from '../stores/hour';

/**
 * The hotel clock (`06:12 · Dawn`) wherever [data-ak-clock] appears: nav, menu, footer.
 * Live Asia/Dubai time until a chapter or the visitor moves the hour; then it shows that hour's
 * time from content/hours.json, so the clock follows the day being shown.
 */
export function initClocks(): () => void {
  const clocks = Array.from(document.querySelectorAll<HTMLElement>('[data-ak-clock]'));
  const render = () => {
    const h = getHour();
    let time: string;
    if (getSource() === 'init') {
      const t = dubaiTime();
      time = `${String(t.h).padStart(2, '0')}:${String(t.m).padStart(2, '0')}`;
    } else {
      time = HOUR_CLOCK[h];
    }
    for (const c of clocks) {
      const tEl = c.querySelector('time');
      const hEl = c.querySelector('.clock__hour');
      if (tEl) {
        tEl.textContent = time;
        tEl.dateTime = time;
      }
      if (hEl) hEl.textContent = HOUR_LABELS[h];
    }
  };
  const tick = () => {
    if (getSource() === 'init') {
      const live = hourForDubaiTime(dubaiTime().h);
      if (live !== getHour()) setHour(live, 'init');
    }
    render();
  };
  const off = onHour(render);
  render();
  const id = window.setInterval(tick, 15_000);
  return () => {
    off();
    clearInterval(id);
  };
}
